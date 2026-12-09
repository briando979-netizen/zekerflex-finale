import type { Principal } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { redis } from "@/lib/redis";
import { fixedWindow } from "@/lib/rate-limit";
import { userLocale } from "@/lib/i18n/worker-locale";
import { getMessages, getThread, postMessage, setThreadMeta, type ChatMessage, type ChatThread } from "@/lib/messaging/store";
import { notifyNewMessage, notifySupportGevraagd } from "@/lib/messaging/notify";
import {
  gesprekVoorAssistent,
  isAlleenGroet,
  medewerkerSchreef,
  overnemen,
  standMetBerichten,
  SUPPORT_AI_ID,
  supportModus,
  teruggeven,
  vraagMedewerker,
  vraagtOmMedewerker,
} from "@/lib/messaging/support-stand";
import { supportZinnen } from "@/lib/messaging/support-zinnen";
import { typenKey } from "@/lib/messaging/typen";
import { zaakBijSupportBericht } from "@/lib/zaken/haken";

// ---------------------------------------------------------------------------
// De assistent in de supportchat (29 nov 2026). Schrijft een gebruiker in zijn gesprek met ZekerFlex Support, dan antwoordt
// eerst de ZekerFlex-assistent (lib/brain, alleen lezen: de eigen klussen, uren en uitbetalingen plus de kennisbank). Hij
// geeft het door aan een medewerker als de gebruiker daarom vraagt, als hij het niet weet of als het werk voor een mens is;
// dan krijgen de beheerders een push. Een beheerder kan het altijd overnemen (knop of gewoon antwoorden): dan zwijgt de
// assistent tot "Terug aan de assistent" (lib/messaging/support-stand.ts). Zijn berichten zijn "automatisch" (auto: true),
// zodat de gebruiker ziet dat er geen mens typt.
// ---------------------------------------------------------------------------

/** Antwoorden van de assistent per gebruiker per uur; daarboven kijkt een medewerker (geen eindeloze kosten bij misbruik). */
export const AI_PER_UUR = 30;

async function typt(threadId: string, aan: boolean): Promise<void> {
  try {
    // een antwoord duurt soms een halve minuut; de sleutel verloopt vanzelf als het proces wegvalt
    if (aan) await redis.set(typenKey(threadId, SUPPORT_AI_ID), "1", "EX", 40);
    else await redis.del(typenKey(threadId, SUPPORT_AI_ID));
  } catch {
    /* alleen het "typt…"-signaal */
  }
}

async function antwoord(thread: ChatThread, tekst: string): Promise<void> {
  const m = await postMessage(thread.id, SUPPORT_AI_ID, tekst, "text", { auto: true });
  await notifyNewMessage(thread, m);
}

/** Naar een medewerker: de stand op "wacht", de zin aan de gebruiker, en een push aan de beheerders. */
async function naarMedewerker(thread: ChatThread, eigenaar: string, tekst: string, reden: "gevraagd" | "onbekend"): Promise<ChatThread> {
  const t = (await setThreadMeta(thread.id, { support: vraagMedewerker(thread.meta.support) })) ?? thread;
  await antwoord(t, tekst);
  await notifySupportGevraagd(t, eigenaar, reden);
  return t;
}

/**
 * Na een bericht van de gebruiker in zijn eigen supportgesprek (de verzendroutes roepen dit aan in after(), in plaats van
 * notifyNewMessage). Precies één van beide: de assistent handelt het af (alleen het uurbericht), of de beheerders krijgen het.
 */
export async function supportNaBericht(threadId: string, msg: ChatMessage, p: Principal): Promise<void> {
  const thread = await getThread(threadId);
  if (!thread) return;
  if (thread.kind !== "support" || thread.participants[0] !== msg.from) return notifyNewMessage(thread, msg);
  // de zaak bij deze vraag (nummer, stand); een los cijfer na een afgeronde zaak is het antwoord op "welk cijfer geef je ons"
  if ((await zaakBijSupportBericht(thread, msg)) === "nps") return;
  const berichten = await getMessages(thread.id, 60);
  // een medewerker heeft het of is gevraagd: zoals altijd, de beheerders krijgen het bericht
  if (supportModus(standMetBerichten(thread.meta.support, berichten, msg.from)) !== "ai") return notifyNewMessage(thread, msg);
  // een foto, bestand of spraakbericht leest de assistent niet: dat ziet een medewerker
  if (msg.kind !== "text" || !msg.text.trim()) return notifyNewMessage(thread, msg);

  const z = supportZinnen(await userLocale(msg.from));
  if (vraagtOmMedewerker(msg.text)) {
    await notifyNewMessage(thread, msg, { stil: true });
    await naarMedewerker(thread, msg.from, z.doorgezet, "gevraagd");
    return;
  }
  if (isAlleenGroet(msg.text)) {
    await notifyNewMessage(thread, msg, { stil: true });
    await antwoord(thread, z.groet);
    return;
  }
  if (!(await fixedWindow(`rl:support-ai:${msg.from}`, AI_PER_UUR, 3600)).ok) return notifyNewMessage(thread, msg);

  await typt(thread.id, true);
  try {
    // los geladen: de verzendroute van de chat blijft licht, de assistent (RAG, model) komt pas als hij nodig is
    const { think } = await import("@/lib/brain");
    const geschiedenis = gesprekVoorAssistent(berichten, msg.from, msg.id);
    const a = await think(p, msg.text, { support: { geschiedenis } });
    // nam een medewerker het over terwijl de assistent schreef? Dan zwijgt hij (de medewerker zit er al in).
    const nu = await getThread(thread.id);
    if (!nu || supportModus(nu.meta.support) !== "ai") return;
    await notifyNewMessage(nu, msg, { stil: true });
    // het model schrijft de zin zelf, in de taal van de vraag; zonder model de vaste zin
    if (a.naarMens) await naarMedewerker(nu, msg.from, a.mode === "model" && a.answer ? a.answer : z.doorgezet, "onbekend");
    else await antwoord(nu, a.answer);
  } catch (err) {
    logger.warn("supportassistent faalde: het bericht gaat naar de beheerders", { threadId: thread.id, error: (err as Error).message });
    await notifyNewMessage(thread, msg);
  } finally {
    await typt(thread.id, false);
  }
}

/**
 * Een melding vanuit de app in het eigen supportgesprek (9 dec 2026: een bedrijf meldt een werker, app/api/werkgever/werker-melden).
 * Geen assistent: het bericht gaat meteen naar een medewerker. Ligt het gesprek al bij een mens, dan krijgen de beheerders het
 * bericht zoals altijd; anders gaat de stand op "wacht", ziet de gebruiker de vaste zin en krijgen de beheerders een push.
 * Net als een gewoon bericht hoort de melding bij de open zaak van dit gesprek (of begint er een).
 */
export async function supportMelding(threadId: string, msg: ChatMessage): Promise<void> {
  const thread = await getThread(threadId);
  if (!thread || thread.kind !== "support") return;
  const eigenaar = thread.participants[0];
  if (!eigenaar || eigenaar !== msg.from) return notifyNewMessage(thread, msg);
  await zaakBijSupportBericht(thread, msg);
  const modus = supportModus(standMetBerichten(thread.meta.support, await getMessages(thread.id, 60), eigenaar));
  if (modus !== "ai") return notifyNewMessage(thread, msg);
  await notifyNewMessage(thread, msg, { stil: true });
  await naarMedewerker(thread, eigenaar, supportZinnen(await userLocale(eigenaar)).doorgezet, "gevraagd");
}

/** Een beheerder schrijft in een supportgesprek: dat is overnemen. Een systeemregel alleen bij de overgang. */
export async function supportMedewerkerSchrijft(thread: ChatThread, adminId: string, now = new Date()): Promise<void> {
  const eigenaar = thread.participants[0];
  if (!eigenaar) return;
  const stand = standMetBerichten(thread.meta.support, await getMessages(thread.id, 60), eigenaar);
  const eerst = supportModus(stand, now.getTime());
  await setThreadMeta(thread.id, { support: medewerkerSchreef(stand, adminId, now) });
  if (eerst !== "mens") await postMessage(thread.id, "system", supportZinnen(await userLocale(eigenaar)).overgenomen, "system");
}

export type SupportActie = "overnemen" | "teruggeven" | "medewerker";

/**
 * De knoppen in de supportchat (POST /api/inbox/:id/support): een beheerder neemt het over of geeft het terug, de gebruiker
 * vraagt om een medewerker. Wie wat mag, controleert de route. Geeft het bijgewerkte gesprek terug.
 */
export async function supportActie(thread: ChatThread, actie: SupportActie, door: string, now = new Date()): Promise<ChatThread> {
  const eigenaar = thread.participants[0] ?? "";
  const modus = supportModus(standMetBerichten(thread.meta.support, await getMessages(thread.id, 60), eigenaar), now.getTime());
  const z = supportZinnen(await userLocale(eigenaar));
  if (actie === "medewerker") return modus === "ai" ? naarMedewerker(thread, eigenaar, z.doorgezet, "gevraagd") : thread;
  if (actie === "overnemen") {
    const t = (await setThreadMeta(thread.id, { support: overnemen(door, now) })) ?? thread;
    if (modus !== "mens") await postMessage(thread.id, "system", z.overgenomen, "system");
    return t;
  }
  if (modus === "ai") return thread;
  const t = (await setThreadMeta(thread.id, { support: teruggeven() })) ?? thread;
  await postMessage(thread.id, "system", z.teruggegeven, "system");
  return t;
}
