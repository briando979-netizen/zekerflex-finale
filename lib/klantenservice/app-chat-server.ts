import { recordAudit } from "@/lib/audit";
import type { Principal } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { anyPlatformAdmin } from "@/lib/messaging/contacts";
import { notifyNewMessage } from "@/lib/messaging/notify";
import { getThread, postMessage, type ChatThread } from "@/lib/messaging/store";
import { supportActie, supportMedewerkerSchrijft } from "@/lib/messaging/support-ai";
import { heropenZaak, sluitZaak } from "@/lib/zaken/haken";
import type { Zaak } from "@/lib/zaken/model";
import { getZaak } from "@/lib/zaken/store";

// De chat in de app (het supportgesprek van een werker of bedrijf) vanuit de klantenservice-inbox. Hetzelfde pad als
// Beheer → Berichten (app/api/inbox/[threadId]): het antwoord staat op naam van ZekerFlex Support, de assistent zwijgt
// zodra een mens schrijft, en de gebruiker krijgt een push. De medewerker hoeft geen beheerder te zijn: de deur
// (app/api/klantenservice/app) controleert met eisKlantenservice, en alleen een supportgesprek dat bij een zaak hoort is
// bereikbaar. De gewone chatrechten (isPlatformAdmin, canAccess) blijven onaangeroerd.

export type AppChatActie = "antwoord" | "sluiten" | "heropenen" | "teruggeven";

async function zaakEnGesprek(zaakId: string): Promise<{ zaak: Zaak; thread: ChatThread }> {
  const zaak = await getZaak(zaakId);
  if (!zaak || zaak.bron !== "chat") throw AppError.notFound("Deze zaak bestaat niet (meer) of hoort niet bij de app-chat.");
  const thread = await getThread(zaak.bronId);
  if (!thread || thread.kind !== "support") throw AppError.notFound("Het gesprek achter deze zaak is er niet meer.");
  return { zaak, thread };
}

async function leg(actie: AppChatActie, principal: Principal, zaak: Zaak): Promise<void> {
  await recordAudit({
    category: "ADMIN",
    action: `klantenservice.appchat.${actie}`,
    actorUserId: principal.userId,
    summary: `App-chat zaak ${zaak.nummer}: ${actie} (klantenservice)`,
    targetType: "zaak",
    targetId: zaak.id,
  }).catch(() => undefined);
}

/** Een medewerker antwoordt in de app-chat. Geeft de zaakstatus terug zodat de inbox hem kan tonen. */
export async function antwoordInAppChat(zaakId: string, principal: Principal, tekst: string): Promise<{ zaak: Zaak }> {
  const { zaak, thread } = await zaakEnGesprek(zaakId);
  const schoon = tekst.trim();
  if (!schoon) throw AppError.validation("Leeg bericht");
  // een antwoord op een afgeronde zaak maakt hem weer open: anders valt het bericht buiten de zaak en ziet de inbox het niet
  const open = zaak.status === "opgelost" ? ((await heropenZaak(zaak.id)) ?? zaak) : zaak;
  // eerst overnemen, zodat de systeemregel "een medewerker helpt je" vóór het antwoord staat
  await supportMedewerkerSchrijft(thread, principal.userId).catch(() => undefined);
  const from = (await anyPlatformAdmin().catch(() => null)) ?? principal.userId;
  const msg = await postMessage(thread.id, from, schoon, "text");
  await notifyNewMessage(thread, msg).catch(() => undefined);
  await leg("antwoord", principal, zaak);
  return { zaak: open };
}

/** Sluiten, heropenen of teruggeven aan de assistent. Sluiten stuurt de gebruiker het afrondbericht met de vraag om een cijfer. */
export async function appChatActie(zaakId: string, actie: Exclude<AppChatActie, "antwoord">, principal: Principal): Promise<{ zaak: Zaak }> {
  const { zaak, thread } = await zaakEnGesprek(zaakId);
  let na: Zaak | null = zaak;
  if (actie === "sluiten") na = await sluitZaak(zaak.id, principal.userId);
  else if (actie === "heropenen") na = await heropenZaak(zaak.id);
  else await supportActie(thread, "teruggeven", principal.userId);
  await leg(actie, principal, zaak);
  return { zaak: na ?? zaak };
}
