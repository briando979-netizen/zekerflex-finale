import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { featureEnabled } from "@/lib/flags";
import { kvGet } from "@/lib/storage/kv";
import { MIN_SHIFT_RATE_CENTS } from "@/lib/shifts/create";
import { adapterVoor } from "@/lib/rooster/adapters";
import { regelReden } from "@/lib/rooster/plan";
import type { FunctieKoppeling, KoppelModus, Koppeling, PubliekeKoppeling, RoosterOverzicht, SyncUitslag } from "@/lib/rooster/model";
import { bewaarKoppeling, dienstenVan, koppelingenVan, leesKoppeling, sealCredentials, verwijderKoppeling } from "@/lib/rooster/store";
import { logSleutel, metHerhaling, synchroniseerKoppeling, verbindingVan, zetDienstDoor } from "@/lib/rooster/uitvoeren";
import { ROOSTER_NAMEN, ROOSTER_PROVIDERS, ROOSTER_VLAG, RoosterFout, type RoosterProvider } from "@/lib/rooster/types";

// ---------------------------------------------------------------------------
// Wat het scherm "Koppelingen → Roostersoftware" van een werkgever doet (app/api/werkgever/rooster/route.ts): koppelen en
// ontkoppelen (§3.1), instellingen, de koppeltabel (§6.2), nu synchroniseren en open diensten doorzetten (§3.2). Het token
// gaat er alleen in, nooit terug naar de browser.
// ---------------------------------------------------------------------------

export const roosterAan = () => featureEnabled(ROOSTER_VLAG);

export async function eisRoosterAan(): Promise<void> {
  // geen 403 (CrowdSec telt die): een uitgezet onderdeel is 423 met een eigen code
  if (!(await roosterAan())) throw AppError.roosterUit();
}

/** De koppeling zoals de browser hem mag zien (zonder token). */
export function publiekeKoppeling(k: Koppeling): PubliekeKoppeling {
  const { credentialsSealed: _verzegeld, ...rest } = k;
  return rest;
}

export async function overzicht(tenantId: string, nu = new Date()): Promise<RoosterOverzicht> {
  const aan = await roosterAan();
  const systemen = ROOSTER_PROVIDERS.map((p) => ({ provider: p, naam: ROOSTER_NAMEN[p], beschikbaar: adapterVoor(p) !== null }));
  if (!aan) return { aan, systemen, koppelingen: [], vestigingen: [], minUurtariefCents: MIN_SHIFT_RATE_CENTS, diensten: [], log: [], urenViaKoppeling: 0 };
  const [koppelingen, vestigingen] = await Promise.all([
    koppelingenVan(tenantId),
    prisma.branch.findMany({ where: { tenantId, kind: "PERMANENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const diensten: RoosterOverzicht["diensten"] = [];
  const log: RoosterOverzicht["log"] = [];
  const shiftIds: string[] = [];
  for (const k of koppelingen) {
    for (const d of await dienstenVan(tenantId, k.provider)) {
      if (d.shiftId) shiftIds.push(d.shiftId);
      // alleen wat nog speelt: komende diensten en conflicten
      if (d.status === "conflict" || Date.parse(d.dienst.eind) > nu.getTime()) diensten.push({ ...d, reden: d.status === "open" ? regelReden(k, d.dienst, nu, false) : null });
    }
    log.push(...((await kvGet<({ op: string } & SyncUitslag)[]>(logSleutel(k))) ?? []).slice(-10).reverse());
  }
  diensten.sort((a, b) => a.dienst.start.localeCompare(b.dienst.start));
  const minuten = shiftIds.length
    ? await prisma.timesheet.aggregate({ where: { status: { in: ["APPROVED", "PAID"] }, assignment: { shiftId: { in: shiftIds } } }, _sum: { billableMinutes: true } })
    : null;
  return {
    aan,
    systemen,
    koppelingen: koppelingen.map(publiekeKoppeling),
    vestigingen: vestigingen.map((b) => ({ id: b.id, naam: b.name })),
    minUurtariefCents: MIN_SHIFT_RATE_CENTS,
    diensten,
    log,
    urenViaKoppeling: Math.round(((minuten?._sum.billableMinutes ?? 0) / 60) * 10) / 10,
  };
}

function adapterOfFout(provider: RoosterProvider) {
  const a = adapterVoor(provider);
  if (!a) throw AppError.validation("Deze koppeling is nog niet beschikbaar.");
  return a;
}

const foutNaarApp = (e: unknown): never => {
  if (e instanceof RoosterFout) throw AppError.validation(e.message);
  throw e;
};

/** Koppelen (§3.1): de sleutel controleren, vestigingen en functies ophalen, verzegeld bewaren. */
export async function koppel(tenantId: string, userId: string, provider: RoosterProvider, token: string): Promise<Koppeling> {
  const adapter = adapterOfFout(provider);
  try {
    const v = await adapter.verbind({ token });
    const [externeVestigingen, externeFuncties] = await Promise.all([metHerhaling(() => adapter.haalVestigingen(v)), metHerhaling(() => adapter.haalFuncties(v))]);
    const oud = await leesKoppeling(tenantId, provider);
    const k: Koppeling = {
      tenantId,
      provider,
      credentialsSealed: sealCredentials(v.credentials),
      account: v.account,
      modus: oud?.modus ?? "handmatig",
      minUrenVoorAanvang: oud?.minUrenVoorAanvang ?? 4,
      actief: true,
      verbondenDoorUserId: userId,
      verbondenOp: new Date().toISOString(),
      laatstGesynchroniseerd: oud?.laatstGesynchroniseerd ?? null,
      laatsteFout: null,
      vestigingen: oud?.vestigingen ?? {},
      functies: oud?.functies ?? {},
      externeVestigingen,
      externeFuncties,
    };
    await bewaarKoppeling(k);
    await recordAudit({
      category: "SECURITY",
      action: "integration.rooster_gekoppeld",
      actorUserId: userId,
      actorLabel: "user",
      summary: `Roostersoftware gekoppeld: ${adapter.naam} (${externeVestigingen.length} vestigingen, ${externeFuncties.length} functies)`,
      targetType: "tenant",
      targetId: tenantId,
      metadata: { provider },
    });
    return k;
  } catch (e) {
    return foutNaarApp(e);
  }
}

/** Ontkoppelen (§8): het token gaat meteen weg, de synchronisatie stopt. */
export async function ontkoppel(tenantId: string, userId: string, provider: RoosterProvider): Promise<void> {
  await verwijderKoppeling(tenantId, provider);
  await recordAudit({
    category: "SECURITY",
    action: "integration.rooster_ontkoppeld",
    actorUserId: userId,
    actorLabel: "user",
    summary: `Roostersoftware ontkoppeld: ${ROOSTER_NAMEN[provider]} (sleutel verwijderd, synchronisatie gestopt)`,
    targetType: "tenant",
    targetId: tenantId,
    metadata: { provider },
  });
}

async function moetKoppeling(tenantId: string, provider: RoosterProvider): Promise<Koppeling> {
  const k = await leesKoppeling(tenantId, provider);
  if (!k) throw AppError.validation("Deze koppeling bestaat (nog) niet.");
  return k;
}

export async function zetInstellingen(tenantId: string, provider: RoosterProvider, i: { modus: KoppelModus; minUrenVoorAanvang: number; actief: boolean }): Promise<Koppeling> {
  const k = await moetKoppeling(tenantId, provider);
  const nieuw = { ...k, modus: i.modus, minUrenVoorAanvang: Math.min(168, Math.max(0, Math.round(i.minUrenVoorAanvang))), actief: i.actief };
  await bewaarKoppeling(nieuw);
  return nieuw;
}

/** De koppeltabel (§6.2): externe vestigingen → ZekerFlex-vestigingen, externe functies → titel en tarief (minstens het minimum). */
export async function zetKoppeltabel(
  tenantId: string,
  provider: RoosterProvider,
  t: { vestigingen: Record<string, string | null>; functies: Record<string, FunctieKoppeling | null> },
): Promise<Koppeling> {
  const k = await moetKoppeling(tenantId, provider);
  const eigen = new Set((await prisma.branch.findMany({ where: { tenantId }, select: { id: true } })).map((b) => b.id));
  const vestigingen: Record<string, string> = {};
  for (const [extern, branchId] of Object.entries(t.vestigingen)) {
    if (!branchId) continue;
    if (!eigen.has(branchId)) throw AppError.validation("Kies een vestiging van je eigen bedrijf.");
    vestigingen[extern] = branchId;
  }
  const functies: Record<string, FunctieKoppeling> = {};
  for (const [extern, f] of Object.entries(t.functies)) {
    if (!f) continue;
    const titel = f.titel.trim();
    if (titel.length < 3 || titel.length > 120) throw AppError.validation("Geef elke functie een titel van 3 tot 120 tekens.");
    if (!Number.isInteger(f.uurtariefCents) || f.uurtariefCents < MIN_SHIFT_RATE_CENTS || f.uurtariefCents > 20000) {
      throw AppError.validation(`Het uurtarief moet minstens € ${(MIN_SHIFT_RATE_CENTS / 100).toFixed(2).replace(".", ",")} zijn.`);
    }
    functies[extern] = { titel, uurtariefCents: f.uurtariefCents };
  }
  const nieuw = { ...k, vestigingen, functies };
  await bewaarKoppeling(nieuw);
  return nieuw;
}

/** De lijsten van het roostersysteem opnieuw ophalen (een nieuwe afdeling of functie in Shiftbase). */
export async function ververs(tenantId: string, provider: RoosterProvider): Promise<Koppeling> {
  const k = await moetKoppeling(tenantId, provider);
  const adapter = adapterOfFout(provider);
  try {
    const v = verbindingVan(k);
    const [externeVestigingen, externeFuncties] = await Promise.all([metHerhaling(() => adapter.haalVestigingen(v)), metHerhaling(() => adapter.haalFuncties(v))]);
    const nieuw = { ...k, externeVestigingen, externeFuncties };
    await bewaarKoppeling(nieuw);
    return nieuw;
  } catch (e) {
    return foutNaarApp(e);
  }
}

export async function nuSynchroniseren(tenantId: string, provider: RoosterProvider): Promise<SyncUitslag> {
  return synchroniseerKoppeling(await moetKoppeling(tenantId, provider));
}

/** "Vul met ZekerFlex" (§3.2): één of meer open diensten worden klussen. */
export async function zetDoor(tenantId: string, userId: string, provider: RoosterProvider, externIds: string[]): Promise<{ externId: string; ok: boolean; shiftId?: string; melding?: string }[]> {
  const k = await moetKoppeling(tenantId, provider);
  const uit: { externId: string; ok: boolean; shiftId?: string; melding?: string }[] = [];
  for (const externId of externIds.slice(0, 50)) {
    const r = await zetDienstDoor(k, externId, "handmatig", userId);
    uit.push(r.ok ? { externId, ok: true, shiftId: r.shiftId } : { externId, ok: false, melding: r.melding });
  }
  return uit;
}
