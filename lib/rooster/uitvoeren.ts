import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { principalForUser } from "@/lib/auth";
import { createShift, createShiftSchema, MIN_SHIFT_RATE_CENTS } from "@/lib/shifts/create";
import { ruimVerlopenReactiesOp } from "@/lib/offers/expire";
import { sendUserPush } from "@/lib/notifications/push";
import { kvAppend } from "@/lib/storage/kv";
import { adapterVoor } from "@/lib/rooster/adapters";
import { planSync, regelReden, type SyncActie } from "@/lib/rooster/plan";
import type { Koppeling, RoosterDienst, SyncUitslag } from "@/lib/rooster/model";
import {
  bewaarDienst,
  bewaarKlusVerwijzing,
  bewaarKoppeling,
  dienstenVan,
  leesDienst,
  leesKoppeling,
  nieuweDienst,
  openCredentials,
  wisselStatus,
} from "@/lib/rooster/store";
import { RoosterFout, VOORUIT_DAGEN, type ExterneDienst, type RoosterAdapter, type RoosterWerker, type Verbinding } from "@/lib/rooster/types";

// ---------------------------------------------------------------------------
// De uitvoering van een roosterkoppeling: synchroniseren (bouwopdracht §4), een dienst doorzetten naar een klus (§3.2), de
// werker en de uren terugschrijven (§3.3, §3.4) en wijzigingen of annuleringen afhandelen (§3.5). De beslissing staat in
// lib/rooster/plan.ts; hier gebeurt het werk. Elke stap staat in het auditspoor (categorie MATCHING, actor
// `integration:<systeem>`); elke ronde ook kort in het logboek van de koppeling (KV `rooster:log:<tenantId>:<systeem>`).
// Nooit een token in een log of fout.
// ---------------------------------------------------------------------------

const ACTOR = (k: Pick<Koppeling, "provider">) => `integration:${k.provider}`;

export function verbindingVan(k: Koppeling): Verbinding {
  const credentials = openCredentials(k);
  if (!credentials) throw new RoosterFout("De sleutel van de koppeling is niet meer te lezen. Koppel opnieuw.", { tijdelijk: false });
  return { provider: k.provider, credentials, account: k.account };
}

/** Opnieuw proberen bij een tijdelijke fout (429, 5xx, netwerk), met een oplopende wachttijd (bouwopdracht §4). */
export async function metHerhaling<T>(werk: () => Promise<T>, pogingen = 3, wachtMs = 1_000, slaap = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<T> {
  let laatste: unknown;
  for (let i = 0; i < pogingen; i++) {
    try {
      return await werk();
    } catch (e) {
      laatste = e;
      if (!(e instanceof RoosterFout) || !e.tijdelijk || i === pogingen - 1) throw e;
      await slaap(wachtMs * 2 ** i);
    }
  }
  throw laatste;
}

const foutTekst = (e: unknown): string =>
  e instanceof RoosterFout || e instanceof AppError ? e.message : "Er ging iets mis bij het roostersysteem. De volgende ronde probeert het opnieuw.";

export const logSleutel = (k: Pick<Koppeling, "tenantId" | "provider">) => `rooster:log:${k.tenantId}:${k.provider}`;

export type { SyncUitslag };

// --- doorzetten ----------------------------------------------------------------------------------------------------

export type DoorzetUitslag = { ok: true; shiftId: string } | { ok: false; melding: string };

const REGEL_TEKST: Record<string, string> = {
  "geen-vestiging": "Koppel eerst de vestiging van deze dienst aan een ZekerFlex-vestiging.",
  "geen-functie": "Koppel eerst de functie van deze dienst aan een ZekerFlex-functie met een uurtarief.",
  "te-laat": "Deze dienst begint te snel om vanzelf door te zetten.",
  voorbij: "Deze dienst is al begonnen of voorbij.",
};

/**
 * Maakt van een open dienst een complete ZekerFlex-klus (datum, tijden, pauze, functie, vestiging en tarief ingevuld). Twee
 * keer tegelijk (twee klikken, of een klik tijdens een ronde) kan niet: de status gaat met vergelijk-en-wissel van open naar
 * doorgezet, en alleen wie dat lukt plaatst de klus.
 */
export async function zetDienstDoor(k: Koppeling, externId: string, door: "handmatig" | "automatisch", actorUserId?: string, nu = new Date()): Promise<DoorzetUitslag> {
  const d = await leesDienst(k.tenantId, k.provider, externId);
  if (!d) return { ok: false, melding: "Deze dienst staat niet (meer) in je rooster." };
  if (d.status !== "open") return d.shiftId ? { ok: true, shiftId: d.shiftId } : { ok: false, melding: "Deze dienst is al doorgezet of niet meer open." };
  const reden = regelReden(k, d.dienst, nu, door === "automatisch");
  if (reden) return { ok: false, melding: REGEL_TEKST[reden] ?? reden };

  const bezig: RoosterDienst = { ...d, status: "doorgezet", bijgewerkt: nu.toISOString() };
  if (!(await wisselStatus(d, "open", bezig))) {
    const nieuw = await leesDienst(k.tenantId, k.provider, externId);
    return nieuw?.shiftId ? { ok: true, shiftId: nieuw.shiftId } : { ok: false, melding: "Deze dienst wordt al doorgezet." };
  }

  try {
    const principal = await principalForUser(actorUserId ?? k.verbondenDoorUserId);
    if (!principal) throw AppError.forbidden("De gebruiker die de koppeling maakte, bestaat niet meer. Koppel opnieuw.");
    const functie = k.functies[d.dienst.functieId ?? ""];
    const branchId = k.vestigingen[d.dienst.vestigingId];
    if (!functie || !branchId) throw AppError.validation(REGEL_TEKST["geen-functie"] ?? "Koppel eerst de functie.");
    const input = createShiftSchema.parse({
      branchId,
      title: functie.titel,
      ...(d.dienst.omschrijving ? { description: d.dienst.omschrijving.slice(0, 1000) } : {}),
      startsAt: d.dienst.start,
      endsAt: d.dienst.eind,
      breakMinutes: Math.min(240, Math.max(0, Math.round(d.dienst.pauzeMinuten))),
      hourlyRateCents: Math.max(MIN_SHIFT_RATE_CENTS, Math.round(functie.uurtariefCents)),
      positions: Math.min(50, Math.max(1, Math.round(d.dienst.aantal))),
    });
    const res = await createShift(principal, input, null);
    await bewaarDienst({ ...bezig, shiftId: res.shiftId, bijgewerkt: new Date().toISOString() });
    await bewaarKlusVerwijzing(res.shiftId, { tenantId: k.tenantId, provider: k.provider, externId });
    await recordAudit({
      category: "MATCHING",
      action: "rooster.dienst_doorgezet",
      actorUserId: actorUserId ?? k.verbondenDoorUserId,
      actorLabel: ACTOR(k),
      summary: `Dienst uit ${adapterVoor(k.provider)?.naam ?? k.provider} doorgezet als klus (${door})`,
      targetType: "shift",
      targetId: res.shiftId,
      metadata: { externId, door, provider: k.provider },
    });
    return { ok: true, shiftId: res.shiftId };
  } catch (e) {
    // terug naar open, zodat het later opnieuw kan
    await wisselStatus(bezig, "doorgezet", { ...d, bijgewerkt: new Date().toISOString() }).catch(() => undefined);
    logger.warn("rooster: doorzetten mislukt", { provider: k.provider, soort: e instanceof Error ? e.name : "onbekend" });
    return { ok: false, melding: foutTekst(e) };
  }
}

// --- de werker en de uren terugschrijven ----------------------------------------------------------------------------

export async function werkerVan(freelancerId: string): Promise<RoosterWerker | null> {
  const f = await prisma.freelancerProfile.findUnique({ where: { id: freelancerId }, select: { user: { select: { id: true, fullName: true, email: true, phone: true } } } });
  if (!f) return null;
  return { zekerflexId: f.user.id, naam: f.user.fullName, email: f.user.email, telefoon: f.user.phone };
}

/**
 * Zet elke aangenomen werker die nog niet in het rooster staat op de oorspronkelijke dienst (een vrijgekomen plek krijgt de
 * nieuwe werker). Wat niet lukt, probeert de volgende ronde opnieuw. Geeft het aantal geschreven werkers.
 */
export async function schrijfWerkerTerug(k: Koppeling, d: RoosterDienst, adapter: RoosterAdapter): Promise<number> {
  let geschreven = 0;
  const werkers = [...d.werkers];
  for (let i = 0; i < werkers.length; i++) {
    const w = werkers[i];
    if (!w || !w.teSchrijven) continue;
    const werker = await werkerVan(w.freelancerId);
    if (!werker) continue;
    let melding: string | null = null;
    let plek: string | null = null;
    try {
      const r = await metHerhaling(() => adapter.wijsWerkerToe(verbindingVan(k), d.dienst, werker, w.plek));
      if (r.ok) plek = r.externId ?? w.plek ?? "";
      else melding = r.melding;
    } catch (e) {
      melding = foutTekst(e);
    }
    const ok = plek !== null;
    if (ok) {
      werkers[i] = { ...w, plek, teSchrijven: false, vrij: false };
      geschreven++;
    }
    await recordAudit({
      category: "MATCHING",
      action: ok ? "rooster.werker_teruggeschreven" : "rooster.werker_terugschrijven_mislukt",
      actorLabel: ACTOR(k),
      severity: ok ? "info" : "warning",
      summary: ok ? `Werker in het rooster gezet (${adapter.naam})` : `Werker nog niet in het rooster gezet (${adapter.naam}): ${melding ?? "onbekend"}`,
      targetType: "shift",
      ...(d.shiftId ? { targetId: d.shiftId } : {}),
      metadata: { externId: d.externId, provider: k.provider },
    });
  }
  const vers = (await leesDienst(k.tenantId, k.provider, d.externId)) ?? d;
  await bewaarDienst({ ...vers, werkers, bijgewerkt: new Date().toISOString() });
  return geschreven;
}

// --- een ronde ------------------------------------------------------------------------------------------------------

/** Eén synchronisatie van één koppeling: open diensten van de komende 14 dagen ophalen en het plan uitvoeren. */
export async function synchroniseerKoppeling(k: Koppeling, nu = new Date()): Promise<SyncUitslag> {
  const uit: SyncUitslag = { opgehaald: 0, nieuw: 0, doorgezet: 0, aangepast: 0, geannuleerd: 0, conflicten: 0, teruggeschreven: 0, fout: null };
  const adapter = adapterVoor(k.provider);
  try {
    if (!adapter) throw new RoosterFout("Deze koppeling is nog niet beschikbaar.", { tijdelijk: false });
    const v = verbindingVan(k);
    const tot = new Date(nu.getTime() + VOORUIT_DAGEN * 86_400_000);
    const open = await metHerhaling(() => adapter.haalOpenDiensten(v, nu, tot));
    uit.opgehaald = open.length;
    const bestaande = await dienstenVan(k.tenantId, k.provider);

    // een gevulde dienst die niet meer open staat: opnieuw ophalen om een verwijdering of wijziging te zien (hooguit 25 per ronde)
    const gevuldNu = new Map<string, ExterneDienst | null>();
    if (adapter.haalDienst) {
      const openIds = new Set(open.map((o) => o.id));
      for (const d of bestaande.filter((b) => b.status === "gevuld" && !openIds.has(b.externId) && b.werkers.some((w) => w.plek) && Date.parse(b.dienst.eind) > nu.getTime()).slice(0, 25)) {
        try {
          const plekken = d.werkers.flatMap((w) => (w.plek ? [w.plek] : []));
          gevuldNu.set(d.externId, await metHerhaling(() => adapter.haalDienst!(v, d.dienst, plekken)));
        } catch {
          /* niet te zien: geen conclusie */
        }
      }
    }

    const acties = planSync({ koppeling: k, bestaande, open, gevuldNu, nu });
    for (const a of acties) {
      try {
        await voerUit(k, a, adapter, nu, uit);
      } catch (e) {
        logger.warn("rooster: actie mislukt", { provider: k.provider, actie: a.soort, soort: e instanceof Error ? e.name : "onbekend" });
      }
    }
  } catch (e) {
    uit.fout = foutTekst(e);
  }

  // alleen de stand van de ronde bijwerken (opnieuw lezen: de werkgever kan intussen iets hebben aangepast)
  const vers = await leesKoppeling(k.tenantId, k.provider);
  if (vers) await bewaarKoppeling({ ...vers, laatstGesynchroniseerd: nu.toISOString(), laatsteFout: uit.fout });
  await kvAppend(logSleutel(k), { op: nu.toISOString(), ...uit }, 50).catch(() => undefined);
  const veranderd = uit.nieuw + uit.doorgezet + uit.aangepast + uit.geannuleerd + uit.conflicten + uit.teruggeschreven > 0;
  if (veranderd || uit.fout) {
    await recordAudit({
      category: "MATCHING",
      action: "rooster.gesynchroniseerd",
      actorLabel: ACTOR(k),
      severity: uit.fout ? "warning" : "info",
      summary: `Rooster (${adapter?.naam ?? k.provider}): ${uit.opgehaald} opgehaald, ${uit.nieuw} nieuw, ${uit.doorgezet} doorgezet, ${uit.aangepast} aangepast, ${uit.geannuleerd} geannuleerd, ${uit.conflicten} conflicten, ${uit.teruggeschreven} teruggeschreven${uit.fout ? ` — fout: ${uit.fout}` : ""}`,
      targetType: "tenant",
      targetId: k.tenantId,
      metadata: { provider: k.provider, ...uit },
    });
  }
  return uit;
}

async function voerUit(k: Koppeling, a: SyncActie, adapter: RoosterAdapter, nu: Date, uit: SyncUitslag): Promise<void> {
  switch (a.soort) {
    case "nieuw": {
      if (await nieuweDienst(k.tenantId, k.provider, a.dienst, nu)) uit.nieuw++;
      if (a.doorzetten && (await zetDienstDoor(k, a.dienst.id, "automatisch", undefined, nu)).ok) uit.doorgezet++;
      return;
    }
    case "bijwerken": {
      const d = await leesDienst(k.tenantId, k.provider, a.externId);
      if (!d) return;
      await bewaarDienst({ ...d, dienst: a.dienst, status: d.status === "geannuleerd" ? "open" : d.status, bijgewerkt: nu.toISOString() });
      uit.aangepast++;
      return;
    }
    case "doorzetten": {
      if ((await zetDienstDoor(k, a.externId, "automatisch", undefined, nu)).ok) uit.doorgezet++;
      return;
    }
    case "klusAanpassen": {
      const d = await leesDienst(k.tenantId, k.provider, a.externId);
      if (!d) return;
      const shift = await prisma.shift.findUnique({ where: { id: a.shiftId }, select: { id: true, status: true, assignments: { where: { cancelledAt: null }, select: { id: true } } } });
      if (!shift) return;
      if (shift.assignments.length > 0) {
        await markeerConflict(k, d, "gewijzigd", a.dienst, nu);
        uit.conflicten++;
        return;
      }
      if (!["DRAFT", "OPEN", "MATCHING", "PARTIALLY_FILLED"].includes(shift.status)) return;
      const start = new Date(a.dienst.start);
      const eind = new Date(a.dienst.eind);
      if (!(eind > start) || start.getTime() <= nu.getTime()) return;
      await prisma.shift.update({ where: { id: shift.id }, data: { startsAt: start, endsAt: eind, breakMinutes: Math.min(240, Math.max(0, Math.round(a.dienst.pauzeMinuten))) } });
      await bewaarDienst({ ...d, dienst: a.dienst, bijgewerkt: nu.toISOString() });
      await recordAudit({
        category: "MATCHING",
        action: "shift.updated",
        actorLabel: ACTOR(k),
        summary: `Klus aangepast aan het rooster (${adapter.naam})`,
        targetType: "shift",
        targetId: shift.id,
        metadata: { externId: a.externId, provider: k.provider },
      });
      uit.aangepast++;
      return;
    }
    case "vervallen": {
      const d = await leesDienst(k.tenantId, k.provider, a.externId);
      if (d && d.status === "open") await bewaarDienst({ ...d, status: "geannuleerd", bijgewerkt: nu.toISOString() });
      return;
    }
    case "klusAnnuleren": {
      const d = await leesDienst(k.tenantId, k.provider, a.externId);
      if (!d) return;
      const shift = await prisma.shift.findUnique({
        where: { id: a.shiftId },
        select: { id: true, title: true, status: true, assignments: { where: { cancelledAt: null }, select: { freelancerId: true }, take: 1 } },
      });
      if (!shift) return;
      const toegewezen = shift.assignments[0];
      if (toegewezen) {
        // er is net iemand aangenomen (de melding daarvan liep nog): gevuld, niet annuleren
        if (!d.werkers.some((w) => w.freelancerId === toegewezen.freelancerId)) {
          const werker = await werkerVan(toegewezen.freelancerId);
          const nieuw = { freelancerId: toegewezen.freelancerId, naam: werker?.naam ?? "", plek: null, teSchrijven: true, urenTeruggeschreven: false, vrij: false };
          await bewaarDienst({ ...d, status: "gevuld", werkers: [...d.werkers, nieuw], bijgewerkt: nu.toISOString() });
        }
        return;
      }
      if (!["COMPLETED", "CANCELLED"].includes(shift.status)) {
        await prisma.shift.update({ where: { id: shift.id }, data: { status: "CANCELLED" } });
        await recordAudit({
          category: "MATCHING",
          action: "shift.cancelled_by_roster",
          actorLabel: ACTOR(k),
          summary: `Klus "${shift.title}" geannuleerd: de dienst staat niet meer open in het rooster (${adapter.naam})`,
          targetType: "shift",
          targetId: shift.id,
          metadata: { externId: a.externId, provider: k.provider },
        });
        // wie al reageerde, hoort het (de reactie vervalt met een melding "helaas niet uitgekozen")
        await ruimVerlopenReactiesOp(nu).catch(() => undefined);
      }
      await bewaarDienst({ ...d, status: "geannuleerd", bijgewerkt: nu.toISOString() });
      uit.geannuleerd++;
      return;
    }
    case "conflict": {
      const d = await leesDienst(k.tenantId, k.provider, a.externId);
      if (!d || d.status === "conflict") return;
      await markeerConflict(k, d, a.reden, a.dienst, nu);
      uit.conflicten++;
      return;
    }
    case "werkerSchrijven": {
      const d = await leesDienst(k.tenantId, k.provider, a.externId);
      if (d?.werkers.some((w) => w.teSchrijven)) uit.teruggeschreven += await schrijfWerkerTerug(k, d, adapter);
      return;
    }
  }
}

/**
 * Een dienst met een aangenomen werker is in het rooster gewijzigd of verwijderd: niet vanzelf annuleren (bouwopdracht §3.5).
 * De werkgever krijgt een melding en beslist zelf, volgens het bestaande annuleringsbeleid.
 */
async function markeerConflict(k: Koppeling, d: RoosterDienst, reden: "gewijzigd" | "verwijderd", nieuw: ExterneDienst | null, nu: Date): Promise<void> {
  const naam = adapterVoor(k.provider)?.naam ?? k.provider;
  const tekst = reden === "verwijderd" ? `De dienst is in ${naam} verwijderd, maar er is al een werker aangenomen.` : `De dienst is in ${naam} gewijzigd, maar er is al een werker aangenomen.`;
  await bewaarDienst({ ...d, status: "conflict", conflict: tekst, ...(nieuw ? { dienst: nieuw } : {}), bijgewerkt: nu.toISOString() });
  await recordAudit({
    category: "MATCHING",
    action: "rooster.conflict",
    actorLabel: ACTOR(k),
    severity: "warning",
    summary: tekst,
    targetType: "shift",
    ...(d.shiftId ? { targetId: d.shiftId } : {}),
    metadata: { externId: d.externId, provider: k.provider, reden },
  });
  // meldingen aan een opdrachtgever blijven Nederlands (AGENTS.md)
  await sendUserPush([k.verbondenDoorUserId], {
    title: `Rooster: controleer een dienst`,
    body: `${tekst} Bevestig in ZekerFlex wat er moet gebeuren.`,
    data: { type: "ROOSTER", url: d.shiftId ? `/werkgever/diensten/${d.shiftId}` : "/werkgever/rooster", tag: `rooster-conflict-${d.externId}` },
    ttlSeconds: 86_400,
  }).catch(() => 0);
}
