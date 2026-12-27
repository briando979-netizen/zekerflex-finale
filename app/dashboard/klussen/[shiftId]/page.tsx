import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePrincipal } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPrefs } from "@/lib/prefs/store";
import { getOpenRequestForShift } from "@/lib/replacements/store";
import { listCounterOffers, myOfferForShift } from "@/lib/offers/store";
import { getShiftDetail } from "@/lib/dashboard/marketplace";
import { listReviews, reviewSummary } from "@/lib/reviews/store";
import { beoordelingenVoorWerkers } from "@/lib/reviews/voor-werkers";
import { getOrgProfileExtra } from "@/lib/profile/store";
import { ShiftActions } from "@/components/app/ShiftActions";
import { ReplacementTakeoverButton } from "@/components/app/ReplacementTakeoverButton";
import { ShiftMenu } from "@/components/app/ShiftMenu";
import { MessageEmployerButton } from "@/components/app/MessageEmployerButton";
import { ShiftMap } from "@/components/app/ShiftMap";
import { KlusRoute } from "@/components/app/KlusRoute";
import { ReageerButton } from "@/components/app/ReageerModal";
import { MijnReactieKaart } from "@/components/app/MijnReactieKaart";
import { shiftCategory } from "@/lib/shifts/category";
import { isTestklus } from "@/lib/shifts/testklus";
import { isEigenTestKlus } from "@/lib/admin/eigen-test-kern";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { verborgenBedrijvenVoor } from "@/lib/admin/eigen-test-zicht";
import { MODE_ORDER, type TravelModeKey } from "@/lib/geo/travel-modes";
import type { RouteModus } from "@/lib/geo/route-core";
import { money, moneyExact } from "@/components/app/ui";
import { localStamp, type CalendarEvent } from "@/lib/calendar/links";
import { getFiscal, invoiceModeFor } from "@/lib/fiscal/store";
import { listAdvances } from "@/lib/payouts/advances";
import { voorschottenVoorWerker } from "@/lib/payouts/voorschot-zicht";
import { certsRequiredForShift } from "@/lib/certificates/matching";
import { validCertTypes, CERT_TYPES } from "@/lib/certificates/store";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { landVanVestiging, plaatsRegel, postcodePlaats } from "@/lib/geo/vestiging-land";
import { translateBlockReason, type FreelancerDict } from "@/lib/i18n/freelancer";
import { inAndroidApp } from "@/lib/app-mode-server";
import { amsterdamClock, amsterdamParts } from "@/lib/time/amsterdam";
import { isFollowing } from "@/lib/worker/follows";
import { reageerStap } from "@/lib/onboarding/laat-weten";
import { FollowEmployerButton } from "@/components/app/FollowEmployerButton";
import { UurloonInfo } from "@/components/app/UurloonInfo";
import { uurloonOpbouw } from "@/lib/payroll/uurloon-opbouw";
import { amsterdamWeek, findOverlappingShift, MAX_WEEK_HOURS, restViolation, weekHoursWith } from "@/lib/shifts/worker-overlap";
import { afzegDeadline } from "@/lib/shifts/annuleertermijn";
import { KLUS_TYPE_EMOJI } from "@/lib/shifts/klus-type";
import { incheckenVereist } from "@/lib/checkin/vereist";
import { AGENDA_ZONDER_INCHECKEN, zonderInchecken } from "@/lib/checkin/vereist-kern";
import { after } from "next/server";
import { registreerBekeken } from "@/lib/shifts/bekeken";
import { inKijkSessie } from "@/lib/auth/demo-sessie";
import { isTestAccount } from "@/lib/admin/onboarding-model";
import { bedrijfCijfers } from "@/lib/employer/bedrijf-cijfers";
import { KLUS_EXTRA_TEKSTEN, duurTekst, vulGetal, vulIn } from "@/lib/i18n/klus-extra";
import { RONDE2_TEKSTEN } from "@/lib/i18n/ronde2";
import { RONDE3_TEKSTEN } from "@/lib/i18n/ronde3";
import { RONDE4_TEKSTEN } from "@/lib/i18n/ronde4";
import { RONDE5_TEKSTEN } from "@/lib/i18n/ronde5";
import { geldigeTijden } from "@/lib/offers/tijden";
import { UitklapTekst } from "@/components/app/UitklapTekst";
import { TariefInfoFreelance } from "@/components/app/TariefInfoFreelance";
import { ROUTE_KNOPPEN, heeftRoutePlek, routeLink } from "@/lib/geo/route-link";
import { leesAutoIntrekken } from "@/lib/shifts/auto-intrekken";
import { intrekMoment } from "@/lib/shifts/auto-intrekken-kern";
import { NietGekozenBlok } from "@/components/app/NietGekozenBlok";
import { KlusTekst } from "@/components/app/KlusTekst";

export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// De kluspagina van de werker, in de opzet van de app van YoungOnes (eigenaar, 21 nov 2026: "alles in de stijl van
// YoungOnes, alleen de chat bewaren"). Van boven naar beneden: foto · terug/hart/⋯ · bedrijf · titel · dag | tijd |
// plaats · chips (Invalklus, Freelance) + tarief · voorwaarden-chips · kaart + reistijden · adres, pauze, functie,
// "We zoeken n freelancers", kledingvoorschriften, "Je kunt annuleren tot" · omschrijving · kledingvoorschriften ·
// vaste balk met tarief, "Verdien ~" en "Reageer op deze klus" · "Er zijn n reacties". Wat ZekerFlex extra kan en
// echt werkt blijft: ID-herinnering, certificaten, Arbeidstijdenwet-waarschuwingen, modelovereenkomst, uren/uitbetaling
// na afloop, en altijd de chat met de opdrachtgever.
// ---------------------------------------------------------------------------

// Dutch wall-clock times — this page renders on the server, which runs in UTC.
const hhmm = (d: Date | string) => amsterdamClock(d);
const MODE_EMOJI: Record<string, string> = { driving: "🚗", transit: "🚆", walking: "🚶", bicycling: "🚲" };
// De routeplanner kent geen OV: is dat het snelst, dan begint de route met de auto.
const ROUTE_BEGIN: Record<TravelModeKey, RouteModus> = { driving: "auto", transit: "auto", bicycling: "fiets", walking: "lopen" };


export default async function ShiftDetailPage(props: { params: Promise<{ shiftId: string }> }) {
  const params = await props.params;
  const principal = await requirePrincipal();
  const ft = await getFreelancerDict();
  const D = ft.detail;
  // de nieuwe teksten van 9 dec (gemeten cijfers, ingediende uren, Extra info voor jou) in de taal van de werker
  const taal = await getLocale();
  const KX = KLUS_EXTRA_TEKSTEN[taal];
  // ronde 2 (9 dec 2026): automatisch intrekken, vinkjes, niet uitgekozen (lib/i18n/ronde2.ts)
  const R2 = RONDE2_TEKSTEN[taal];
  const R3 = RONDE3_TEKSTEN[taal];
  const R4 = RONDE4_TEKSTEN[taal];
  // ronde 5: andere werktijden voorstellen bij een reactie (lib/i18n/ronde5.ts, lib/offers/tijden.ts)
  const R5 = RONDE5_TEKSTEN[taal];
  // Android app: no fast payout (a web-only financial feature, lib/app-mode.ts)
  const inApp = await inAndroidApp();
  const WD = ft.date.wd;
  const MON = ft.date.mon;
  const s = await getShiftDetail(principal.userId, params.shiftId);
  if (!s) notFound();
  // de eigen openstaande reactie: die kan de werker intrekken of aanpassen (components/app/MijnReactieKaart.tsx)
  const mijnOpen = s.myOffer?.status === "pending" && !s.myOffer.reserve ? await myOfferForShift(principal.userId, s.id) : null;
  // "N werkers bekeken" voor het bedrijf (lib/shifts/bekeken.ts, 29 nov 2026): een echte werker telt één keer per klus, na
  // het antwoord (after), niet bij meekijken (voorbeeld, Bekijk als) en niet als testaccount
  const telMee = !(await inKijkSessie()) && !isTestAccount({ email: principal.email, rollen: principal.memberships.map((m) => m.role), disabledAt: null, tenantNamen: [] });
  if (telMee) after(() => registreerBekeken(principal.userId, s.id).then(() => undefined, () => undefined));

  const start = new Date(s.startsAt);
  const upcoming = start.getTime() > Date.now();
  const shiftEnded = new Date(s.endsAt).getTime() < Date.now();
  const cat = shiftCategory(s.title, s.skill);
  // klussen van een eigen-testbedrijf alleen voor eigen-test-accounts en interne accounts (lib/admin/eigen-test-regel.ts)
  const eigenTest = await leesEigenTest();
  const verborgen = await verborgenBedrijvenVoor(principal.userId, eigenTest);

  // De lijst met reacties (KV) leest hoe dan ook alle reacties in één keer (limiet 2000 in lib/offers/store.ts); met 2000 als
  // limiet krijgt "Er zijn n reacties" ze allemaal en rekent bedrijfCijfers() (hieronder) met dezelfde lijst: geen extra aanroep.
  const offersP = listCounterOffers(2000);

  const [offers, orgReviews, orgExtra, otherShifts, fiscal, followsClient, andereKlussen, cijfers, bedrijfReviews] = await Promise.all([
    offersP,
    reviewSummary("company", s.clientTenantId),
    getOrgProfileExtra(s.clientTenantId),
    // andere komende klussen van dit bedrijf: in de reageer-sheet kun je er in één keer op meereageren
    prisma.shift.findMany({
      where: {
        branch: { tenantId: s.clientTenantId },
        status: { in: ["OPEN", "MATCHING", "PARTIALLY_FILLED"] },
        startsAt: { gte: new Date() },
        id: { not: s.id },
      },
      select: { id: true, title: true, startsAt: true, hourlyRateCents: true },
      orderBy: { startsAt: "asc" },
      take: 6,
    }),
    getFiscal(principal.userId),
    isFollowing(principal.userId, s.clientTenantId),
    // "Misschien zijn deze klussen ook iets voor jou" onderaan (zoals YoungOnes, 21 nov): andere open klussen op de open markt
    prisma.shift.findMany({
      where: {
        status: { in: ["OPEN", "MATCHING", "PARTIALLY_FILLED"] },
        visibility: "PUBLIC",
        startsAt: { gte: new Date() },
        id: { not: s.id },
        ...(verborgen.length ? { branch: { tenantId: { notIn: verborgen } } } : {}),
      },
      select: { id: true, title: true, createdAt: true, startsAt: true, hourlyRateCents: true, branch: { select: { city: true, tenantId: true, tenant: { select: { name: true } } } } },
      orderBy: { startsAt: "asc" },
      take: 30,
    }),
    // gemeten cijfers over dit bedrijf voor "Over {bedrijf}": vangt elke fout zelf af en geeft dan lege cijfers (dan blijven de
    // oude, algemene zinnen staan); alleen klussen en facturen van dit bedrijf
    bedrijfCijfers({ tenantId: s.clientTenantId, bedrijf: s.company, offers: offersP, eigenTest }),
    // wat andere freelancers over dit bedrijf schreven, voor "Over {bedrijf}" (lib/reviews/voor-werkers.ts); een storing = geen lijst
    listReviews("company", s.clientTenantId).catch(() => []),
  ]);
  const beoordelingen = beoordelingenVoorWerkers(bedrijfReviews);
  const beoordelingDatum = (iso: string) =>
    new Date(iso).toLocaleDateString(ft.intl, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
  // dezelfde soort werk eerst, echte klussen vóór testklussen, dan de eerstvolgende; hoogstens vier
  const ookVoorJou = andereKlussen
    .map((k) => ({
      ...k,
      zelfdeSoort: shiftCategory(k.title, null).key === cat.key,
      test: isTestklus({ title: k.title, bedrijf: k.branch.tenant.name, eigenTest: isEigenTestKlus(eigenTest, { tenantId: k.branch.tenantId, createdAt: k.createdAt }) }),
    }))
    .sort((a, b) => Number(a.test) - Number(b.test) || Number(b.zelfdeSoort) - Number(a.zelfdeSoort) || a.startsAt.getTime() - b.startsAt.getTime())
    .slice(0, 4);
  const isPayroll = invoiceModeFor(fiscal) === "payroll";
  const reactionCount = offers.filter((o) => o.shiftId === s.id && o.status === "pending").length;

  // Certificaten die deze klus vraagt + wat de freelancer heeft.
  const certReqs = certsRequiredForShift(s.title, s.skill);
  const heldCerts = certReqs.length ? await validCertTypes(principal.userId) : new Set<string>();
  const certList = certReqs.map((c) => ({
    ...c,
    label: CERT_TYPES[c.type].label,
    have: heldCerts.has(c.type),
  }));
  const missingRequiredCert = certList.find((c) => c.required && !c.have) ?? null;
  // Klus van een uitzendpartner (lib/uitzend/partners-kern.ts, 21 nov): het bureau is de werkgever, zoals YoungCapital bij
  // YoungOnes. Iedereen mag dan een uitzendcontract aanvragen; de voorwaarden noemen het bureau, niet ZekerFlex.
  const partner = Boolean(s.uitzendPartner);
  const bureau = s.clientName || s.company;
  const metBureau = (tekst: string) => tekst.replaceAll("{bureau}", bureau);
  const uitzendbureauBlocked = s.viaUitzendbureau && !isPayroll && !partner;
  // Uitzendvoorwaarden (loonstrook, vast loon) alleen als de klus via het uitzendbureau loopt;
  // het label volgt de klus, net als ShiftCard.
  // 10 nov (eigenaar): alleen bij een uitzendklus, niet bij elke klus van een uitzendkracht
  // Klus in België (lib/belgie/klus-kern.ts, 28 nov): het bedrijf is de werkgever (student of flexi-job). Dan ook een vast uurloon
  // en geen uitbetaling of modelovereenkomst van ZekerFlex; de werker ziet welk contract het wordt.
  const belgie = s.belgie ?? null;
  const metBedrijf = (tekst: string) => tekst.replaceAll("{bedrijf}", bureau);
  const agencyTerms = s.viaUitzendbureau || partner || Boolean(belgie);
  // "Over {bedrijf}" (9 dec): per regel het gemeten cijfer van dit bedrijf als er minstens 3 metingen zijn (lib/employer/bedrijf-cijfers-kern.ts),
  // anders de oude, algemene zin; nooit een verzonnen getal. Betalen: alleen bij een gewone klus; bij een uitzend-, partner- of
  // Belgische klus betaalt het bedrijf niet via ZekerFlex en blijft de uitleg over het loon staan.
  const statReageert = cijfers.reageertDagen !== null ? vulGetal(taal, KX.cijfers.reageert, cijfers.reageertDagen) : D.stat1;
  const statKiest = cijfers.kiestProcent !== null ? vulIn(KX.cijfers.kiest, { n: cijfers.kiestProcent }) : D.stat2;
  const statBetaalt = belgie
    ? D.stat3Belgie
    : agencyTerms
      ? D.stat3Agency
      : cijfers.betaaltDagen !== null
        ? vulGetal(taal, KX.cijfers.betaalt, cijfers.betaaltDagen)
        : D.stat3;

  // Annuleringstermijn van deze klus (24/48/72/168 uur, gekozen door het bedrijf; lib/shifts/annuleertermijn.ts).
  const cancelDeadline = afzegDeadline(start, s.annuleerUren);
  const cancelPassed = cancelDeadline.getTime() < Date.now();
  const fmtDay = (d: Date) => {
    const p = amsterdamParts(d);
    return `${WD[p.weekday]} ${p.day} ${MON[p.month - 1]}. ${hhmm(d)}`;
  };
  // automatisch intrekken (lib/shifts/auto-intrekken.ts): de gekozen instelling bij je openstaande reactie, gerekend vanaf de
  // huidige begintijd (een verzette klus schuift mee); alleen zolang het moment nog moet komen
  const intrekKeuze = mijnOpen ? await leesAutoIntrekken(principal.userId, s.id) : null;
  const intrekOm = intrekKeuze ? intrekMoment(intrekKeuze.keuze, start) : null;
  const intrekRegel = intrekOm && intrekOm.getTime() > Date.now() ? vulIn(R2.intrek.regel, { wanneer: fmtDay(intrekOm) }) : null;
  // andere werktijden die de werker bij zijn reactie voorstelde (lib/offers/tijden.ts); oude reacties hebben ze niet
  const mijnTijden = mijnOpen ? geldigeTijden(mijnOpen.voorgesteld) : null;
  // niet uitgekozen (afgewezen of de klus begon zonder keuze): bovenaan de regel met "Verberg deze klus" (workKey o:<reactie>,
  // dezelfde als de kaart bij Mijn klussen)
  const nietGekozen =
    s.myOffer && (s.myOffer.status === "declined" || s.myOffer.status === "expired") ? await myOfferForShift(principal.userId, s.id) : null;

  // Does the freelancer already have a klus that overlaps this time window?
  // The server refuses a second booking (lib/shifts/worker-overlap.ts), so say why up front.
  const myProfile = await prisma.freelancerProfile.findUnique({
    where: { userId: principal.userId },
    select: { id: true },
  });
  const overlap = myProfile
    ? await findOverlappingShift(prisma, myProfile.id, { shiftId: s.id, startsAt: new Date(s.startsAt), endsAt: new Date(s.endsAt) })
    : null;
  const conflict = Boolean(overlap);
  const whenOf = (o: { startsAt: Date; endsAt: Date }) => {
    const p = amsterdamParts(o.startsAt);
    return `${WD[p.weekday]} ${p.day} ${MON[p.month - 1]}. ${hhmm(o.startsAt)}–${hhmm(o.endsAt)}`;
  };
  // Together with your own work around it, no 11 hours' rest in some 24 hours (Arbeidstijdenwet): a heads-up, no block.
  const restWindow = 2 * 24 * 3_600_000;
  const nearby =
    myProfile && !overlap && upcoming
      ? await prisma.shiftAssignment.findMany({
          where: {
            freelancerId: myProfile.id,
            cancelledAt: null,
            shiftId: { not: s.id },
            shift: {
              startsAt: { lt: new Date(new Date(s.endsAt).getTime() + restWindow) },
              endsAt: { gt: new Date(start.getTime() - restWindow) },
            },
          },
          select: { shift: { select: { startsAt: true, endsAt: true } } },
          take: 20,
        })
      : [];
  const rest = restViolation(nearby.map((n) => n.shift), { startsAt: start, endsAt: new Date(s.endsAt) });
  // More than 60 hours in that Dutch week with this klus (Arbeidstijdenwet): also only a heads-up.
  const week = amsterdamWeek(start);
  const weekShifts =
    myProfile && !overlap && upcoming
      ? await prisma.shiftAssignment.findMany({
          where: { freelancerId: myProfile.id, cancelledAt: null, shiftId: { not: s.id }, shift: { startsAt: { gte: week.from, lt: week.to } } },
          select: { shift: { select: { startsAt: true, endsAt: true, breakMinutes: true } } },
          take: 30,
        })
      : [];
  const weekHours = weekShifts.length
    ? weekHoursWith(weekShifts.map((w) => w.shift), { startsAt: start, endsAt: new Date(s.endsAt), breakMinutes: s.breakMinutes })
    : 0;
  const applyDisabled = !s.canApply || Boolean(overlap) || Boolean(missingRequiredCert) || uitzendbureauBlocked;
  const applyBlockReasonText = !s.canApply && s.blockReason ? translateBlockReason(s.blockReason, ft) : null;
  const applyBlockReason = !s.canApply
    ? applyBlockReasonText
    : overlap
      ? D.blockOverlap(overlap.title, whenOf(overlap))
      : uitzendbureauBlocked
        ? D.blockAgencyOnly
        : missingRequiredCert
          ? D.blockCert(missingRequiredCert.label)
          : null;
  // Nog niet mogen reageren door de aanmelding (de server beslist, s.blockReason): de knop opent dan een uitleg-sheet
  // (zonder goedgekeurd ID: "Je moet jouw ID-check nog afronden" + Check ID, zoals bij YoungOnes)
  const applyBlokkade = !s.canApply && applyBlockReasonText ? { reden: applyBlockReasonText, stap: reageerStap(s.blockReason) } : null;
  let assigned: {
    assignmentId: string;
    confirmedAt: string | null;
    replacementRequestId: string | null;
    replacementResponseCount: number;
    replacementRequested: boolean;
  } | null = null;
  if (s.alreadyApplied && upcoming) {
    const row = myProfile
      ? await prisma.shiftAssignment.findFirst({
          where: { shiftId: s.id, freelancerId: myProfile.id, cancelledAt: null },
          select: { id: true },
        })
      : null;
    if (row) {
      const [prefs, openReq] = await Promise.all([getPrefs(principal.userId), getOpenRequestForShift(s.id)]);
      const mineReq = openReq && openReq.userId === principal.userId ? openReq : null;
      assigned = {
        assignmentId: row.id,
        confirmedAt: prefs.confirmations[row.id] ?? null,
        replacementRequestId: mineReq?.id ?? null,
        replacementResponseCount: mineReq?.responses.length ?? 0,
        replacementRequested: Boolean(mineReq),
      };
    }
  }

  // Selected for this klus, or it is over (archived): nothing to react to any
  // more — the bottom bar only offers a message to the client.
  const settled = Boolean(assigned) || s.alreadyApplied || s.myOffer?.status === "accepted" || !upcoming;

  // Modelovereenkomst-zichtbaarheid. Bij ontdekken (nog niet gereageerd op DEZE
  // klus) tonen we de overeenkomst niet — ook niet als er al een overeenkomst
  // met dezelfde opdrachtgever bestaat uit een eerdere klus. Pas na reageren
  // verschijnt een concept; de ECHTE overeenkomst mét de handtekening van de
  // opdrachtgever pas als je voor deze klus bent uitgekozen.
  const reactedThisShift = s.alreadyApplied || Boolean(s.myOffer && s.myOffer.status !== "withdrawn");
  // Uitgekozen = een lopende toewijzing, ook als de klus al begonnen of voorbij is
  // (`assigned` wordt alleen voor komende klussen gevuld; dan stond hier ten onrechte "concept").
  const selectedThisShift =
    Boolean(assigned) ||
    Boolean(
      myProfile &&
        s.alreadyApplied &&
        (await prisma.shiftAssignment.findFirst({
          where: { shiftId: s.id, freelancerId: myProfile.id, cancelledAt: null },
          select: { id: true },
        })),
    );
  const showAgreement = reactedThisShift || selectedThisShift;
  const showRealAgreement = selectedThisShift && Boolean(s.agreement);
  const agreementHref = showRealAgreement
    ? `/api/model-agreements/${s.agreement!.id}/pdf`
    : `/api/model-agreements/preview?shiftId=${s.id}`;

  // Worked / archived state: the timesheet + payout for this engagement.
  const worked =
    myProfile && s.alreadyApplied
      ? await prisma.shiftAssignment.findFirst({
          where: { shiftId: s.id, freelancerId: myProfile.id },
          select: {
            cancelledAt: true,
            timesheet: {
              select: {
                id: true,
                status: true,
                actualStart: true,
                billableMinutes: true,
                hourlyRateCents: true,
                submittedAt: true,
                approvedAt: true,
                invoices: {
                  select: {
                    subtotalCents: true,
                    payment: { select: { settledAt: true } },
                  },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                },
              },
            },
          },
        })
      : null;
  const ts = worked?.timesheet ?? null;
  const tsGrossCents = ts
    ? ts.invoices[0]?.subtotalCents ?? Math.round((ts.billableMinutes / 60) * ts.hourlyRateCents)
    : 0;
  const paidAt = ts?.invoices[0]?.payment?.settledAt ?? null;
  // How long it actually took from handing in your hours to the money landing.
  const payoutDays =
    ts?.submittedAt && paidAt
      ? Math.max(0, Math.round((paidAt.getTime() - ts.submittedAt.getTime()) / 86_400_000))
      : null;
  const payrollAdvance =
    isPayroll && ts
      ? voorschottenVoorWerker(await listAdvances(principal.userId)).find(
          (a) => a.kind === "payroll" && a.timesheetId === ts.id,
        ) ?? null
      : null;
  const showWorkStatus = Boolean(ts && !worked?.cancelledAt && (shiftEnded || ts.status !== "DRAFT"));
  const showWorkedFigures = Boolean(
    ts && ["SUBMITTED", "APPROVED", "PAID", "DISPUTED"].includes(ts.status),
  );
  // Ondertitel bij ingediende uren (9 dec): hoeveel je indiende en bij wie, en dat er een melding komt zodra het bedrijf de uren
  // heeft gecontroleerd (die melding bestaat: approveTimesheet stuurt pushHoursApproved, lib/notifications/approved-push.ts).
  // Zonder gewerkte minuten, of bij een loondienst-werker (die houdt de uitleg over de loonstrook), blijft de oude zin staan.
  const ingediendTekst =
    ts && ts.status === "SUBMITTED" && !isPayroll && ts.billableMinutes > 0
      ? [vulIn(KX.uren.ingediend, { duur: duurTekst(taal, KX.uren, ts.billableMinutes), bedrijf: s.company }), KX.uren.melding].join(" ")
      : null;
  // Dit bedrijf vraagt geen inchecken (lib/checkin/vereist.ts) en je bent ook niet ingecheckt: in plaats van "check op tijd in"
  // staat er wat je wel doet, en dat de uren na afloop ingediend worden. Alleen voor wie echt is uitgekozen, tot de klus voorbij is.
  const geenInchecken =
    Boolean(worked && !worked.cancelledAt && ts && !shiftEnded) &&
    zonderInchecken(await incheckenVereist(s.clientTenantId), Boolean(ts?.status === "DRAFT" && ts.actualStart));

  const sp = amsterdamParts(start);
  const dateLabel = `${WD[sp.weekday]} ${sp.day} ${MON[sp.month - 1]}.`;
  const timeLabel = `${hhmm(s.startsAt)} - ${hhmm(s.endsAt)}`;
  const dresscode = s.dresscode?.trim() || null;

  const calendarEvent: CalendarEvent = {
    title: `${s.title} — ${s.company}`,
    startLocal: localStamp(s.startsAt),
    endLocal: localStamp(s.endsAt),
    // buiten Nederland "2000 Antwerpen, België" (lib/geo/vestiging-land.ts); de tekst in de agenda is Nederlands
    location: [s.branch, s.address, postcodePlaats(s, "nl").trim()].filter(Boolean).join(", "),
    description:
      `Je klus via ZekerFlex bij ${s.company}.\n` +
      `Uurtarief ${moneyExact(s.hourlyRateCents)}.\n` +
      (s.skill ? `Functie: ${s.skill}\n` : "") +
      (s.breakMinutes > 0 ? `Pauze: ${s.breakMinutes} minuten\n` : "Geen pauze\n") +
      `Adres: ${s.address}, ${postcodePlaats(s, "nl")}\n\n` +
      (geenInchecken ? AGENDA_ZONDER_INCHECKEN : `Bevestig je komst in de app en check op tijd in op locatie.`),
  };

  return (
    <div className="pb-40">
      {/* Foto, met eronder de rij terug · hartje · ⋯ (zoals in de app van YoungOnes) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cat.photo} alt="" className="h-52 w-full object-cover sm:h-64" />
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2">
        <Link
          href="/dashboard/klussen"
          aria-label={D.back}
          className="grid h-10 w-10 place-items-center rounded-full text-xl text-ink"
        >
          ←
        </Link>
        <div className="flex items-center gap-2">
          {/* het hartje = opdrachtgever als favoriet (melding bij elke nieuwe dienst), met een bevestiging */}
          <FollowEmployerButton variant="hart" tenantId={s.clientTenantId} name={s.clientName || s.branch} initialFollowing={followsClient} />
          {/* ⋯-menu: ook "bedrijf als favoriet", met dezelfde volgactie als het hartje hiernaast (ronde 4) */}
          <ShiftMenu
            employerName={s.branch}
            shiftTitle={s.title}
            favoriet={{ tenantId: s.clientTenantId, volgt: followsClient, aan: R4.klus.favorietAan, uit: R4.klus.favorietUit }}
          />
        </div>
      </div>

      {assigned && (
        <div className="mx-auto max-w-2xl border-b border-hair px-4 py-5">
          {!assigned.replacementRequested && (
            <>
              <h2 className="font-display text-xl font-bold text-ink">{D.yourJob}</h2>
              {/* de annuleringstermijn is voorbij: een duidelijke waarschuwing, geen gewone regel (9 dec 2026) */}
              {cancelPassed ? (
                <p role="note" className="mt-2 rounded-xl border border-warn/30 bg-warn/10 px-3 py-2.5 text-sm font-semibold leading-relaxed text-warn">
                  ⚠️ {D.cancelPassedBody}
                </p>
              ) : (
                <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">{D.yourJobBody(s.company, fmtDay(cancelDeadline))}</p>
              )}
              <p className="mt-3 text-sm font-semibold text-ink">{D.bringId}</p>
            </>
          )}
          <div className={assigned.replacementRequested ? "" : "mt-4"}>
            <ShiftActions
              assignmentId={assigned.assignmentId}
              shiftId={s.id}
              shiftTitle={s.title}
              startsAtISO={start.toISOString()}
              noticeHours={s.annuleerUren}
              uitzend={agencyTerms}
              confirmedAt={assigned.confirmedAt}
              replacementRequested={assigned.replacementRequested}
              replacementRequestId={assigned.replacementRequestId}
              replacementResponseCount={assigned.replacementResponseCount}
              heroPhoto={cat.photo}
              calendar={calendarEvent}
              variant="detail"
            />
          </div>
          {!assigned.replacementRequested && !belgie && (
            <a
              href={agreementHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink underline"
            >
              📄 {s.agreement ? D.viewAgreement : D.viewDraftAgreement}
            </a>
          )}
        </div>
      )}

      {!assigned && nietGekozen && (nietGekozen.status === "declined" || nietGekozen.status === "expired") && (
        <div className="mx-auto max-w-2xl px-4 pt-2 pb-3">
          <NietGekozenBlok workKey={`o:${nietGekozen.id}`} teksten={R2.nietGekozen} zoekLabel={ft.work.findOther} />
        </div>
      )}

      {geenInchecken && (
        <div className="mx-auto max-w-2xl border-b border-hair px-4 py-4">
          <p role="status" className="text-sm font-semibold text-ink">
            {ft.checkinPage.geenInchecken}
          </p>
        </div>
      )}

      {!assigned && showWorkStatus && ts && (
        <div className="mx-auto max-w-2xl border-b border-hair px-4 py-5">
          <WorkStatusHeader
            status={ts.status}
            timesheetId={ts.id}
            payroll={isPayroll}
            advanceNetCents={payrollAdvance?.netCents ?? null}
            submittedText={ingediendTekst}
            aanpassenLabel={ft.ts.aanpassenKnop}
            D={D}
            W={ft.work}
          />
        </div>
      )}

      <div className="mx-auto max-w-2xl px-4 py-5">
        {/* de bedrijfsnaam, niet de vestiging ("Eenmalige locatie — adres"); het adres staat bij de kaart hieronder */}
        <p className="text-sm font-semibold text-brand-600">{s.company}</p>
        <h1 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">{s.title}</h1>

        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-neutralx-500">
          <span>{dateLabel}</span>
          <span className="text-hairstrong">|</span>
          <span>{timeLabel}</span>
          <span className="text-hairstrong">|</span>
          <span>{s.city}</span>
        </p>
        {rest && (
          <p className="mt-3 rounded-xl border border-warn/30 bg-warn/10 px-3 py-2 text-xs leading-relaxed text-warn">
            ⏳ {D.shortRest(`${fmtDay(rest.startsAt)} – ${fmtDay(rest.endsAt)}`)}
          </p>
        )}
        {weekHours > MAX_WEEK_HOURS && (
          <p className="mt-3 rounded-xl border border-warn/30 bg-warn/10 px-3 py-2 text-xs leading-relaxed text-warn">
            📅 {D.longWeek(Math.round(weekHours))}
          </p>
        )}

        {/* chips links (Invalklus, Freelance of Via uitzendbureau), het tarief groot rechts */}
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="flex flex-wrap items-center gap-1.5">
            {s.isReplacement && upcoming && (
              <span className="rounded border border-warn/40 px-2 py-0.5 text-xs font-semibold text-warn">{ft.card.invalklus}</span>
            )}
            {belgie ? (
              <span className="rounded border border-hair px-2 py-0.5 text-xs font-semibold text-neutralx-700">{D.belgieLabel}</span>
            ) : agencyTerms ? (
              // "Uitzenden" in violet, zoals de kolom in het vergelijkblok op Ontdekken (en de lila chip van YoungOnes)
              <span className="rounded border border-violet-300 bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">
                {ft.market.uitzendLabel}
              </span>
            ) : (
              <span className="rounded border border-brand-500/40 px-2 py-0.5 text-xs font-semibold text-brand-600">
                {ft.card.freelance}
              </span>
            )}
          </span>
          <span className="flex items-center gap-2">
            <span className="num font-display text-xl font-bold text-ink">{moneyExact(s.hourlyRateCents)}</span>
            {/* de opbouw van het uurloon volgens de cao van ZekerFlex: niet bij een uitzendpartner (die heeft zijn eigen cao) */}
            {agencyTerms && !partner && !belgie && (
              <UurloonInfo opbouw={uurloonOpbouw({ hourlyRateCents: s.hourlyRateCents, birthDate: fiscal.birthDate, op: start })} />
            )}
            {/* freelance (niet via de loonstrook): wat de klus ongeveer oplevert en dat je zelf je belasting regelt (ronde 4) */}
            {!agencyTerms && !isPayroll && <TariefInfoFreelance totaal={money(s.grossCents)} teksten={R4.klus.tarief} />}
          </span>
        </div>

        {/* de voorwaarden als chips met een pictogram, in de volgorde van de kluspagina van YoungOnes:
            ✌️ ZZP bij de opdrachtgever · 💸 Uitbetaling per klus · 📋 Belasting: zelf · 💰 Tegenbod mogelijk · ⛱️ Vakantiegeld: nee;
            bij een uitzendklus de uitzendvoorwaarden (zelfde teksten als het vergelijkblok op Ontdekken) */}
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={ft.market.typeTitle}>
          {(belgie
            ? [
                `📄 ${belgie.soort === "student" ? D.belgieStudent : belgie.soort === "flexi" ? D.belgieFlexi : D.belgieLabel}`,
                ...D.belgieChips.map((tekst, i) => `${["🤝", "💶", "💸", "📋"][i] ?? "•"} ${metBedrijf(tekst)}`),
              ]
            : partner
            ? D.partnerChips.map((tekst, i) => `${KLUS_TYPE_EMOJI.uitzenden[i] ?? "•"} ${metBureau(tekst)}`)
            : agencyTerms
              ? ft.market.typeUitzend.map((tekst, i) => `${KLUS_TYPE_EMOJI.uitzenden[i] ?? "•"} ${tekst}`)
              : D.chips
          ).map((c) => (
            <li key={c} className="rounded-lg border border-hair bg-paper-soft px-2.5 py-1.5 text-xs font-medium text-neutralx-700">
              {c}
            </li>
          ))}
        </ul>
        {partner && <p className="mt-3 text-sm leading-relaxed text-neutralx-600">{metBureau(D.partnerVia)}</p>}
        {belgie && (
          <p className="mt-3 text-sm leading-relaxed text-neutralx-600">
            {metBedrijf(belgie.soort === "student" ? D.belgieViaStudent : belgie.soort === "flexi" ? D.belgieViaFlexi : D.belgieViaOnbekend)}
          </p>
        )}

        {/* Snelle uitbetaling — alleen als de opdrachtgever het aanbiedt (en niet in de Android-app) */}
        {s.fastPay && !inApp && !agencyTerms && (
          <p className="mt-3 rounded-xl border border-brand-500/30 bg-brand-50 px-3 py-2.5 text-xs text-brand-700">
            <span className="font-semibold">{D.fastPayTitle}</span>{D.fastPayBody}
          </p>
        )}

        {/* Kaart — met een thuisbasis ook de echte route ernaartoe (onze eigen routeplanner, achteraf geladen;
            zonder routeplanner blijft de schatting staan). De thuisbasis gaat niet mee naar de browser. */}
        <div className="mt-5">
          {s.travel ? (
            <KlusRoute
              klusId={s.id}
              lat={s.branchLat}
              lng={s.branchLng}
              label={`${s.address}, ${s.city}`}
              begin={ROUTE_BEGIN[s.travel.fastest.mode]}
            />
          ) : (
            <ShiftMap lat={s.branchLat} lng={s.branchLng} height={180} label={`${s.address}, ${s.city}`} />
          )}
        </div>

        {/* Reistijden vragen een thuisbasis (de postcode van de aanmelding); zeg waarom hier anders niets staat. */}
        {!s.travel && (
          <p className="mt-3 rounded-xl border border-dashed border-hair bg-paper-soft px-4 py-3 text-sm text-neutralx-500">
            {D.homeBefore}{" "}
            <Link href="/dashboard/verificatie" className="font-medium text-brand-600 hover:underline">
              {D.verification}
            </Link>{" "}
            {D.homeAfter}
          </p>
        )}
        {s.travel && (
          <details className="mt-3 rounded-xl border border-hair bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
              <span className="flex items-center gap-3 text-lg">
                {MODE_ORDER.map((m) => (
                  <span key={m} className={m === s.travel!.fastest.mode ? "" : "opacity-40"} title={D.modes[m] ?? s.travel!.byMode[m].label}>
                    {MODE_EMOJI[m]}
                  </span>
                ))}
              </span>
              <span className="text-sm font-semibold text-ink underline decoration-crit/50 decoration-2 underline-offset-4">
                {D.travelTimes}
              </span>
            </summary>
            <ul className="divide-y divide-hair border-t border-hair">
              {MODE_ORDER.map((m) => {
                const e = s.travel!.byMode[m];
                const fast = m === s.travel!.fastest.mode;
                return (
                  <li key={m} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className={fast ? "font-semibold text-brand-700" : "text-neutralx-600"}>{D.modes[m] ?? e.label}</span>
                    <span className="num text-neutralx-500">
                      {D.minutes(e.minutes)} · {e.distanceKm} km
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        )}

        {/* Route plannen (ronde 3): auto, OV, fiets of lopen opent de route in de kaarten-app; alleen met een echte plek.
            Het adres staat voor elke werker op deze pagina, dus de route ook. */}
        {heeftRoutePlek(s.branchLat, s.branchLng) && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-neutralx-500">{R3.route.kop}</p>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {ROUTE_KNOPPEN.map((m) => (
                <a
                  key={m}
                  href={routeLink(s.branchLat, s.branchLng, m)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border border-hairstrong bg-white px-1 py-2 text-center text-[11px] font-semibold leading-tight text-ink hover:border-brand-500"
                >
                  <span aria-hidden className="text-base">
                    {MODE_EMOJI[m]}
                  </span>
                  {R3.route.modi[m]}
                </a>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-neutralx-400">{R3.route.uitleg}</p>
          </div>
        )}

        {/* Rijen met een pictogram: adres · pauze · functie · we zoeken n · kledingvoorschriften · annuleren tot */}
        <dl className="mt-5 space-y-3.5">
          <InfoRow icon="◎">
            {s.address}
            <br />
            {/* buiten Nederland ("BE-2000", lib/geo/vestiging-land.ts): "2000 Antwerpen, België", het land in de taal van de werker */}
            {landVanVestiging(s.postalCode) === "NL" ? <>{s.postalCode} {s.city}</> : plaatsRegel(s, await getLocale())}
          </InfoRow>
          <InfoRow icon="☕">
            {s.breakMinutes > 0 ? D.breakMin(s.breakMinutes) : D.noBreak}
          </InfoRow>
          <InfoRow icon="🏷️">{s.skill ?? ft.cat[cat.key]}</InfoRow>
          <InfoRow icon="👤">
            {s.viaUitzendbureau ? D.lookingForAgency(s.positions) : D.lookingFor(s.positions)}
          </InfoRow>
          {dresscode && <InfoRow icon="👕">{D.dresscodeApply}</InfoRow>}
          <InfoRow icon="⊘">
            {cancelPassed ? D.cancelPassed(fmtDay(cancelDeadline)) : D.cancelUntil(fmtDay(cancelDeadline))}
          </InfoRow>
          {showAgreement && !assigned && !belgie && (
            <div className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 grid h-6 w-6 flex-shrink-0 place-items-center rounded-full border border-hairstrong text-xs text-neutralx-400">
                📄
              </span>
              <div>
                <a
                  href={agreementHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-ink underline"
                >
                  {showRealAgreement ? D.yourAgreement : D.viewDraftAgreement}
                </a>
                {!showRealAgreement && (
                  <p className="mt-0.5 text-xs text-neutralx-500">
                    {D.draftNote}
                  </p>
                )}
              </div>
            </div>
          )}
        </dl>

        {/* benodigde vaardigheden (Shift.vaardigheden): alleen als het bedrijf ze opgaf */}
        {s.vaardigheden.length > 0 && (
          <section className="mt-5">
            <h2 className="text-xs font-semibold text-neutralx-500">{R4.klus.vaardighedenKop}</h2>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {s.vaardigheden.map((v) => (
                <li key={v} className="rounded-full border border-hairstrong bg-white px-2.5 py-1 text-xs font-medium text-ink">
                  {v}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Ook op deze dagen: de andere dagen van dezelfde reeks (zelfde titel, vestiging en begintijd), met je eigen stand */}
        {s.seriesDays.length > 1 && (
          <section className="mt-5">
            <h2 className="text-xs font-semibold text-neutralx-500">{R4.klus.reeks.kop}</h2>
            <ul className="mt-1.5 divide-y divide-hair overflow-hidden rounded-xl border border-hair bg-white">
              {s.seriesDays.map((d) => {
                const deze = d.shiftId === s.id;
                const wanneer = d.startsAt ? fmtDay(new Date(d.startsAt)) : d.date;
                const stand = deze
                  ? R4.klus.reeks.deze
                  : d.mine
                    ? R4.klus.reeks.jouwKlus
                    : d.gereageerd
                      ? R4.klus.reeks.gereageerd
                      : d.seatsFree === 0
                        ? R4.klus.reeks.vol
                        : null;
                const inhoud = (
                  <>
                    <span className="num text-ink">{wanneer}</span>
                    {stand ? (
                      <span className={`text-xs font-semibold ${d.mine ? "text-ok" : d.seatsFree === 0 && !deze && !d.gereageerd ? "text-neutralx-400" : "text-neutralx-600"}`}>{stand}</span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-brand-600">
                        {R4.klus.reeks.reageer} <span aria-hidden>→</span>
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={d.shiftId}>
                    {deze ? (
                      <div aria-current="true" className="flex items-center justify-between gap-3 bg-paper-soft px-4 py-2.5 text-sm">
                        {inhoud}
                      </div>
                    ) : (
                      <Link href={`/dashboard/klussen/${d.shiftId}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-paper-soft">
                        {inhoud}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {showWorkedFigures && ts && (
          <div className="mt-5 divide-y divide-hair overflow-hidden rounded-xl border border-hair">
            <SummaryRow label={D.workedHours} value={D.worked(Math.floor(ts.billableMinutes / 60), ts.billableMinutes % 60)} />
            <SummaryRow label={D.payment} hint={D.exclVat} value={moneyExact(tsGrossCents)} />
            <SummaryRow
              label={isPayroll ? D.payroll : D.paymentTerm}
              value={
                isPayroll
                  ? D.viaPayslip
                  : ts.status === "PAID"
                    ? payoutDays === null
                      ? D.paidOut
                      : payoutDays === 0
                        ? D.sameDay
                        : D.nDays(payoutDays)
                    : ts.status === "APPROVED"
                      ? D.payingNow
                      : D.afterApproval
              }
            />
          </div>
        )}

        {/* de omschrijving met de opmaak die het bedrijf koos (vet, schuin, lijsten), zonder HTML uit de tekst */}
        {s.description && <KlusTekst tekst={s.description} className="mt-6 text-sm leading-relaxed text-neutralx-700" />}

        {/* "Extra informatie" staat nergens meer in de werker-app (10 nov, eigenaar) */}

        {dresscode && (
          <section className="mt-6">
            <h2 className="font-display text-base font-bold text-ink">{D.dresscodeTitle}</h2>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-neutralx-700">{dresscode}</p>
          </section>
        )}

        {/* Certificaten die de klus vraagt (een verplicht certificaat dat je mist, blokkeert het reageren) */}
        {certList.length > 0 && (
          <section className="mt-8 border-t border-hair pt-5">
            <h2 className="font-display text-base font-bold text-ink">{D.needTitle}</h2>
            <div className="mt-3 space-y-2">
              {certList.map((c) => (
                <div
                  key={c.type}
                  className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                    c.have
                      ? "border-ok/30 bg-ok/5"
                      : c.required
                        ? "border-crit/30 bg-crit/5"
                        : "border-hair bg-paper-soft"
                  }`}
                >
                  <span className="mt-0.5">{c.have ? "✅" : c.required ? "⛔" : "📄"}</span>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {c.label}
                      {c.required ? D.required : D.recommended}
                    </p>
                    <p className="text-xs text-neutralx-500">
                      {c.have ? D.haveCert : c.reason}
                    </p>
                    {!c.have && (
                      <p className="mt-1 text-xs font-semibold">
                        <Link href="/dashboard/certificaten" className="text-brand-600 underline">
                          {D.addCert}
                        </Link>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Over de opdrachtgever (21 nov, eigenaar: "je hebt veel weggehaald boven Alle klussen van"): het blok staat er weer altijd,
            zoals bij YoungOnes: beoordelingen (grijze sterren zolang er geen zijn), eigen tekst en website als die er zijn, drie
            regels over hoe het bedrijf werkt, en daaronder Alle klussen van … */}
        <section className="mt-8 border-t border-hair pt-5">
          <h2 className="font-display text-base font-bold text-ink">{D.about(s.company)}</h2>
          {/* de sterren zijn een uitklapper (27 dec, eigenaar): een tik toont wat andere freelancers over dit bedrijf schreven,
              nieuwste eerst, met alleen de voornaam (lib/reviews/voor-werkers.ts). Zonder beoordelingen blijft het een gewone regel. */}
          {beoordelingen.length > 0 ? (
            <details className="mt-1.5">
              <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 text-sm [&::-webkit-details-marker]:hidden">
                <span className="text-amber-500" aria-label={D.reviewStars(Math.round(orgReviews.average))}>
                  {"★★★★★".slice(0, Math.round(orgReviews.average))}
                  <span className="text-neutralx-300">{"★★★★★".slice(Math.round(orgReviews.average))}</span>
                </span>
                <span className="text-neutralx-500">{D.reviews(orgReviews.count)}</span>
                <span className="font-semibold text-brand-600 underline">{D.readReviews}</span>
              </summary>
              <ul className="mt-2 divide-y divide-hair rounded-xl bg-paper-soft">
                {beoordelingen.map((b) => (
                  <li key={b.id} className="px-4 py-3">
                    <p className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-ink">{b.voornaam || D.reviewAnon}</span>
                      <span className="text-neutralx-500">{beoordelingDatum(b.at)}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-amber-500" aria-label={D.reviewStars(b.rating)}>
                      {"★★★★★".slice(0, b.rating)}
                      <span className="text-neutralx-300">{"★★★★★".slice(b.rating)}</span>
                    </p>
                    {b.text && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-neutralx-600">{b.text}</p>}
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <p className="mt-1.5 flex items-center gap-2 text-sm">
              <span className="text-amber-500">
                {"★★★★★".slice(0, Math.round(orgReviews.average))}
                <span className="text-neutralx-300">{"★★★★★".slice(Math.round(orgReviews.average))}</span>
              </span>
              <span className="text-neutralx-500">{D.reviews(orgReviews.count)}</span>
            </p>
          )}
          {/* een lange bedrijfstekst ingekort, met "meer lezen" en "minder" (ronde 4) */}
          {orgExtra.about && <UitklapTekst tekst={orgExtra.about} meer={R4.klus.meer} minder={R4.klus.minder} className="mt-2 text-sm leading-relaxed text-neutralx-600" />}
          {orgExtra.websiteUrl && (
            <a
              href={orgExtra.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 underline"
            >
              {D.website(s.company)}
            </a>
          )}

          <div className="mt-4 divide-y divide-hair rounded-xl bg-paper-soft">
            <StatRow icon="🕐">{statReageert}</StatRow>
            <StatRow icon="🙂">{statKiest}</StatRow>
            <StatRow icon="🐖">{statBetaalt}</StatRow>
          </div>

          <Link
            href={`/dashboard/klussen?employer=${encodeURIComponent(s.company)}`}
            className="mt-4 block rounded-xl border border-hairstrong px-4 py-3 text-center text-sm font-semibold text-ink hover:bg-paper-soft"
          >
            {D.allJobsOf(s.company)}
          </Link>
        </section>

        {/* andere klussen, zoals "Misschien zijn deze klussen ook iets voor jou" bij YoungOnes: vegende kaarten met een foto */}
        {ookVoorJou.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 font-display text-base font-bold text-ink">{D.alsoForYou}</h2>
            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
              {ookVoorJou.map((k) => (
                <Link
                  key={k.id}
                  href={`/dashboard/klussen/${k.id}`}
                  className="w-60 flex-shrink-0 snap-start overflow-hidden rounded-2xl border border-hair bg-white shadow-card"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shiftCategory(k.title, null).photo} alt="" className="h-28 w-full object-cover" />
                  <div className="p-3">
                    <p className="truncate text-xs font-semibold text-brand-600">{k.branch.tenant.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-ink">{k.title}</p>
                    <p className="mt-1 text-[11px] text-neutralx-400">
                      {fmtDay(k.startsAt)} · {k.branch.city}
                    </p>
                    <p className="num mt-1.5 text-sm font-bold text-ink">{moneyExact(k.hourlyRateCents)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 rounded-xl bg-paper-soft p-4 text-xs leading-relaxed text-neutralx-500">{belgie ? D.footerBelgie : agencyTerms ? D.footerAgency : D.footer}</div>

        {/* de chat met de opdrachtgever blijft altijd (eigenaar, 20 nov) */}
        {!settled && (
          <div className="mt-4">
            <MessageEmployerButton shiftId={s.id} label={D.messageEmployer} />
          </div>
        )}
      </div>

      {mijnOpen && (
        <div className="mx-auto max-w-2xl px-4 pt-4 pb-40">
          <MijnReactieKaart
            shiftId={s.id}
            rateCents={mijnOpen.proposedRateCents}
            note={mijnOpen.note}
            bewerkt={Boolean(mijnOpen.bewerkt)}
            teksten={ft.card.mijnReactie}
            intrekRegel={intrekRegel}
            tijdenRegels={mijnTijden ? [vulIn(R5.tijden.regel, { van: mijnTijden.van, tot: mijnTijden.tot }), vulIn(R5.tijden.blijft, { van: hhmm(s.startsAt), tot: hhmm(s.endsAt) })] : null}
          />
        </div>
      )}

      {/* Vaste balk onderaan: tarief + "Verdien ~" links, "Reageer op deze klus" rechts, eronder het aantal reacties */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hair bg-white/95 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl px-4 py-3">
          {settled ? (
            <div>
              <p className="text-center text-xs text-neutralx-500">{D.forQuestions}</p>
              <div className="mt-2">
                <MessageEmployerButton shiftId={s.id} label={D.messageEmployer} className="btn-primary w-full py-2.5 text-sm" />
              </div>
            </div>
          ) : s.myOffer && s.myOffer.status !== "withdrawn" ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="num font-display text-lg font-bold text-ink">{moneyExact(s.hourlyRateCents)}</p>
                <p className="text-[11px] text-neutralx-400">{ft.card.earn(money(s.grossCents))}</p>
              </div>
              {s.myOffer.reserve ? (
                // op de reservebank van het bedrijf (lib/reservebank): neutraal, nog niet ingepland
                <div className="max-w-[15rem] text-right">
                  <span className="pill-neutral">{ft.card.reserveStatus}</span>
                  <p className="mt-1 text-[11px] text-neutralx-500">{ft.card.reserveUitleg}</p>
                </div>
              ) : (
                <span className={s.myOffer.status === "expired" || s.myOffer.status === "declined" ? "pill-neutral" : "pill-warn"}>
                  {D.responseSent} ·{" "}
                  {ft.card.offer[s.myOffer.status === "accepted" || s.myOffer.status === "declined" || s.myOffer.status === "expired" ? s.myOffer.status : "pending"]}
                </span>
              )}
            </div>
          ) : s.isReplacement && upcoming ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="num font-display text-lg font-bold text-ink">{moneyExact(s.hourlyRateCents)}</p>
                <p className="text-[11px] text-neutralx-400">{ft.card.earn(money(s.grossCents))}</p>
              </div>
              <ReplacementTakeoverButton
                shiftId={s.id}
                disabled={applyDisabled}
                notReadyReason={applyBlockReason}
              />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex-shrink-0">
                <p className="num font-display text-lg font-bold text-ink">{moneyExact(s.hourlyRateCents)}</p>
                <p className="text-[11px] text-neutralx-400">{ft.card.earn(money(s.grossCents))}</p>
              </div>
              <ReageerButton
                shiftId={s.id}
                listedRateCents={s.hourlyRateCents}
                clientName={s.clientName || s.branch}
                startTime={hhmm(s.startsAt)}
                endTime={hhmm(s.endsAt)}
                conflict={conflict}
                // bij een uitzendpartner sluit het bureau het contract: geen modelovereenkomst van ZekerFlex om mee in te stemmen
                agreementHref={partner || belgie ? null : agreementHref}
                dresscode={dresscode}
                otherShifts={otherShifts.map((o) => ({
                  id: o.id,
                  title: o.title,
                  startsAt: o.startsAt.toISOString(),
                  hourlyRateCents: o.hourlyRateCents,
                }))}
                disabled={applyDisabled}
                notReadyReason={applyBlockReason}
                blokkade={applyBlokkade}
                full
                fixedRate={agencyTerms}
                startsAtISO={start.toISOString()}
                // het vinkje "als zelfstandige" alleen bij een freelance klus voor een zzp'er (niet bij uitzenden, een uitzendpartner,
                // België of een uitzendkracht)
                zelfstandig={!agencyTerms && !isPayroll}
                extraTeksten={{ intrek: R2.intrek, akkoord: R2.akkoord, tijden: R5.tijden }}
                {...(partner ? { label: D.partnerKnop, toestemming: metBureau(D.partnerToestemming), uitzendBureau: bureau } : { toestemming: D.contactToestemming })}
              />
            </div>
          )}
          {!settled && (
            <p className="mt-2 text-center text-xs text-neutralx-400">
              {D.reactions(reactionCount)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatRow({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 text-sm text-neutralx-600">
      <span className="text-base leading-none">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

function InfoRow({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="mt-0.5 grid h-6 w-6 flex-shrink-0 place-items-center rounded-full border border-hairstrong text-xs text-neutralx-400">
        {icon}
      </span>
      <span className="text-neutralx-700">{children}</span>
    </div>
  );
}

function SummaryRow({ label, hint, value }: { label: string; hint?: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm">
      <span className="text-neutralx-500">
        {label}
        {hint ? <span className="ml-1 text-xs text-neutralx-400">{hint}</span> : null}
      </span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

function WorkStatusHeader({
  status,
  timesheetId,
  payroll = false,
  advanceNetCents = null,
  submittedText = null,
  aanpassenLabel = null,
  D,
  W,
}: {
  status: string;
  timesheetId: string;
  payroll?: boolean;
  advanceNetCents?: number | null;
  /** de concrete ondertitel bij ingediende uren; null = de algemene zin van D */
  submittedText?: string | null;
  /** "Uren aanpassen": ingediende uren mogen nog veranderen, met een reden (lib/timesheets/aanpassing.ts) */
  aanpassenLabel?: string | null;
  D: FreelancerDict["detail"];
  W: FreelancerDict["work"];
}) {
  const advLine =
    payroll && advanceNetCents && advanceNetCents > 0
      ? D.advanceLine(moneyExact(advanceNetCents))
      : payroll
        ? D.payrollLine
        : null;

  if (status === "PAID") {
    return (
      <>
        <h2 className="font-display text-xl font-bold text-ink">
          {payroll ? D.paidPayroll : W.paid}
        </h2>
        {payroll && advLine && (
          <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">{advLine}</p>
        )}
      </>
    );
  }
  if (status === "APPROVED") {
    return (
      <>
        <h2 className="font-display text-xl font-bold text-ink">{W.approved}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">
          {payroll ? advLine : D.approvedFreelance}
        </p>
      </>
    );
  }
  if (status === "SUBMITTED") {
    return (
      <>
        <h2 className="font-display text-xl font-bold text-ink">{W.submitted}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">
          {submittedText ?? (payroll ? D.submittedPayroll : D.submittedFreelance)}
        </p>
        {aanpassenLabel && (
          <Link href={`/dashboard/uren/${timesheetId}`} className="btn-ghost mt-3 inline-flex px-4 py-2 text-sm">
            {aanpassenLabel}
          </Link>
        )}
      </>
    );
  }
  if (status === "DISPUTED") {
    return (
      <>
        <h2 className="font-display text-xl font-bold text-warn">{W.disputed}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">{D.disputedBody}</p>
      </>
    );
  }
  return (
    <>
      <h2 className="font-display text-xl font-bold text-ink">{D.fillTitle}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">{D.fillBody}</p>
      <Link
        href={`/dashboard/uren/${timesheetId}`}
        className="btn-primary mt-3 inline-flex px-4 py-2 text-sm"
      >
        {D.fillButton}
      </Link>
    </>
  );
}
