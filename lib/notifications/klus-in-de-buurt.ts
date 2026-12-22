import { KycStatus, ShiftStatus, ShiftVisibility } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { featureEnabled } from "@/lib/flags";
import { haversineMeters } from "@/lib/geo/geofencing";
import { isMatchEligibleWorker } from "@/lib/matching/geschikt";
import { loadWorkerPrefs, prefsAllowShift } from "@/lib/matching/worker-prefs";
import { payoutEligibility } from "@/lib/fiscal/eligibility";
import { blockedUserIdsForTenants } from "@/lib/employer/relations";
import { zonderTestwerker } from "@/lib/testwerker/adres";
import { klusKenmerk, testklusMeldfilter } from "@/lib/shifts/testklus-db";
import { mailKlusVoorstel } from "@/lib/notifications/klus-mail";
import { BUURT_STRAAL_KM, kiesBuurtOntvangers, type BuurtKandidaat } from "@/lib/notifications/klus-in-de-buurt-kern";

// ---------------------------------------------------------------------------
// Klus in de buurt per mail (22 dec 2026). Na het plaatsen van een openbare klus krijgen werkers in de buurt die zelf
// mogen reageren maar geen matching-voorstel krijgen (zzp'er of flexwerker met proefklussen over, of met KVK óf btw
// maar niet allebei) één mail met de klus. Uitleg en de keuze: lib/notifications/klus-in-de-buurt-kern.ts.
//
// Dit is GEEN matching: er wordt niemand ingepland en er wordt geen plek vastgehouden. De werker reageert zelf, en
// daar geldt de gewone regel (lib/matching/apply.ts). De matching blijft KVK én btw eisen (besluit 21 nov 2026).
//
// Dezelfde mail en dezelfde remmen als het klusvoorstel per mail (lib/notifications/klus-mail.ts): alleen een
// bevestigd adres, nooit een testklus, afmelden via "Nieuwe klussen die bij je passen", en hoogstens één mail per
// werker per zes uur. Eén bericht per (klus, werker). Vlag: klus-in-de-buurt-mail.
// ---------------------------------------------------------------------------

const OPEN: ShiftStatus[] = [ShiftStatus.OPEN, ShiftStatus.MATCHING, ShiftStatus.PARTIALLY_FILLED];

async function claim(shiftId: string, userId: string): Promise<boolean> {
  // onder push-sent: zodat de markering meegaat bij het wissen van het account (ERASABLE_KV_ACHTERAAN, lib/privacy/user-kv.ts)
  const key = `push-sent:buurt-mail:${shiftId}:${userId}`;
  if (await kvGet(key)) return false;
  await kvSet(key, { at: new Date().toISOString() });
  return true;
}

/** Stuurt de mails voor één net geplaatste klus. Geeft het aantal verstuurde mails terug; gooit nooit. */
export async function mailKlusInDeBuurt(shiftId: string): Promise<number> {
  try {
    if (!(await featureEnabled("klus-in-de-buurt-mail"))) return 0;
    const shift = await prisma.shift.findUnique({
      where: { id: shiftId },
      select: {
        id: true,
        title: true,
        createdAt: true,
        startsAt: true,
        hourlyRateCents: true,
        status: true,
        visibility: true,
        viaUitzendbureau: true,
        branch: { select: { latitude: true, longitude: true, tenantId: true, tenant: { select: { name: true } } } },
      },
    });
    // een klus via het uitzendbureau is voor uitzendkrachten: daar helpt deze mail niemand
    if (!shift || shift.visibility !== ShiftVisibility.PUBLIC || shift.viaUitzendbureau) return 0;
    if (!OPEN.includes(shift.status) || shift.startsAt.getTime() <= Date.now()) return 0;
    const { latitude: blat, longitude: blng } = shift.branch;
    if (!Number.isFinite(blat) || !Number.isFinite(blng)) return 0;

    // ruwe voorselectie rond de vestiging (±0,3° ≈ 33 km), daarna de echte afstand
    const profielen = await prisma.freelancerProfile.findMany({
      where: {
        user: { disabledAt: null, kycStatus: KycStatus.VERIFIED, emailVerifiedAt: { not: null }, ...zonderTestwerker() },
        homeLatitude: { gte: blat - 0.3, lte: blat + 0.3 },
        homeLongitude: { gte: blng - 0.45, lte: blng + 0.45 },
      },
      select: { id: true, userId: true, vatValid: true, kvkValid: true, country: true, homeLatitude: true, homeLongitude: true },
      take: 500,
    });
    if (profielen.length === 0) return 0;

    const geblokkeerd = await blockedUserIdsForTenants([shift.branch.tenantId]).catch(() => new Set<string>());
    const kandidaten: BuurtKandidaat[] = profielen.map((p) => ({
      userId: p.userId,
      freelancerId: p.id,
      km: haversineMeters({ latitude: blat, longitude: blng }, { latitude: p.homeLatitude, longitude: p.homeLongitude }) / 1000,
    }));
    const dichtbij = kiesBuurtOntvangers(kandidaten, geblokkeerd, BUURT_STRAAL_KM);
    if (dichtbij.length === 0) return 0;

    const perUser = new Map(profielen.map((p) => [p.userId, p]));
    const [prefs, testklus] = await Promise.all([loadWorkerPrefs(dichtbij.map((k) => k.userId)), testklusMeldfilter()]);
    let verstuurd = 0;
    for (const k of dichtbij) {
      const profiel = perUser.get(k.userId);
      if (!profiel) continue;
      if (!(await testklus.mag(klusKenmerk(shift), k.userId))) continue;
      // eigen instellingen van de werker: minimumtarief, dagdelen, gekozen branches
      if (!prefsAllowShift(prefs.get(k.userId), shift)) continue;
      // wie een matching-voorstel krijgt (met zijn eigen mail als de push niemand bereikt), slaan we hier over
      if (await isMatchEligibleWorker(profiel, false)) continue;
      // alleen wie nu zelf mag reageren: een uitzendkracht zonder bureau valt hier af
      if (!(await payoutEligibility(k.userId)).ok) continue;
      if (!(await claim(shift.id, k.userId))) continue;
      const uitslag = await mailKlusVoorstel({ freelancerId: k.freelancerId, shiftId: shift.id, travelMinutes: null });
      if (uitslag === "verstuurd") verstuurd += 1;
    }
    if (verstuurd > 0) logger.info("klus in de buurt: mails verstuurd", { shiftId: shift.id, verstuurd, kandidaten: dichtbij.length });
    return verstuurd;
  } catch (err) {
    logger.warn("klus in de buurt per mail mislukt (niet fataal)", { shiftId, error: (err as Error).message });
    return 0;
  }
}
