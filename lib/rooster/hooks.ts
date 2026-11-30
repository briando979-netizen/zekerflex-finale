import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";
import { adapterVoor } from "@/lib/rooster/adapters";
import type { RoosterDienst, WerkerOpDienst } from "@/lib/rooster/model";
import { bewaarDienst, leesDienst, leesKlusVerwijzing, leesKoppeling } from "@/lib/rooster/store";
import { metHerhaling, schrijfWerkerTerug, verbindingVan, werkerVan } from "@/lib/rooster/uitvoeren";

// ---------------------------------------------------------------------------
// Wat er in ZekerFlex gebeurt met een klus uit een rooster, terug naar dat rooster (bouwopdracht §3.3–§3.5):
//   - een werker is aangenomen (webhook-gebeurtenis shift.matched)  → de werker in het rooster op de dienst zetten
//   - uren goedgekeurd (timesheet.approved)                           → de uren terug in het rooster, als het systeem dat kan
//   - de werker zegt af                                               → zijn plek in het rooster weer vrij; de klus gaat in
//                                                                       ZekerFlex weer open (dat doet de afzegroute zelf)
//   - de werkgever annuleert de klus in ZekerFlex                     → onze plekken vrij; de dienst nooit vanzelf opnieuw
// Een klus zonder roosterdienst doet niets (één KV-lezing). Nooit een fout naar de aanroeper: dit loopt achteraf.
// ---------------------------------------------------------------------------

async function dienstBijKlus(shiftId: string) {
  const ref = await leesKlusVerwijzing(shiftId);
  if (!ref) return null;
  const [k, d] = await Promise.all([leesKoppeling(ref.tenantId, ref.provider), leesDienst(ref.tenantId, ref.provider, ref.externId)]);
  const adapter = adapterVoor(ref.provider);
  if (!k || !k.actief || !d || !adapter) return null;
  return { k, d, adapter };
}

/** Wordt aangeroepen naast elke uitgaande webhook (lib/webhooks/dispatcher.ts). */
export async function roosterNaGebeurtenis(eventType: string, payload: Record<string, unknown>): Promise<void> {
  try {
    if (eventType === "shift.matched" && typeof payload.shiftId === "string" && typeof payload.freelancerId === "string") {
      await werkerAangenomen(payload.shiftId, payload.freelancerId);
    } else if (eventType === "timesheet.approved" && typeof payload.timesheetId === "string") {
      await urenGoedgekeurd(payload.timesheetId);
    }
  } catch (e) {
    logger.warn("rooster: terugschrijven mislukt", { eventType, soort: e instanceof Error ? e.name : "onbekend" });
  }
}

/** Voegt de werker toe aan de dienst; een vrijgekomen plek (iemand zegde af) krijgt hem eerst. Puur. */
export function metNieuweWerker(werkers: readonly WerkerOpDienst[], freelancerId: string, naam: string): WerkerOpDienst[] {
  if (werkers.some((w) => w.freelancerId === freelancerId && !w.vrij)) return [...werkers];
  const vrij = werkers.findIndex((w) => w.vrij);
  const nieuw: WerkerOpDienst = { freelancerId, naam, plek: null, teSchrijven: true, urenTeruggeschreven: false, vrij: false };
  if (vrij < 0) return [...werkers, nieuw];
  return werkers.map((w, i) => (i === vrij ? { ...nieuw, plek: w.plek } : w));
}

export async function werkerAangenomen(shiftId: string, freelancerId: string): Promise<void> {
  const r = await dienstBijKlus(shiftId);
  if (!r || !["doorgezet", "gevuld"].includes(r.d.status)) return;
  if (r.d.werkers.some((w) => w.freelancerId === freelancerId && !w.vrij && !w.teSchrijven)) return; // staat er al
  const werker = await werkerVan(freelancerId);
  const d: RoosterDienst = { ...r.d, status: "gevuld", werkers: metNieuweWerker(r.d.werkers, freelancerId, werker?.naam ?? ""), bijgewerkt: new Date().toISOString() };
  await bewaarDienst(d);
  await schrijfWerkerTerug(r.k, d, r.adapter);
}

export async function urenGoedgekeurd(timesheetId: string): Promise<void> {
  const ts = await prisma.timesheet.findUnique({
    where: { id: timesheetId },
    select: { actualStart: true, actualEnd: true, scheduledStart: true, scheduledEnd: true, breakMinutes: true, billableMinutes: true, freelancerId: true, assignment: { select: { shiftId: true } } },
  });
  if (!ts?.assignment) return;
  const r = await dienstBijKlus(ts.assignment.shiftId);
  if (!r) return;
  const w = r.d.werkers.find((x) => x.freelancerId === ts.freelancerId);
  if (!w || w.urenTeruggeschreven) return;
  const werker = await werkerVan(ts.freelancerId);
  if (!werker) return;
  const uren = {
    start: (ts.actualStart ?? ts.scheduledStart).toISOString(),
    eind: (ts.actualEnd ?? ts.scheduledEnd).toISOString(),
    pauzeMinuten: ts.breakMinutes,
    minuten: ts.billableMinutes,
  };
  let ok = false;
  let melding = "";
  try {
    const res = await metHerhaling(() => r.adapter.schrijfUrenTerug(verbindingVan(r.k), r.d.dienst, uren, werker, w.plek));
    ok = res.ok;
    melding = res.ok ? (res.melding ?? "") : res.melding;
  } catch (e) {
    melding = e instanceof Error ? e.message : "onbekend";
  }
  const werkers = r.d.werkers.map((x) => (x.freelancerId === ts.freelancerId ? { ...x, urenTeruggeschreven: ok } : x));
  const klaar = werkers.filter((x) => !x.vrij).every((x) => x.urenTeruggeschreven);
  await bewaarDienst({ ...r.d, werkers, status: klaar ? "gewerkt" : r.d.status, bijgewerkt: new Date().toISOString() });
  await recordAudit({
    category: "TIMESHEET",
    action: ok ? "rooster.uren_teruggeschreven" : "rooster.uren_niet_teruggeschreven",
    actorLabel: `integration:${r.k.provider}`,
    severity: ok ? "info" : "warning",
    summary: ok ? `Goedgekeurde uren in het rooster gezet (${r.adapter.naam})` : `Uren niet in het rooster gezet (${r.adapter.naam}): ${melding}`,
    targetType: "timesheet",
    targetId: timesheetId,
    metadata: { externId: r.d.externId, provider: r.k.provider, minuten: uren.minuten },
  });
}

/** De werker zegt af: zijn plek in het rooster komt vrij (de volgende werker krijgt hem); de klus gaat in ZekerFlex weer open. */
export async function roosterWerkerAfgezegd(shiftId: string, freelancerId: string): Promise<void> {
  try {
    const r = await dienstBijKlus(shiftId);
    if (!r) return;
    const w = r.d.werkers.find((x) => x.freelancerId === freelancerId && !x.vrij);
    if (!w) return;
    const plek = w.plek ? await geefPlekVrij(r, w.plek, "afgezegd") : null;
    const werkers = r.d.werkers.map((x) => (x === w ? { ...x, vrij: true, teSchrijven: false, plek: plek ?? x.plek } : x));
    const nogIemand = werkers.some((x) => !x.vrij);
    await bewaarDienst({ ...r.d, werkers, status: nogIemand ? "gevuld" : "doorgezet", bijgewerkt: new Date().toISOString() });
  } catch (e) {
    logger.warn("rooster: afzeggen niet verwerkt", { soort: e instanceof Error ? e.name : "onbekend" });
  }
}

/** De werkgever annuleert de klus in ZekerFlex: onze plekken vrij, en deze dienst nooit vanzelf opnieuw doorzetten. */
export async function roosterKlusGeannuleerd(shiftId: string): Promise<void> {
  try {
    const r = await dienstBijKlus(shiftId);
    if (!r) return;
    const werkers: WerkerOpDienst[] = [];
    for (const w of r.d.werkers) werkers.push({ ...w, vrij: true, teSchrijven: false, plek: w.plek && !w.vrij ? await geefPlekVrij(r, w.plek, "geannuleerd") : w.plek });
    await bewaarDienst({ ...r.d, status: "geannuleerd", werkers, handmatigGestopt: true, bijgewerkt: new Date().toISOString() });
  } catch (e) {
    logger.warn("rooster: annuleren niet verwerkt", { soort: e instanceof Error ? e.name : "onbekend" });
  }
}

/** Geeft de plek vrij in het rooster en geeft de plek terug zoals het systeem hem daarna kent (Shiftbase kan het id wijzigen). */
async function geefPlekVrij(r: NonNullable<Awaited<ReturnType<typeof dienstBijKlus>>>, plek: string, waarom: string): Promise<string> {
  if (!r.adapter.trekWerkerTerug) return plek;
  const res = await metHerhaling(() => r.adapter.trekWerkerTerug!(verbindingVan(r.k), r.d.dienst, plek)).catch(() => ({ ok: false as const, melding: "onbekend", tijdelijk: true }));
  await recordAudit({
    category: "MATCHING",
    action: res.ok ? "rooster.werker_teruggetrokken" : "rooster.werker_terugtrekken_mislukt",
    actorLabel: `integration:${r.k.provider}`,
    severity: res.ok ? "info" : "warning",
    summary: res.ok ? `Plek in het rooster vrijgegeven (${waarom})` : `Plek in het rooster niet vrijgegeven (${waarom}): ${res.ok ? "" : res.melding}`,
    targetType: "shift",
    ...(r.d.shiftId ? { targetId: r.d.shiftId } : {}),
    metadata: { externId: r.d.externId, provider: r.k.provider },
  });
  return res.ok && res.externId ? res.externId : plek;
}
