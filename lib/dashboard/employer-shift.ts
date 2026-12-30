import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import type { Principal } from "@/lib/auth";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { listCounterOffers } from "@/lib/offers/store";
import { geldigeTijden, type VoorgesteldeTijden } from "@/lib/offers/tijden";
import { listReplacementRequests } from "@/lib/replacements/store";
import { getUserAvatars } from "@/lib/profile/store";
import { reviewSummary } from "@/lib/reviews/store";
import { poolsInvitedToShift } from "@/lib/pools/store";
import { isCompTenant } from "@/lib/billing/comp";
import { gratisStandVoorBedrijf } from "@/lib/billing/gratis-stand";
import { eersteKlusZonderFee } from "@/lib/billing/eerste-klus";
import { opkomstVoor, type Opkomst } from "@/lib/employer/opkomst";
import { klusAutoAccept } from "@/lib/shifts/auto-accept";
import { GEEN_CIJFERS, werkerCijfersVoor, type WerkerCijfers } from "@/lib/employer/prestaties";
import { naamVoorMatch } from "@/lib/werkgever/naam";
import { afstandKm, woonplaatsBijPostcode } from "@/lib/geo/woonplaats";

// ---------------------------------------------------------------------------
// Everything an employer needs on a single shift: bezetting, kandidaten,
// matches (in de wachtrij), tegenbiedingen, vervangingsverzoeken. Read-only
// except the actions layer.
// ---------------------------------------------------------------------------

export interface EmployerShiftView {
  id: string;
  title: string;
  description: string | null;
  dresscode: string | null;
  /** "Extra informatie" for the worker (where to report, parking, what to bring) */
  extraInfo: string | null;
  vaardigheden: string[];
  branch: string;
  branchId: string;
  /** het bedrijf van de vestiging (o.a. voor de reservebank, lib/reservebank) */
  tenantId: string;
  city: string;
  /** straat en huisnummer van de vestiging */
  address: string;
  /** de postcode zoals bewaard: "BE-2000" is een werklocatie in België (lib/geo/vestiging-land.ts, lib/belgie/klus-kern.ts) */
  postalCode: string;
  /** de plek van de vestiging, voor de speld op de kaart "Actieve regio's" */
  latitude: number;
  longitude: number;
  startsAt: Date;
  endsAt: Date;
  breakMinutes: number;
  hourlyRateCents: number;
  /** een uitzendklus (het bureau is de werkgever): het uurtarief is loon, minstens het wettelijk minimumloon (lib/shifts/uurtarief.ts) */
  viaUitzendbureau: boolean;
  positions: number;
  /** annuleringstermijn in uren vóór aanvang (lib/shifts/annuleertermijn.ts) */
  annuleerUren: number;
  /** "Favorieten automatisch accepteren" staat aan op deze klus (lib/shifts/auto-accept.ts) */
  autoAcceptFavorieten: boolean;
  /** kostenplaats / PO-nummer voor de boekhouding */
  kostenplaats: string | null;
  status: string;
  visibility: string;
  invitedPool: { id: string; name: string } | null;
  skill: string | null;
  hours: number;
  grossPerSeatCents: number;
  platformFeeCents: number;
  /** kosteloos bedrijf (lib/billing/comp): the fee invoice is € 0 */
  platformFeeFree: boolean;
  /** waarom de fee € 0 is: "comp" (kosteloos bedrijf), "eerste-maand" (lopende gratis maand) of "eerste-klus" (de eerste klus van het bedrijf), anders null */
  platformFeeReden: "comp" | "eerste-maand" | "eerste-klus" | null;
  assigned: {
    assignmentId: string;
    freelancerId: string;
    userId: string;
    name: string;
    reliability: number;
    badge: string;
    avatarUrl: string | null;
    acceptedAt: Date;
    confirmed: boolean;
    replacementRequested: boolean;
    timesheetStatus: string | null;
    /** het urenbriefje, voor "Eerder naar huis sturen" (lib/timesheets/naar-huis.ts) */
    timesheetId: string | null;
    /** al uitgecheckt of naar huis gestuurd */
    timesheetEnded: boolean;
  }[];
  queue: {
    freelancerId: string;
    userId: string;
    /** vóór een reactie alleen de voornaam en de eerste letter van de achternaam (lib/werkgever/naam.ts) */
    name: string;
    score: number;
    travelMinutes: number;
    distanceMeters: number;
    withinGeofence: boolean;
    scoreBreakdown: unknown;
    status: string;
    avatarUrl: string | null;
    /** reacted on this shift: only then may the employer open the full profile card (api/werkgever/kandidaat) */
    reacted: boolean;
  }[];
  offers: {
    id: string;
    userId: string;
    /** vóór de match alleen de voornaam en de eerste letter van de achternaam (lib/werkgever/naam.ts) */
    freelancerName: string;
    proposedRateCents: number;
    listedRateCents: number;
    note: string;
    /** andere werktijden die de werker voorstelt (lib/offers/tijden.ts); null = de hele klus. De klus verandert er niet door. */
    voorgesteld: VoorgesteldeTijden | null;
    status: string;
    at: string;
    avatarUrl: string | null;
    reliability: number | null;
    badge: string | null;
    reviewAverage: number;
    reviewCount: number;
    /** opkomst op afgelopen diensten (lib/employer/opkomst.ts); null zonder afgelopen diensten */
    attendancePct: number | null;
    shiftsCompleted: number;
    cancellations: number;
    /** booked on another shift at that time: accepting would be refused (lib/shifts/worker-overlap) */
    busyElsewhere: boolean;
    /** prestaties (6 mnd), uren bij dit bedrijf (12 mnd), regio's, KVK en ervaring (lib/employer/prestaties.ts) */
    cijfers: WerkerCijfers;
    /** woonplaats bij de vier cijfers van de postcode (lib/geo/woonplaats.ts); null = onbekend of PDOK te traag */
    woonplaats: string | null;
    /** hemelsbrede afstand van thuis tot de klus in hele km; null zonder thuisbasis */
    afstandKm: number | null;
  }[];
  /**
   * Eerdere reacties (9 dec 2026): afgewezen, verlopen of door de werker ingetrokken, van werkers die nu geen open reactie
   * hebben en niet zijn ingepland; de nieuwste per werker. Alleen wat nodig is om hem te bewaren of te melden: de naam zoals
   * vóór een match (voornaam en eerste letter), de stand en wanneer hij reageerde. Geen foto, geen cijfers.
   */
  eerdereReacties: { id: string; userId: string; naam: string; status: EerdereStatus; at: string }[];
}

export type EerdereStatus = "declined" | "expired" | "withdrawn";
const EERDER: readonly string[] = ["declined", "expired", "withdrawn"];

export async function getEmployerShift(
  principal: Principal,
  shiftId: string,
): Promise<EmployerShiftView | null> {
  const scope = await resolveEmployerScope(principal);
  const scopeWhere = scope.branchIds
    ? { id: { in: scope.branchIds } }
    : { tenantId: { in: scope.tenantIds } };

  const shift = await prisma.shift.findFirst({
    where: { AND: [{ id: shiftId }, { branch: scopeWhere }] },
    select: {
      id: true,
      title: true,
      description: true,
      dresscode: true,
      extraInfo: true,
      vaardigheden: true,
      startsAt: true,
      endsAt: true,
      breakMinutes: true,
      hourlyRateCents: true,
      viaUitzendbureau: true,
      positions: true,
      annuleerUren: true,
      kostenplaats: true,
      status: true,
      visibility: true,
      requiredSkill: { select: { name: true } },
      branch: { select: { id: true, name: true, city: true, tenantId: true, addressLine: true, postalCode: true, latitude: true, longitude: true } },
      assignments: {
        where: { cancelledAt: null },
        select: {
          id: true,
          acceptedAt: true,
          freelancer: {
            select: {
              id: true,
              reliabilityScore: true,
              badgeLevel: true,
              userId: true,
              user: { select: { fullName: true } },
            },
          },
          timesheet: { select: { id: true, status: true, actualEnd: true } },
        },
      },
      matches: {
        where: { status: { in: ["SCORED", "NOTIFIED", "VIEWED", "DECLINED", "EXPIRED"] } },
        orderBy: { score: "desc" },
        take: 20,
        select: {
          score: true,
          travelMinutes: true,
          distanceMeters: true,
          withinGeofence: true,
          scoreBreakdown: true,
          status: true,
          freelancer: { select: { id: true, userId: true, user: { select: { fullName: true } } } },
        },
      },
    },
  });
  if (!shift) return null;

  const [replacements, allOffers, invitedPools, feeFree, gratisStand, eersteKlusVrij] = await Promise.all([
    listReplacementRequests(300),
    listCounterOffers(500),
    shift.visibility === "POOL_ONLY" ? poolsInvitedToShift(shift.id) : Promise.resolve([]),
    isCompTenant(shift.branch.tenantId),
    gratisStandVoorBedrijf(shift.branch.tenantId),
    eersteKlusZonderFee(shift.branch.tenantId, shift.id),
  ]);
  // De gratis periode (zelfde bron als het plaatsformulier en approve.ts): in een gratis periode factureert approve.ts € 0
  // platformkosten, dus toont dit scherm dat ook. Zonder dit stond hier de volle € 3,50/uur terwijl de factuur € 0 was, waardoor
  // dezelfde klus "gratis" of "kost geld" leek, afhankelijk van het scherm. "eerste-maand" = lopende gratis maand/Partnerdeal
  // (lib/billing/gratis-stand.ts); "eerste-klus" = de allereerste klus van het bedrijf (lib/billing/eerste-klus.ts, 30 dec 2026).
  const gratisMaandVrij = gratisStand !== null;
  const feeVrij = feeFree || gratisMaandVrij || eersteKlusVrij;
  const replacementAssignmentIds = new Set(
    replacements.filter((r) => r.status === "open").map((r) => r.assignmentId),
  );
  // confirmations live in each freelancer's prefs — skip a per-user read here;
  // the employer view treats "confirmed" as best-effort false unless we add it.

  // A pending reaction only carried a name + proposed rate — nothing to help
  // decide who to pick. Fetch photo/reliability/reviews for everyone shown
  // on the page (reactions, already-assigned, queue) in one batch.
  const pendingOfferRows = allOffers.filter((o) => o.shiftId === shift.id && o.status !== "withdrawn");
  const offerUserIds = pendingOfferRows.map((o) => o.userId);
  const allUserIds = [
    ...new Set([
      ...offerUserIds,
      ...shift.assignments.map((a) => a.freelancer.userId),
      ...shift.matches.map((m) => m.freelancer.userId),
    ]),
  ];
  const [avatars, offerProfiles, offerReviews, busyRows, opkomst, autoAcceptFavorieten, cijfers] = await Promise.all([
    getUserAvatars(allUserIds),
    prisma.freelancerProfile.findMany({
      where: { userId: { in: offerUserIds } },
      select: { userId: true, reliabilityScore: true, badgeLevel: true, homeLatitude: true, homeLongitude: true, homePostalCode: true },
    }),
    Promise.all(offerUserIds.map((id) => reviewSummary("freelancer", id))),
    // Reacted, but meanwhile booked elsewhere at the same time. Only the fact, never where.
    offerUserIds.length
      ? prisma.shiftAssignment.findMany({
          where: {
            cancelledAt: null,
            shiftId: { not: shift.id },
            freelancer: { userId: { in: offerUserIds } },
            shift: { startsAt: { lt: shift.endsAt }, endsAt: { gt: shift.startsAt } },
          },
          select: { freelancer: { select: { userId: true } } },
        })
      : Promise.resolve([]),
    // opkomst, aantal klussen en annuleringen op de reactie-rij (lib/employer/opkomst.ts); valt stil terug op niets
    opkomstVoor(offerUserIds).catch(() => new Map<string, Opkomst>()),
    // altijd achteraan toevoegen: de destructuring hierboven volgt deze volgorde
    klusAutoAccept(shift.id).catch(() => false),
    // de cijfers van de reactietabel; een storing laat de tabel staan, zonder cijfers
    werkerCijfersVoor(offerUserIds, { id: shift.id, tenantId: shift.branch.tenantId, title: shift.title, skill: shift.requiredSkill?.name ?? null, startsAt: shift.startsAt }).catch(
      () => new Map<string, WerkerCijfers>(),
    ),
  ]);
  const busyUsers = new Set(busyRows.map((r) => r.freelancer.userId));
  const avatarUrl = (userId: string): string | null => (avatars[userId] ? `/api/profile/${userId}/avatar` : null);
  const offerProfileByUser = new Map(offerProfiles.map((p) => [p.userId, p]));
  // de woonplaats per reactie: hooguit 1,5 s op PDOK wachten, anders alleen de afstand
  const woonplaatsen = new Map(await Promise.all(offerProfiles.map(async (p) => [p.userId, await woonplaatsBijPostcode(p.homePostalCode)] as const)));
  const klusPunt = { lat: shift.branch.latitude, lng: shift.branch.longitude };
  const offerReviewByUser = new Map(offerUserIds.map((id, i) => [id, offerReviews[i]!]));

  // eerdere reacties: de nieuwste per werker (listCounterOffers is nieuwste eerst), niet van wie nog meedoet
  const doetMee = new Set([
    ...allOffers.filter((o) => o.shiftId === shift.id && (o.status === "pending" || o.status === "accepted")).map((o) => o.userId),
    ...shift.assignments.map((a) => a.freelancer.userId),
  ]);
  const eerdereReacties = new Map<string, EmployerShiftView["eerdereReacties"][number]>();
  for (const o of allOffers) {
    if (o.shiftId !== shift.id || !EERDER.includes(o.status) || doetMee.has(o.userId) || eerdereReacties.has(o.userId)) continue;
    eerdereReacties.set(o.userId, { id: o.id, userId: o.userId, naam: naamVoorMatch(o.freelancerName), status: o.status as EerdereStatus, at: o.at });
  }

  const hours = (shift.endsAt.getTime() - shift.startsAt.getTime()) / 3_600_000 - shift.breakMinutes / 60;
  const grossPerSeat = Math.round(Math.max(0, hours) * shift.hourlyRateCents);

  return {
    id: shift.id,
    title: shift.title,
    description: shift.description,
    dresscode: shift.dresscode,
    extraInfo: shift.extraInfo,
    vaardigheden: shift.vaardigheden,
    branch: shift.branch.name,
    branchId: shift.branch.id,
    tenantId: shift.branch.tenantId,
    city: shift.branch.city,
    address: shift.branch.addressLine,
    postalCode: shift.branch.postalCode,
    latitude: shift.branch.latitude,
    longitude: shift.branch.longitude,
    startsAt: shift.startsAt,
    endsAt: shift.endsAt,
    breakMinutes: shift.breakMinutes,
    hourlyRateCents: shift.hourlyRateCents,
    viaUitzendbureau: shift.viaUitzendbureau === true,
    positions: shift.positions,
    annuleerUren: shift.annuleerUren,
    autoAcceptFavorieten,
    kostenplaats: shift.kostenplaats,
    status: shift.status,
    visibility: shift.visibility,
    invitedPool: invitedPools[0] ?? null,
    skill: shift.requiredSkill?.name ?? null,
    hours: Math.round(Math.max(0, hours) * 10) / 10,
    grossPerSeatCents: grossPerSeat,
    platformFeeCents: feeVrij ? 0 : Math.round(Math.max(0, hours) * env.PLATFORM_FEE_PER_HOUR_CENTS),
    platformFeeFree: feeVrij,
    // waarom het € 0 is, voor het juiste label op de pagina: "comp" = kosteloos account, "eerste-maand" = lopende gratis maand, "eerste-klus" = de eerste klus.
    platformFeeReden: (feeFree ? "comp" : gratisMaandVrij ? "eerste-maand" : eersteKlusVrij ? "eerste-klus" : null) as "comp" | "eerste-maand" | "eerste-klus" | null,
    assigned: shift.assignments.map((a) => ({
      assignmentId: a.id,
      freelancerId: a.freelancer.id,
      userId: a.freelancer.userId,
      name: a.freelancer.user.fullName,
      reliability: a.freelancer.reliabilityScore,
      badge: a.freelancer.badgeLevel,
      avatarUrl: avatarUrl(a.freelancer.userId),
      acceptedAt: a.acceptedAt,
      confirmed: false,
      replacementRequested: replacementAssignmentIds.has(a.id),
      timesheetStatus: a.timesheet?.status ?? null,
      timesheetId: a.timesheet?.id ?? null,
      timesheetEnded: Boolean(a.timesheet?.actualEnd),
    })),
    queue: shift.matches
      .filter((m) => !shift.assignments.some((a) => a.freelancer.id === m.freelancer.id))
      .map((m) => ({
        freelancerId: m.freelancer.id,
        userId: m.freelancer.userId,
        name: naamVoorMatch(m.freelancer.user.fullName),
        score: m.score,
        travelMinutes: m.travelMinutes,
        distanceMeters: m.distanceMeters,
        withinGeofence: m.withinGeofence,
        scoreBreakdown: m.scoreBreakdown,
        status: m.status,
        avatarUrl: avatarUrl(m.freelancer.userId),
        reacted: offerUserIds.includes(m.freelancer.userId),
      })),
    offers: pendingOfferRows.map((o) => {
      const profile = offerProfileByUser.get(o.userId);
      const reviews = offerReviewByUser.get(o.userId);
      return {
        id: o.id,
        userId: o.userId,
        freelancerName: naamVoorMatch(o.freelancerName),
        proposedRateCents: o.proposedRateCents,
        listedRateCents: o.listedRateCents,
        note: o.note,
        voorgesteld: geldigeTijden(o.voorgesteld),
        status: o.status,
        at: o.at,
        avatarUrl: avatarUrl(o.userId),
        reliability: profile?.reliabilityScore ?? null,
        badge: profile?.badgeLevel ?? null,
        reviewAverage: reviews?.average ?? 0,
        reviewCount: reviews?.count ?? 0,
        attendancePct: opkomst.get(o.userId)?.attendancePct ?? null,
        shiftsCompleted: opkomst.get(o.userId)?.shiftsCompleted ?? 0,
        cancellations: opkomst.get(o.userId)?.cancellations ?? 0,
        busyElsewhere: busyUsers.has(o.userId),
        cijfers: cijfers.get(o.userId) ?? GEEN_CIJFERS,
        woonplaats: woonplaatsen.get(o.userId) ?? null,
        afstandKm: profile ? afstandKm({ lat: profile.homeLatitude, lng: profile.homeLongitude }, klusPunt) : null,
      };
    }),
    eerdereReacties: [...eerdereReacties.values()],
  };
}
