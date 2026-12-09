import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { userLocale } from "@/lib/i18n/worker-locale";
import { getMessages, getThread, postMessage, type ChatMessage, type ChatThread } from "@/lib/messaging/store";
import { notifyNewMessage, notifySupportGevraagd } from "@/lib/messaging/notify";
import { isAlleenGroet, SUPPORT_AI_ID } from "@/lib/messaging/support-stand";
import { getCall } from "@/lib/telephony/store";
import { HEROPEN_MS, NPS_VENSTER_MS, VANZELF_DICHT_MS, leesNpsCijfer, meet, onderwerpUit, type MeetBericht, type Zaak, type ZaakStatus } from "@/lib/zaken/model";
import { alleZaken, getZaak, laatsteZaak, maakZaak, werkZaakBij } from "@/lib/zaken/store";
import { vul, zaakZinnen } from "@/lib/zaken/zinnen";

// ---------------------------------------------------------------------------
// Waar een zaak ontstaat en van stand wisselt (lib/zaken/model.ts):
//   - supportchat: het eerste echte bericht van de gebruiker opent een zaak en zet het nummer in het gesprek; een
//     medewerker sluit hem (Beheer → Klantenservice → Zaken), of hij sluit vanzelf na drie dagen stilte. Daarna vraagt
//     de chat om een cijfer van 0 tot 10.
//   - geschil over uren: de zaak volgt het geschil (open → geëscaleerd naar ZekerFlex → opgelost).
//   - telefoon: een echt gesprek met de AI-telefonist wordt een zaak; is er iets op te volgen, dan blijft hij open.
// Geen functie hier gooit naar de aanroeper: een zaak mag een bericht, een geschil of een gesprek nooit laten mislukken.
// ---------------------------------------------------------------------------

async function bedrijfVan(userId: string): Promise<string | null> {
  const m = await prisma.membership.findFirst({ where: { userId, role: { in: ["HQ_ADMIN", "LOCAL_MANAGER"] } }, select: { tenantId: true } });
  return m?.tenantId ?? null;
}

async function systeemregel(thread: ChatThread, zin: string, nummer: string): Promise<void> {
  await postMessage(thread.id, "system", vul(zin, { nummer }), "system");
}

/**
 * Een bericht van de gebruiker in zijn eigen supportgesprek. "nps" = het was het cijfer na een afgeronde zaak: daar hoeft de
 * assistent niet op te antwoorden. Anders "gewoon".
 */
export async function zaakBijSupportBericht(thread: ChatThread, msg: ChatMessage, nu: Date = new Date()): Promise<"nps" | "gewoon"> {
  try {
    const eigenaar = thread.participants[0];
    if (!eigenaar || msg.from !== eigenaar) return "gewoon";
    const laatste = await laatsteZaak("chat", thread.id);
    const z = zaakZinnen(await userLocale(eigenaar));

    if (laatste?.status === "opgelost") {
      const score = msg.kind === "text" ? leesNpsCijfer(msg.text) : null;
      const gevraagd = laatste.npsGevraagdOp ? nu.getTime() - Date.parse(laatste.npsGevraagdOp) < NPS_VENSTER_MS : false;
      if (score !== null && gevraagd && !laatste.nps) {
        await werkZaakBij(laatste.id, { nps: { score, op: nu.toISOString() } }, nu);
        const dank = score >= 9 ? z.dankHoog : score >= 7 ? z.dankMidden : z.dankLaag;
        const m = await postMessage(thread.id, SUPPORT_AI_ID, dank, "text", { auto: true });
        await notifyNewMessage(thread, m, { stil: true });
        // een laag cijfer: een medewerker moet het weten, ook als de gebruiker verder niets schrijft
        if (score <= 6) await notifySupportGevraagd(thread, eigenaar, "gevraagd");
        return "nps";
      }
    }

    // alleen "hoi": nog geen vraag, dus nog geen zaak
    if (msg.kind === "text" && isAlleenGroet(msg.text)) return "gewoon";

    if (laatste && laatste.status !== "opgelost") {
      await werkZaakBij(laatste.id, {}, nu);
      return "gewoon";
    }
    if (laatste?.opgelostOp && nu.getTime() - Date.parse(laatste.opgelostOp) < HEROPEN_MS) {
      await werkZaakBij(laatste.id, { status: "open", opgelostOp: undefined, opgelostDoor: undefined, npsGevraagdOp: undefined, meting: undefined, analyse: undefined, analysePogingen: undefined }, nu);
      await systeemregel(thread, z.heropend, laatste.nummer);
      return "gewoon";
    }
    const zaak = await maakZaak(
      { bron: "chat", bronId: thread.id, eigenaarId: eigenaar, tenantId: await bedrijfVan(eigenaar), onderwerp: onderwerpUit(msg.kind === "text" ? msg.text : "Bijlage of spraakbericht") },
      // een tel eerder dan het bericht, zodat het eerste bericht zeker binnen de zaak valt
      new Date(Math.min(nu.getTime(), Date.parse(msg.at) || nu.getTime()) - 1000),
    );
    await systeemregel(thread, z.nummer, zaak.nummer);
    return "gewoon";
  } catch (err) {
    logger.warn("zaak bij supportbericht mislukt", { threadId: thread.id, error: err instanceof Error ? err.message : String(err) });
    return "gewoon";
  }
}

/** De berichten van een chatzaak voor de klok en voor de beoordeling: wie schreef wanneer wat (zonder systeemregels). */
export async function berichtenVanChatZaak(zaak: Zaak): Promise<(MeetBericht & { tekst: string })[]> {
  const eigenaar = zaak.eigenaarId ?? "";
  const van = Date.parse(zaak.aangemaaktOp);
  const tot = zaak.opgelostOp ? Date.parse(zaak.opgelostOp) : Number.POSITIVE_INFINITY;
  return (await getMessages(zaak.bronId, 400))
    .filter((m) => m.kind !== "system" && m.from !== "system" && !m.deleted)
    .filter((m) => {
      const t = Date.parse(m.at);
      return t >= van && t <= tot;
    })
    .map((m) => ({
      at: m.at,
      wie: m.from === eigenaar ? ("klant" as const) : m.from === SUPPORT_AI_ID ? ("assistent" as const) : ("mens" as const),
      tekst: m.kind === "text" ? m.text : `[${m.kind}]`,
    }));
}

/**
 * Een zaak afronden. Bij een chatzaak krijgt de gebruiker het bericht met de vraag om een cijfer (en een push, want hij
 * heeft de chat meestal dicht). `door` is de medewerker of "automatisch".
 */
export async function sluitZaak(id: string, door: string, nu: Date = new Date()): Promise<Zaak | null> {
  const zaak = await getZaak(id);
  if (!zaak || zaak.status === "opgelost") return zaak;
  const einde = nu.toISOString();
  let patch: Partial<Zaak> = { status: "opgelost", opgelostOp: einde, opgelostDoor: door };
  if (zaak.bron === "chat") {
    const berichten = await berichtenVanChatZaak({ ...zaak, opgelostOp: einde }).catch(() => []);
    patch = { ...patch, meting: meet(berichten, zaak.aangemaaktOp, einde) };
    const thread = await getThread(zaak.bronId).catch(() => null);
    if (thread && zaak.eigenaarId) {
      try {
        const z = zaakZinnen(await userLocale(zaak.eigenaarId));
        const m = await postMessage(thread.id, SUPPORT_AI_ID, vul(z.opgelost, { nummer: zaak.nummer }), "text", { auto: true });
        await notifyNewMessage(thread, m);
        patch.npsGevraagdOp = einde;
      } catch (err) {
        logger.warn("zaak: afrondbericht mislukt", { zaak: zaak.nummer, error: err instanceof Error ? err.message : String(err) });
      }
    }
  }
  return werkZaakBij(id, patch, nu);
}

export async function heropenZaak(id: string, nu: Date = new Date()): Promise<Zaak | null> {
  return werkZaakBij(id, { status: "open", opgelostOp: undefined, opgelostDoor: undefined, npsGevraagdOp: undefined, meting: undefined, analyse: undefined, analysePogingen: undefined }, nu);
}

const GESCHIL_STATUS: Record<string, ZaakStatus> = { OPEN: "open", UNDER_REVIEW: "open", ESCALATED: "geescaleerd", RESOLVED_APPROVED: "opgelost", RESOLVED_OVERRULED: "opgelost" };

/** Na elke stap van een geschil over uren: de zaak aanmaken of bijwerken naar de stand van het geschil. */
export async function zaakVanGeschil(disputeId: string, nu: Date = new Date()): Promise<Zaak | null> {
  try {
    const d = await prisma.dispute.findUnique({
      where: { id: disputeId },
      select: {
        id: true,
        status: true,
        reason: true,
        createdAt: true,
        resolvedAt: true,
        resolvedById: true,
        timesheet: { select: { freelancer: { select: { userId: true } }, branch: { select: { tenantId: true } }, assignment: { select: { shift: { select: { title: true } } } } } },
      },
    });
    if (!d) return null;
    const status = GESCHIL_STATUS[d.status] ?? "open";
    const klus = d.timesheet.assignment?.shift?.title;
    const bestaand = await laatsteZaak("geschil", d.id);
    const zaak =
      bestaand ??
      (await maakZaak(
        { bron: "geschil", bronId: d.id, eigenaarId: d.timesheet.freelancer.userId, tenantId: d.timesheet.branch.tenantId, onderwerp: onderwerpUit(`Uren${klus ? ` van "${klus}"` : ""}: ${d.reason}`), status },
        d.createdAt,
      ));
    if (status === "opgelost") {
      const einde = (d.resolvedAt ?? nu).toISOString();
      return werkZaakBij(
        zaak.id,
        {
          status,
          opgelostOp: einde,
          opgelostDoor: d.resolvedById ?? "werker",
          meting: { eersteReactieSec: null, eersteMensSec: null, doorlooptijdSec: Math.max(0, Math.round((Date.parse(einde) - d.createdAt.getTime()) / 1000)), berichtenKlant: 0, berichtenZekerflex: 0, door: d.resolvedById ? "medewerker" : "niemand" },
        },
        nu,
      );
    }
    return zaak.status === status ? zaak : werkZaakBij(zaak.id, { status }, nu);
  } catch (err) {
    logger.warn("zaak van geschil mislukt", { disputeId, error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

/** Na een telefoongesprek met de AI-telefonist (lib/telephony/outcome.ts): één zaak per gesprek. */
export async function zaakVanGesprek(callId: string, nu: Date = new Date()): Promise<Zaak | null> {
  try {
    const rec = await getCall(callId);
    if (!rec?.outcome || (await laatsteZaak("telefoon", callId))) return null;
    const opvolgen = rec.outcome.interested || Boolean(rec.outcome.callbackNote);
    const zaak = await maakZaak({ bron: "telefoon", bronId: callId, eigenaarId: null, tenantId: null, onderwerp: onderwerpUit(rec.outcome.summary) }, new Date(rec.at));
    const beurten: MeetBericht[] = rec.transcript.filter((t) => t.text.trim()).map((t) => ({ at: t.at, wie: t.who === "beller" ? ("klant" as const) : ("assistent" as const) }));
    const einde = beurten.at(-1)?.at ?? rec.updatedAt;
    return werkZaakBij(zaak.id, { meting: meet(beurten, rec.at, einde), ...(opvolgen ? {} : { status: "opgelost" as const, opgelostOp: einde, opgelostDoor: "assistent" }) }, nu);
  } catch (err) {
    logger.warn("zaak van telefoongesprek mislukt", { callId, error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

export interface MailVoorZaak {
  /** Message-ID zonder < >: het enige id dat blijft kloppen als de mail naar een andere map gaat */
  messageId: string | null;
  onderwerp: string | null;
  vanAdres: string | null;
  /** de ronde stuurde zelf het eerste antwoord (werkzoekende): dan is de zaak meteen afgerond */
  beantwoord: boolean;
}

/**
 * Een mail van een mens aan info@ (lib/mail/info-ronde.ts): één zaak per Message-ID, ook als de ronde de mail twee keer
 * ziet. Hoort het adres bij een account, dan staat de zaak op die gebruiker; anders op niemand, met het adres gemaskeerd.
 * De tekst van de mail wordt niet overgenomen: die blijft in de mailbox.
 */
export async function zaakVanMail(mail: MailVoorZaak, nu: Date = new Date()): Promise<Zaak | null> {
  try {
    const id = (mail.messageId ?? "").trim().slice(0, 200);
    if (!id) return null;
    const bestaand = await laatsteZaak("mail", id);
    if (bestaand) return mail.beantwoord && bestaand.status === "open" ? werkZaakBij(bestaand.id, { status: "opgelost", opgelostOp: nu.toISOString(), opgelostDoor: "assistent" }, nu) : bestaand;
    const adres = (mail.vanAdres ?? "").trim().toLowerCase();
    const gebruiker = adres ? await prisma.user.findUnique({ where: { email: adres }, select: { id: true } }).catch(() => null) : null;
    const i = adres.lastIndexOf("@");
    const zaak = await maakZaak(
      {
        bron: "mail",
        bronId: id,
        eigenaarId: gebruiker?.id ?? null,
        tenantId: gebruiker ? await bedrijfVan(gebruiker.id) : null,
        onderwerp: onderwerpUit(mail.onderwerp ?? ""),
        ...(i >= 1 ? { afzender: `${adres[0]}***${adres.slice(i)}` } : {}),
      },
      nu,
    );
    return mail.beantwoord ? werkZaakBij(zaak.id, { status: "opgelost", opgelostOp: nu.toISOString(), opgelostDoor: "assistent" }, nu) : zaak;
  } catch (err) {
    logger.warn("zaak van mail mislukt", { error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

/** Chatzaken waar drie dagen niets meer in gebeurde, sluiten vanzelf (geëscaleerde zaken nooit). Geeft het aantal terug. */
export async function sluitStilleZaken(nu: Date = new Date(), max = 20): Promise<number> {
  const stil = (await alleZaken()).filter((z) => z.bron === "chat" && z.status === "open" && nu.getTime() - Date.parse(z.bijgewerktOp) > VANZELF_DICHT_MS).slice(0, max);
  let n = 0;
  for (const z of stil) {
    // wacht de gebruiker nog op antwoord, dan blijft de zaak open: die is niet stil, die is blijven liggen
    const laatste = (await berichtenVanChatZaak(z).catch(() => [])).at(-1);
    if (!laatste || laatste.wie === "klant") continue;
    if (await sluitZaak(z.id, "automatisch", nu).catch(() => null)) n++;
  }
  return n;
}
