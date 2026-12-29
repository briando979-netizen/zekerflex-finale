import type { Prisma } from "@prisma/client";
import { zichtbareKlussenVoorJongere } from "@/lib/jongeren/poort";
import { ONBOARDING_EERST, onboardingKlaarVoorReageren } from "@/lib/onboarding/werker-poort-server";
import { MACHTIGING_INGETROKKEN, machtigingIngetrokken } from "@/lib/machtiging/poort";
import { prisma } from "@/lib/prisma";
import { companyRatings } from "@/lib/reviews/ratings";
import { fastPayAvailableFor } from "@/lib/payouts/fastpay";
import { haversineMeters } from "@/lib/geo/geofencing";
import { KLUSSEN_BEKEKEN, KLUSSEN_IN_LIJST, kiesKlusIds } from "@/lib/dashboard/klus-keuze";
import { getPrefs, type UserPrefs } from "@/lib/prefs/store";
import { getFiscal } from "@/lib/fiscal/store";
import { richttariefVoorKlussen } from "@/lib/werker/eigen-tarief";
import { travelByMode, fastestMode, type ModeEstimate, type TravelModeKey } from "@/lib/geo/travel-modes";
import { detectSeries, type Series } from "@/lib/shifts/series";
import { listReplacementRequests } from "@/lib/replacements/store";
import { offersForUser, type OfferStatus } from "@/lib/offers/store";
import { reactieVervalt } from "@/lib/offers/verval";
import { reserveReactieIds } from "@/lib/reservebank/store";
import { tenantsBlockingUser, tenantsFavoritingUser } from "@/lib/employer/relations";
import { payoutEligibility } from "@/lib/fiscal/eligibility";
import { amsterdamDayKey, amsterdamParts } from "@/lib/time/amsterdam";
import { landVanVestiging } from "@/lib/geo/vestiging-land";
import { followedTenantIds } from "@/lib/worker/follows";
import { getZoeklocatie } from "@/lib/worker/zoeklocatie";
import { overlapsAny } from "@/lib/shifts/worker-overlap";
import { matchingAlert } from "@/lib/matching/job-alerts";
import { spoedKlussenBovenaan } from "@/lib/spoed/oproep";
import { getKlusBeelden, type KlusBeeld } from "@/lib/profile/store";
import { isTestklus } from "@/lib/shifts/testklus";
import { isEigenTestKlus } from "@/lib/admin/eigen-test-kern";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { verborgenBedrijvenVoor } from "@/lib/admin/eigen-test-zicht";
import { leesUitzendPartners } from "@/lib/uitzend/partners";
import { isUitzendPartner } from "@/lib/uitzend/partners-kern";
import { ZEKERFLEX_UITZENDER } from "@/lib/uitzend/model";
import { isBelgischeKlus, type BelgischContract } from "@/lib/belgie/klus-kern";
import { leesBelgieKlusVoor } from "@/lib/belgie/klus";

// ---------------------------------------------------------------------------
// Freelancer marketplace. Read-only queries + a lightweight match score.
// Preferences (min rate, max travel, availability) come from storage/prefs.
// Hours and weekdays are Dutch wall-clock (amsterdamParts): the server runs
// in UTC.
// ---------------------------------------------------------------------------

const KMH = 22; // rough door-to-door average incl. stops / transfers

export interface MatchInfo {
  score: number; // 0..1
  travelMinutes: number;
  distanceKm: number;
  reasons: string[];
  belowDesiredRate: boolean;
  /** het richttarief van de werker waaronder de klus zit (alleen als belowDesiredRate), voor het label op de kaart */
  desiredRateCents: number | null;
}

export interface ShiftTravel {
  distanceKm: number;
  fastest: ModeEstimate;
  byMode: Record<TravelModeKey, ModeEstimate>;
}

export interface MarketplaceShift {
  id: string;
  title: string;
  description: string | null;
  branch: string;
  /** naam van het bedrijf (tenant): staat boven de titel op de kaart en de klus, niet de vestiging
   *  (die heet bij een losse adres "Eenmalige locatie — …"; 10 nov, eigenaar) */
  company: string;
  city: string;
  /** het land van een werklocatie buiten Nederland (ISO, "BE"; lib/geo/vestiging-land.ts); ontbreekt in Nederland */
  land?: string | undefined;
  branchLat: number;
  branchLng: number;
  startsAt: Date;
  endsAt: Date;
  breakMinutes: number;
  hourlyRateCents: number;
  positions: number;
  taken: number;
  skill: string | null;
  grossCents: number;
  hours: number;
  daypart: "morning" | "afternoon" | "evening";
  weekday: number;
  match: MatchInfo | null;
  travel: ShiftTravel | null;
  workedHereBefore: number;
  /** the freelancer follows this employer (❤️, lib/worker/follows) */
  followed: boolean;
  /** het bedrijf heeft deze werker als favoriet (lib/employer/relations): "Je bent hier favoriet · hoge kans" */
  favorietBijBedrijf?: boolean;
  /** overlaps a shift the freelancer already works: taking it is refused (lib/shifts/worker-overlap) */
  busy?: boolean;
  /** label of the freelancer's own job alert this shift matches (lib/matching/job-alerts) */
  alert?: string | null;
  /** het bedrijf zoekt met spoed (open spoedoproep met toeslag, lib/spoed/regels.ts): staat bovenaan */
  spoed?: boolean;
  /** part of a multi-day run posted by the employer */
  series: Series | null;
  /** this seat opened up because someone needs a replacement */
  isReplacement: boolean;
  replacementNote: string | null;
  /** the signed-in freelancer's own counter-offer on this shift, if any */
  /**
   * reserve: de reactie staat op de reservebank van het bedrijf (lib/reservebank): nog niet ingepland, wel achter de
   * hand. Alleen gezet bij een open reactie vóór de start.
   */
  myOffer: { proposedRateCents: number; status: OfferStatus; reserve?: true } | null;
  /** the client offers 1-minute / 3-day payout (credit-checked) */
  fastPay: boolean;
  /** only uitzendkrachten (payroll-track) can react to this shift */
  viaUitzendbureau: boolean;
  /**
   * klus van een uitzendpartner (lib/uitzend/partners-kern.ts): het bureau (company) is de werkgever, iedereen kan een
   * uitzendcontract aanvragen. Alleen gezet als het zo is.
   */
  uitzendPartner?: true;
  /** klus van ons eigen testbedrijf (lib/shifts/testklus.ts): voor de logica (sorteren, "Speciaal voor jou", "nieuw"); de kaart zegt er niets over */
  testklus: boolean;
  /** what other freelancers rated this company (null = no reviews yet) */
  companyRating?: { average: number; count: number } | null;
  /**
   * "Extra informatie" from the employer (where to report, parking, what to bring). Alleen getShiftDetail vult hem, en alleen voor
   * een werker die voor deze klus is uitgekozen: de lijst (getMarketplace) draagt hem niet, anders staat de tekst in de pagina van
   * elke werker.
   */
  extraInfo?: string | null;
  /** the company's own logo/photo (null = none uploaded) */
  companyLogoUrl?: string | null;
  /** the company chose its logo instead of the branch photo at the top of the card */
  useLogo?: boolean;
}

export interface MarketplaceData {
  canApply: boolean;
  blockReason: string | null;
  /** hetzelfde voor een klus van een uitzendpartner, zonder de eisen van ZekerFlex als werkgever (lib/uitzend/partners-kern.ts) */
  partner?: { canApply: boolean; blockReason: string | null };
  home: { lat: number; lng: number } | null;
  homeLabel: string | null;
  prefs: UserPrefs;
  shifts: MarketplaceShift[];
  newSinceLastVisit: number;
  /**
   * alleen gezet als reageren mag dankzij een proefklus (lib/fiscal/proefklussen-kern.ts): KVK/btw/KOR of het rekeningnummer
   * ontbreekt nog. Ontdekken toont dan de eerlijke regel dat het geld pas komt als die gegevens zijn ingevuld.
   */
  proefklussenOver?: number;
}

function daypartOf(d: Date): MarketplaceShift["daypart"] {
  const h = amsterdamParts(d).hour;
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

function computeMatch(
  home: { lat: number; lng: number } | null,
  reliability: number,
  freelancerSkills: Set<string>,
  shift: { branchLat: number; branchLng: number; skill: string | null; hourlyRateCents: number },
  desiredRateCents: number | null,
): MatchInfo | null {
  if (!home) return null;
  const distanceMeters = haversineMeters(
    { latitude: home.lat, longitude: home.lng },
    { latitude: shift.branchLat, longitude: shift.branchLng },
  );
  const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10;
  const travelMinutes = Math.max(1, Math.round((distanceKm / KMH) * 60));

  const travelScore = Math.max(0, 1 - travelMinutes / 75);
  const relScore = Math.min(1, Math.max(0, reliability));
  const skillScore = !shift.skill ? 0.6 : freelancerSkills.has(shift.skill) ? 1 : 0.3;

  const score = Math.round((0.4 * relScore + 0.35 * travelScore + 0.25 * skillScore) * 100) / 100;

  const reasons: string[] = [];
  reasons.push(`${travelMinutes} min reistijd`);
  if (shift.skill) reasons.push(freelancerSkills.has(shift.skill) ? "vakmatch hoog" : "buiten je vak");
  reasons.push(`betrouwbaarheid ${relScore.toFixed(2)}`);

  return {
    score,
    travelMinutes,
    distanceKm,
    reasons,
    belowDesiredRate: desiredRateCents != null && shift.hourlyRateCents < desiredRateCents,
    desiredRateCents: desiredRateCents != null && shift.hourlyRateCents < desiredRateCents ? desiredRateCents : null,
  };
}

export function computeTravel(
  home: { lat: number; lng: number } | null,
  dest: { lat: number; lng: number },
): ShiftTravel | null {
  if (!home) return null;
  const meters = haversineMeters(
    { latitude: home.lat, longitude: home.lng },
    { latitude: dest.lat, longitude: dest.lng },
  );
  const byMode = travelByMode(meters);
  return {
    distanceKm: Math.round((meters / 1000) * 10) / 10,
    fastest: fastestMode(byMode),
    byMode,
  };
}

async function resolveFreelancer(userId: string) {
  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      kvkValid: true,
      isBlacklisted: true,
      matchingBlockedUntil: true,
      homeLatitude: true,
      homeLongitude: true,
      homePostalCode: true,
      reliabilityScore: true,
      skills: { select: { skill: { select: { name: true } } } },
      companyRegistration: { select: { street: true, houseNumber: true, city: true } },
      user: { select: { kycStatus: true } },
    },
  });
  return profile;
}

export async function getMarketplace(userId: string): Promise<MarketplaceData> {
  const [profile, prefs, eligibility, onboardingKlaar, machtigingUit, fiscal] = await Promise.all([
    resolveFreelancer(userId),
    getPrefs(userId),
    payoutEligibility(userId),
    onboardingKlaarVoorReageren(userId),
    // de machtiging om te factureren ingetrokken: geen nieuwe klus aannemen (lib/machtiging/poort.ts)
    machtigingIngetrokken(userId),
    // werkvorm: een uitzendkracht heeft geen richttarief (lib/werker/eigen-tarief.ts)
    getFiscal(userId).catch(() => null),
  ]);
  const richttarief = richttariefVoorKlussen(fiscal, prefs.desiredHourlyRateCents);

  const matchingBlocked = Boolean(
    profile?.matchingBlockedUntil && profile.matchingBlockedUntil.getTime() > Date.now(),
  );

  const canApply =
    onboardingKlaar &&
    !!profile &&
    profile.user.kycStatus === "VERIFIED" &&
    eligibility.ok &&
    !profile.isBlacklisted &&
    !matchingBlocked &&
    !machtigingUit;

  const blockReason = !onboardingKlaar
    ? ONBOARDING_EERST
    : !profile
    ? "Rond eerst je verificatie af om diensten aan te nemen."
    : profile.user.kycStatus !== "VERIFIED"
      ? "Je kunt pas aannemen als je identiteit is geverifieerd."
      : !eligibility.ok
        ? eligibility.reason
        : profile.isBlacklisted
          ? "Je account kan momenteel geen diensten aannemen."
          : matchingBlocked
            ? "Matching is tijdelijk beperkt vanwege Wet DBA-signalen."
            : machtigingUit
              ? MACHTIGING_INGETROKKEN
              : null;
  // Bij een klus van een uitzendpartner (lib/uitzend/partners-kern.ts) gelden de eisen van ZekerFlex als werkgever of
  // uitbetaler niet (KVK/btw/IBAN, BSN, ZekerFlex-uitzendovereenkomst): de rest wel.
  const partnerCanApply =
    onboardingKlaar && !!profile && profile.user.kycStatus === "VERIFIED" && !profile.isBlacklisted && !matchingBlocked && !machtigingUit;
  const partnerBlockReason = partnerCanApply
    ? null
    : !onboardingKlaar
      ? ONBOARDING_EERST
      : !profile
        ? "Rond eerst je verificatie af om diensten aan te nemen."
        : profile.user.kycStatus !== "VERIFIED"
          ? "Je kunt pas aannemen als je identiteit is geverifieerd."
          : profile.isBlacklisted
            ? "Je account kan momenteel geen diensten aannemen."
            : matchingBlocked
              ? "Matching is tijdelijk beperkt vanwege Wet DBA-signalen."
              : MACHTIGING_INGETROKKEN;

  const thuis =
    profile && Number.isFinite(profile.homeLatitude) && !(profile.homeLatitude === 0 && profile.homeLongitude === 0)
      ? { lat: profile.homeLatitude, lng: profile.homeLongitude }
      : null;
  // nog geen thuisbasis (de postcode komt bij Je gegevens): de plaats van het startscherm "Waar wil je klussen doen?"
  // (lib/worker/zoeklocatie.ts), zodat een nieuwe werker meteen klussen bij hem in de buurt ziet (20 nov)
  const zoek = thuis ? null : await getZoeklocatie(userId).catch(() => null);
  const home = thuis ?? (zoek ? { lat: zoek.lat, lng: zoek.lng } : null);
  const reg = profile?.companyRegistration;
  const homeLabel = !profile
    ? null
    : reg?.street
      ? `${reg.street}${reg.houseNumber ? ` ${reg.houseNumber}` : ""}, ${reg.city ?? ""}`.replace(/,\s*$/, "")
      : profile.homePostalCode || zoek?.label || null;
  const skills = new Set((profile?.skills ?? []).map((s) => s.skill.name));

  const taken = profile
    ? await prisma.shiftAssignment.findMany({
        where: { freelancerId: profile.id, cancelledAt: null },
        select: { shiftId: true, shift: { select: { startsAt: true, endsAt: true } } },
      })
    : [];
  const takenShiftIds = taken.map((a) => a.shiftId);
  // Upcoming own work, to mark klussen that clash with it ("Je werkt dan al").
  const nowMs = Date.now();
  const busyWindows = taken.map((a) => a.shift).filter((w) => w.endsAt.getTime() > nowMs);

  // Branches where this freelancer has worked before (for "je werkte hier al Nx").
  const priorByBranch = new Map<string, number>();
  if (profile) {
    const prior = await prisma.shiftAssignment.findMany({
      where: { freelancerId: profile.id },
      select: { shift: { select: { branchId: true } } },
    });
    for (const p of prior) {
      priorByBranch.set(p.shift.branchId, (priorByBranch.get(p.shift.branchId) ?? 0) + 1);
    }
  }

  // Employers this freelancer follows (❤️) — for the card and the favourites filter.
  const followed = new Set(await followedTenantIds(userId).catch(() => [] as string[]));

  const [openReplacements, myOffers] = await Promise.all([
    listReplacementRequests(300),
    offersForUser(userId),
  ]);
  const replacementByShift = new Map<string, string>();
  for (const r of openReplacements) {
    if (r.status === "open") replacementByShift.set(r.shiftId, r.note || `Invalklus voor ${r.freelancerName}`);
  }
  const offerByShift = new Map<string, { proposedRateCents: number; status: OfferStatus }>();
  for (const o of myOffers) {
    if (o.status !== "withdrawn") offerByShift.set(o.shiftId, { proposedRateCents: o.proposedRateCents, status: o.status });
  }

  // Once you've reacted to a klus it disappears from the marketplace — it only
  // lives under "Mijn klussen → In afwachting" from then on.
  const hiddenShiftIds = [
    ...new Set([...takenShiftIds, ...myOffers.filter((o) => o.status !== "withdrawn").map((o) => o.shiftId)]),
  ];

  const SHIFT_CARD_SELECT = {
    id: true,
    title: true,
    description: true,
    startsAt: true,
    endsAt: true,
    breakMinutes: true,
    hourlyRateCents: true,
    positions: true,
    createdAt: true,
    branchId: true,
    viaUitzendbureau: true,
    requiredSkill: { select: { name: true } },
    branch: { select: { name: true, city: true, postalCode: true, latitude: true, longitude: true, tenantId: true, tenant: { select: { name: true } } } },
    _count: { select: { assignments: { where: { cancelledAt: null } } } },
  } as const;

  // Shifts a colleague needs covered: they may already be FILLED (the original
  // still holds the seat), so pull them in explicitly rather than by status.
  const replacementShiftIds = [...replacementByShift.keys()].filter((id) => !hiddenShiftIds.includes(id));

  // Klussen van een eigen-testbedrijf zijn alleen voor eigen-test-accounts en interne accounts (lib/admin/eigen-test-regel.ts):
  // ook een vergeten privé-pool of een klus die per ongeluk openbaar staat, blijft zo uit de lijst van echte werkers.
  const eigenTest = await leesEigenTest();
  const verborgen = await verborgenBedrijvenVoor(userId, eigenTest);
  const zonderVerborgen = verborgen.length ? { branch: { tenantId: { notIn: verborgen } } } : {};

  const openWaar = {
    status: { in: ["OPEN", "MATCHING", "PARTIALLY_FILLED"] },
    startsAt: { gte: new Date() },
    id: { notIn: hiddenShiftIds },
    ...zonderVerborgen,
    // A privately pool-invited shift stays hidden from the open
    // marketplace for everyone except an invited pool's own members.
    OR: [
      { visibility: "PUBLIC" },
      { poolInvites: { some: { pool: { members: { some: { freelancerUserId: userId } } } } } },
    ],
  } satisfies Prisma.ShiftWhereInput;

  const [eersteRows, replacementRows] = await Promise.all([
    prisma.shift.findMany({
      where: openWaar,
      select: SHIFT_CARD_SELECT,
      orderBy: { startsAt: "asc" },
      take: KLUSSEN_IN_LIJST,
    }),
    replacementShiftIds.length
      ? prisma.shift.findMany({
          where: { id: { in: replacementShiftIds }, startsAt: { gte: new Date() }, ...zonderVerborgen },
          select: SHIFT_CARD_SELECT,
        })
      : Promise.resolve([]),
  ]);

  // De lijst zit vol: er staan dus meer open klussen dan er passen. Met een thuisbasis kiezen we dan de dichtstbijzijnde
  // in plaats van de eerste van heel Nederland (lib/dashboard/klus-keuze.ts); een fout hierin laat de lijst zoals hij was.
  let openRows = eersteRows;
  if (home && eersteRows.length >= KLUSSEN_IN_LIJST) {
    const dichtbij = await prisma.shift
      .findMany({
        where: openWaar,
        select: { id: true, startsAt: true, branch: { select: { latitude: true, longitude: true } } },
        orderBy: { startsAt: "asc" },
        take: KLUSSEN_BEKEKEN,
      })
      .then((punten) => kiesKlusIds(punten.map((p) => ({ id: p.id, startsAt: p.startsAt, lat: p.branch.latitude, lng: p.branch.longitude })), home))
      .then((ids) => prisma.shift.findMany({ where: { id: { in: ids } }, select: SHIFT_CARD_SELECT, orderBy: { startsAt: "asc" } }))
      .catch(() => null);
    if (dichtbij && dichtbij.length) openRows = dichtbij;
  }

  const merged = [...openRows];
  const seenIds = new Set(openRows.map((s) => s.id));
  for (const r of replacementRows) {
    if (!seenIds.has(r.id)) merged.push(r);
  }

  // Hide klussen from opdrachtgevers who have blocked this freelancer.
  const blockingTenants = await tenantsBlockingUser(
    [...new Set(merged.map((s) => s.branch.tenantId))],
    userId,
  );
  const rows = (blockingTenants.size ? merged.filter((s) => !blockingTenants.has(s.branch.tenantId)) : merged);
  rows.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  const lastSeen = prefs.marketplaceSeenAt ? new Date(prefs.marketplaceSeenAt).getTime() : 0;
  let newSinceLastVisit = 0;

  const visible = rows.filter((s) => s._count.assignments < s.positions || replacementByShift.has(s.id));
  const series = detectSeries(
    visible.map((s) => ({
      id: s.id,
      title: s.title,
      branchId: s.branchId,
      startsAt: s.startsAt,
      positions: s.positions,
      taken: s._count.assignments,
    })),
  );

  const fastPayByTenant = await fastPayAvailableFor(visible.map((s) => s.branch.tenantId));
  const ratingByTenant = await companyRatings(visible.map((s) => s.branch.tenantId));
  // bedrijven die deze werker als favoriet hebben: "Je bent hier favoriet · hoge kans" op de kaart (lib/employer/relations)
  const favorietBij = await tenantsFavoritingUser([...new Set(visible.map((s) => s.branch.tenantId))], userId).catch(() => new Set<string>());
  // a missing logo never costs the list: the card falls back to the branch photo
  const beeldByTenant = await getKlusBeelden(visible.map((s) => s.branch.tenantId)).catch(() => new Map<string, KlusBeeld>());
  // klussen van een eigen-testbedrijf (van na de markering) gelden als testklus (lib/admin/eigen-test-kern.ts)
  const uitzendPartners = await leesUitzendPartners();
  // ZekerFlex is geen uitzender (lib/uitzend/model.ts): een oude uitzendklus van een bedrijf dat geen uitzendpartner is, heeft
  // geen bureau om een contract bij aan te vragen. Die laten we niet meer zien (reageren zou alleen een foutmelding geven).
  const zichtbaar = ZEKERFLEX_UITZENDER ? visible : visible.filter((s) => !s.viaUitzendbureau || isUitzendPartner(uitzendPartners, s.branch.tenantId));
  // klussen met een open spoedoproep (met toeslag) staan bovenaan, met het label Spoed (lib/spoed/regels.ts)
  const spoed = await spoedKlussenBovenaan(zichtbaar.map((s) => s.id));
  const shifts: MarketplaceShift[] = zichtbaar.map((s) => {
      const hours = (s.endsAt.getTime() - s.startsAt.getTime()) / 3_600_000 - s.breakMinutes / 60;
      const testklus = isTestklus({ title: s.title, bedrijf: s.branch.tenant.name, eigenTest: isEigenTestKlus(eigenTest, { tenantId: s.branch.tenantId, createdAt: s.createdAt }) });
      // "3 nieuw" telt alleen echt werk, geen testklussen
      if (s.createdAt.getTime() > lastSeen && !testklus) newSinceLastVisit += 1;
      return {
        id: s.id,
        title: s.title,
        description: s.description,
        branch: s.branch.name,
        company: s.branch.tenant.name,
        city: s.branch.city,
        ...(landVanVestiging(s.branch.postalCode) !== "NL" ? { land: landVanVestiging(s.branch.postalCode) } : {}),
        branchLat: s.branch.latitude,
        branchLng: s.branch.longitude,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        breakMinutes: s.breakMinutes,
        hourlyRateCents: s.hourlyRateCents,
        positions: s.positions,
        taken: s._count.assignments,
        skill: s.requiredSkill?.name ?? null,
        grossCents: Math.round(Math.max(0, hours) * s.hourlyRateCents),
        hours: Math.round(Math.max(0, hours) * 10) / 10,
        daypart: daypartOf(s.startsAt),
        weekday: amsterdamParts(s.startsAt).weekday,
        workedHereBefore: priorByBranch.get(s.branchId) ?? 0,
        followed: followed.has(s.branch.tenantId),
        ...(favorietBij.has(s.branch.tenantId) ? { favorietBijBedrijf: true } : {}),
        busy: overlapsAny(busyWindows, s),
        ...(spoed.has(s.id) ? { spoed: true } : {}),
        alert: matchingAlert(prefs.jobAlerts, {
          title: s.title,
          skill: s.requiredSkill?.name ?? null,
          city: s.branch.city,
          startsAt: s.startsAt,
          hourlyRateCents: s.hourlyRateCents,
        }),
        travel: computeTravel(home, { lat: s.branch.latitude, lng: s.branch.longitude }),
        series: series.get(s.id) ?? null,
        isReplacement: replacementByShift.has(s.id),
        replacementNote: replacementByShift.get(s.id) ?? null,
        myOffer: offerByShift.get(s.id) ?? null,
        fastPay: fastPayByTenant.get(s.branch.tenantId) ?? false,
        viaUitzendbureau: s.viaUitzendbureau,
        ...(isUitzendPartner(uitzendPartners, s.branch.tenantId) ? { uitzendPartner: true as const } : {}),
        testklus,
        companyRating: ratingByTenant.get(s.branch.tenantId) ?? null,
        companyLogoUrl: beeldByTenant.get(s.branch.tenantId)?.logoUrl ?? null,
        useLogo: beeldByTenant.get(s.branch.tenantId)?.useLogo ?? false,
        match: computeMatch(
          home,
          profile?.reliabilityScore ?? 0.7,
          skills,
          { branchLat: s.branch.latitude, branchLng: s.branch.longitude, skill: s.requiredSkill?.name ?? null, hourlyRateCents: s.hourlyRateCents },
          richttarief,
        ),
      };
    });

  // Onder de 18 (lib/jongeren/poort.ts): alleen de klussen die bij de leeftijd passen; een klus die hij toch niet mag
  // aannemen staat er niet tussen. Voor ieder ander (en bij een storing) verandert er niets.
  const voorJongere = await zichtbareKlussenVoorJongere(userId, shifts.map((s) => s.id)).catch(() => null);
  const passend = voorJongere ? shifts.filter((s) => voorJongere.has(s.id)) : shifts;

  return {
    canApply,
    blockReason,
    partner: { canApply: partnerCanApply, blockReason: partnerBlockReason },
    home,
    homeLabel,
    prefs,
    shifts: passend,
    newSinceLastVisit,
    ...(canApply && eligibility.proef ? { proefklussenOver: eligibility.proef.over } : {}),
  };
}

export interface AgreementSummary {
  id: string;
  reference: string;
  type: string;
  status: string;
  templateKey: string;
  freelancerSigned: boolean;
  clientSigned: boolean;
  hourlyRateCents: number | null;
}

export interface ShiftDetail extends MarketplaceShift {
  dresscode: string | null;
  address: string;
  postalCode: string;
  geofenceRadiusMeters: number;
  canApply: boolean;
  blockReason: string | null;
  alreadyApplied: boolean;
  /** existing model agreement with this client, or a preview of what will be created */
  agreement: AgreementSummary | null;
  agreementType: string;
  /** the client organisation behind this branch (for reviews / contact) */
  clientTenantId: string;
  clientName: string;
  /** full multi-day series (all days, incl. ones you already took) */
  seriesDays: {
    shiftId: string;
    date: string;
    weekday: string;
    seatsFree: number;
    mine: boolean;
    /** het begin van die dag (ISO): datum en tijd in het blok "Ook op deze dagen" */
    startsAt?: string;
    /** de werker heeft op die dag al gereageerd (een open of geaccepteerde reactie) */
    gereageerd?: boolean;
  }[];
  /** de vaardigheden die het bedrijf bij deze klus vraagt (Shift.vaardigheden); leeg = niets opgegeven */
  vaardigheden: string[];
  /** annuleringstermijn in uren vóór aanvang (lib/shifts/annuleertermijn.ts) */
  annuleerUren: number;
  /**
   * klus op een Belgische werklocatie (lib/belgie/klus-kern.ts): het bedrijf is de werkgever, met het soort contract dat het
   * koos (null = nog niet gekozen). Alleen gezet als het zo is.
   */
  belgie?: { soort: BelgischContract | null };
}

export async function getShiftDetail(userId: string, shiftId: string): Promise<ShiftDetail | null> {
  // alle reacties van de werker in één keer: de eigen reactie op deze klus én die op de andere dagen van de reeks
  const [market, mijnReacties] = await Promise.all([getMarketplace(userId), offersForUser(userId).catch(() => [])]);
  const ownOffer = mijnReacties.find((o) => o.shiftId === shiftId && o.status !== "withdrawn") ?? null;
  const gereageerdOp = new Set(mijnReacties.filter((o) => o.status === "pending" || o.status === "accepted").map((o) => o.shiftId));
  const inList = market.shifts.find((s) => s.id === shiftId);

  const row = await prisma.shift.findUnique({
    where: { id: shiftId },
    select: {
      id: true,
      title: true,
      description: true,
      dresscode: true,
      extraInfo: true,
      viaUitzendbureau: true,
      startsAt: true,
      endsAt: true,
      breakMinutes: true,
      hourlyRateCents: true,
      positions: true,
      annuleerUren: true,
      vaardigheden: true,
      branchId: true,
      createdAt: true,
      status: true,
      requiredSkill: { select: { name: true } },
      branch: {
        select: {
          name: true,
          city: true,
          latitude: true,
          longitude: true,
          addressLine: true,
          postalCode: true,
          geofenceRadiusMeters: true,
          tenantId: true,
          tenant: { select: { name: true } },
          matchingConfig: true,
        },
      },
      _count: { select: { assignments: { where: { cancelledAt: null } } } },
    },
  });
  if (!row) return null;

  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId },
    select: { id: true, homeLatitude: true, homeLongitude: true },
  });
  const detailHome =
    profile && Number.isFinite(profile.homeLatitude)
      ? { lat: profile.homeLatitude, lng: profile.homeLongitude }
      : null;
  const alreadyApplied = profile
    ? Boolean(
        await prisma.shiftAssignment.findUnique({
          where: { shiftId_freelancerId: { shiftId, freelancerId: profile.id } },
          select: { id: true },
        }),
      )
    : false;

  // Een klus van een eigen-testbedrijf bestaat voor wie hem niet mag zien niet (lib/admin/eigen-test-regel.ts): dezelfde
  // uitkomst als bij een klus die er niet is (de pagina geeft dan een 404, geen 403). Wie er al op werkt of op reageerde, houdt hem.
  if (!alreadyApplied && !(ownOffer && ownOffer.status !== "withdrawn")) {
    if ((await verborgenBedrijvenVoor(userId)).includes(row.branch.tenantId)) return null;
  }

  // Existing model agreement between this freelancer and this client, if any.
  const agreementRow = profile
    ? await prisma.modelAgreement.findFirst({
        where: { freelancerId: profile.id, tenantId: row.branch.tenantId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          reference: true,
          type: true,
          status: true,
          templateKey: true,
          freelancerSignedAt: true,
          clientSignedAt: true,
          hourlyRateCents: true,
        },
      })
    : null;
  const agreement: AgreementSummary | null = agreementRow
    ? {
        id: agreementRow.id,
        reference: agreementRow.reference,
        type: agreementRow.type,
        status: agreementRow.status,
        templateKey: agreementRow.templateKey,
        freelancerSigned: Boolean(agreementRow.freelancerSignedAt),
        clientSigned: Boolean(agreementRow.clientSignedAt),
        hourlyRateCents: agreementRow.hourlyRateCents,
      }
    : null;

  // Full multi-day series for this job at this branch (all open shifts + mine).
  const mine = profile
    ? new Set(
        (
          await prisma.shiftAssignment.findMany({
            where: { freelancerId: profile.id, cancelledAt: null },
            select: { shiftId: true },
          })
        ).map((a) => a.shiftId),
      )
    : new Set<string>();
  const hh = amsterdamParts(row.startsAt).hour;
  const dayStart = new Date(row.startsAt);
  dayStart.setDate(dayStart.getDate() - 14);
  const dayEnd = new Date(row.startsAt);
  dayEnd.setDate(dayEnd.getDate() + 21);
  const seriesRows = await prisma.shift.findMany({
    where: {
      branchId: row.branchId,
      title: row.title,
      startsAt: { gte: dayStart, lte: dayEnd },
      status: { in: ["OPEN", "MATCHING", "PARTIALLY_FILLED", "FILLED"] },
    },
    select: {
      id: true,
      startsAt: true,
      positions: true,
      _count: { select: { assignments: { where: { cancelledAt: null } } } },
    },
    orderBy: { startsAt: "asc" },
  });
  const WD = ["zo", "ma", "di", "wo", "do", "vr", "za"];
  const seriesDays = seriesRows
    .filter((r) => amsterdamParts(r.startsAt).hour === hh)
    .map((r) => ({
      shiftId: r.id,
      date: amsterdamDayKey(r.startsAt),
      weekday: WD[amsterdamParts(r.startsAt).weekday] ?? "",
      seatsFree: Math.max(0, r.positions - r._count.assignments),
      mine: mine.has(r.id),
      startsAt: r.startsAt.toISOString(),
      gereageerd: gereageerdOp.has(r.id),
    }));

  const detailHours =
    (row.endsAt.getTime() - row.startsAt.getTime()) / 3_600_000 - row.breakMinutes / 60;
  const base =
    inList ??
    ({
      id: row.id,
      title: row.title,
      description: row.description,
      branch: row.branch.name,
      company: row.branch.tenant.name,
      city: row.branch.city,
      ...(landVanVestiging(row.branch.postalCode) !== "NL" ? { land: landVanVestiging(row.branch.postalCode) } : {}),
      branchLat: row.branch.latitude,
      branchLng: row.branch.longitude,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      breakMinutes: row.breakMinutes,
      hourlyRateCents: row.hourlyRateCents,
      positions: row.positions,
      taken: row._count.assignments,
      skill: row.requiredSkill?.name ?? null,
      grossCents: Math.round(Math.max(0, detailHours) * row.hourlyRateCents),
      hours: Math.round(Math.max(0, detailHours) * 10) / 10,
      daypart: daypartOf(row.startsAt),
      weekday: amsterdamParts(row.startsAt).weekday,
      match: null,
      travel: computeTravel(detailHome, { lat: row.branch.latitude, lng: row.branch.longitude }),
      workedHereBefore: 0,
      followed: false,
      series: null,
      isReplacement: false,
      replacementNote: null,
      myOffer: null,
      fastPay: (await fastPayAvailableFor([row.branch.tenantId])).get(row.branch.tenantId) ?? false,
      viaUitzendbureau: row.viaUitzendbureau,
      ...(isUitzendPartner(await leesUitzendPartners(), row.branch.tenantId) ? { uitzendPartner: true as const } : {}),
      testklus: isTestklus({ title: row.title, bedrijf: row.branch.tenant.name, eigenTest: isEigenTestKlus(await leesEigenTest(), { tenantId: row.branch.tenantId, createdAt: row.createdAt }) }),
    } satisfies MarketplaceShift);
  if (ownOffer && ownOffer.status !== "withdrawn") {
    // begonnen zonder keuze: niet uitgekozen, niet meer "in afwachting" (lib/offers/verval.ts)
    const verlopen = ownOffer.status === "pending" && reactieVervalt({ startsAt: new Date(base.startsAt), status: "" }, Date.now());
    // op de reservebank van het bedrijf: de werker ziet "Reserve: je bent nog niet ingepland" (lib/reservebank)
    const reserve =
      ownOffer.status === "pending" &&
      !verlopen &&
      (await reserveReactieIds([ownOffer], [{ id: row.id, tenantId: row.branch.tenantId, startsAt: row.startsAt, status: row.status }])).has(ownOffer.id);
    base.myOffer = { proposedRateCents: ownOffer.proposedRateCents, status: verlopen ? "expired" : ownOffer.status, ...(reserve ? { reserve: true as const } : {}) };
  }

  const agreementType =
    typeof (row.branch.matchingConfig as { agreementType?: string })?.agreementType === "string"
      ? (row.branch.matchingConfig as { agreementType: string }).agreementType
      : "VRIJE_VERVANGING";

  // een klus in België: het bedrijf is de werkgever, net als een uitzendpartner (lib/belgie/klus-kern.ts)
  const belgisch = isBelgischeKlus(row.branch.postalCode);
  const zonderEisen = base.uitzendPartner || belgisch ? market.partner : undefined;
  return {
    ...base,
    // de extra informatie van het bedrijf is voor wie voor deze klus is uitgekozen (een lopende inplanning): voor iedereen
    // anders blijft de tekst hier al weg, ook al toont de pagina hem alleen aan de uitgekozen werker
    extraInfo: mine.has(row.id) ? row.extraInfo : null,
    dresscode: row.dresscode,
    address: row.branch.addressLine,
    postalCode: row.branch.postalCode,
    geofenceRadiusMeters: row.branch.geofenceRadiusMeters,
    // klus van een uitzendpartner of in België: zonder de eisen van ZekerFlex als werkgever (lib/uitzend/partners-kern.ts)
    canApply: zonderEisen ? zonderEisen.canApply : market.canApply,
    blockReason: zonderEisen ? zonderEisen.blockReason : market.blockReason,
    alreadyApplied,
    agreement,
    agreementType,
    clientTenantId: row.branch.tenantId,
    clientName: row.branch.tenant.name,
    seriesDays: seriesDays.length > 1 ? seriesDays : [],
    annuleerUren: row.annuleerUren,
    // een oude rij of een test zonder het veld: geen lijst
    vaardigheden: Array.isArray(row.vaardigheden) ? row.vaardigheden.map((v) => v.trim()).filter(Boolean) : [],
    ...(belgisch ? { belgie: { soort: (await leesBelgieKlusVoor(row.id)).soort } } : {}),
  };
}
