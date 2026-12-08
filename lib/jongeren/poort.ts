import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { featureEnabled } from "@/lib/flags";
import { getFiscal } from "@/lib/fiscal/store";
import { kvGet } from "@/lib/storage/kv";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { leeftijdOp } from "@/lib/kyc/werkrecht";
import { isUitzendPartnerTenant } from "@/lib/uitzend/partners";
import { klusVerklaring } from "@/lib/jongeren/klus";
import { klasseVan, toetsDienst, type Dienst, type GeschiktVanaf, type Jongerenklasse } from "@/lib/jongeren/regels";
import { leesOuderToestemming, toestemmingGeldt } from "@/lib/jongeren/ouder-kern";
import { JONGEREN_VLAG, ouderSleutel } from "@/lib/jongeren/vlag";

// ---------------------------------------------------------------------------
// De poort voor jongeren onder de 18 (7 dec 2026). Elke weg die iemand op een dienst zet, roept eisJongerenRegels aan
// vlak vóór de ShiftAssignment wordt gemaakt: zelf reageren, een aanbod aannemen, het bedrijf dat een reactie accepteert,
// de vaste schil, de spoedoproep (allemaal via recordOfferResponse), automatisch inplannen (lib/matching/engine.ts),
// overnemen (lib/replacements/reassign.ts) en het herstel (lib/matching/heal.ts). Wijzigt het bedrijf later de tijden,
// de pauze of de leeftijd van een klus waar al een jongere op staat, dan toetst jongerenDieNietPassen opnieuw.
//
// Wie 18 of ouder is, of van wie we geen geboortedatum hebben (een ouder account; de aanmelding weigerde altijd al
// iedereen onder de 18), merkt hier niets van. Voor wie jonger is geldt, in deze volgorde:
//   1. de vlag `jongeren-werk` staat aan, anders "vanaf 18 jaar" (zoals het altijd was)
//   2. alleen in loondienst: een klus via een uitzendbureau of van een uitzendpartner, nooit als zzp'er
//   3. onder de 16 (vandaag of op de dag van de dienst): een ouder of voogd heeft toestemming gegeven (ouder-kern.ts)
//   4. het bedrijf heeft de dienst geschikt verklaard voor die leeftijd (lib/jongeren/klus.ts)
//   5. de uren, tijden, rust en vakantieweken passen binnen de wet (lib/jongeren/regels.ts)
// De leeftijd telt op de dag van de dienst. De geboortedatum komt uit de eigen gegevens van de werker; de ID-controle met
// foto's vergelijkt die met het document (lib/onboarding/verify.ts) en een mens beoordeelt elke jongere.
//
// Storingen: staat de vlag aan, dan is een leesfout een weigering (412, "probeer het opnieuw"): liever een keer te veel
// nee dan een jongere zonder controle ingepland. Staat de vlag uit, dan kan niemand onder de 18 zich aanmelden en laat een
// leesfout het inplannen met rust, zoals het altijd ging.
//
// Bekende beperking: de ID-controle via Stripe Identity vergelijkt de geboortedatum niet met het document (de wallet
// en de foto's wel, lib/onboarding/verify.ts). Wie daar een verkeerde datum invult, telt hier als volwassene. Stripe
// Identity staat uit (geen sleutel); zet het niet aan samen met deze vlag zonder die vergelijking toe te voegen.
// ---------------------------------------------------------------------------

type Db = Prisma.TransactionClient | typeof prisma;

function klasseOp(geboortedatum: string | null | undefined, op: Date): Jongerenklasse | null {
  if (!geboortedatum) return null;
  const leeftijd = leeftijdOp(geboortedatum, amsterdamDayKey(op));
  if (leeftijd === null || leeftijd < 0 || leeftijd > 120) return null;
  return klasseVan(leeftijd);
}

/** De klasse van een werker op een dag; null als we geen geboortedatum hebben. */
export async function jongerenklasseVan(userId: string, op: Date): Promise<Jongerenklasse | null> {
  return klasseOp((await getFiscal(userId)).birthDate, op);
}

export async function ouderToestemmingGeldt(userId: string): Promise<boolean> {
  return toestemmingGeldt(leesOuderToestemming(await kvGet<unknown>(ouderSleutel(userId))));
}

interface Tijden {
  startsAt: Date;
  endsAt: Date;
  breakMinutes: number;
}

/** De andere diensten van de werker: het hele jaar van de dienst (vakantieweken tellen per jaar) en de weken eromheen. */
async function andereDiensten(db: Db, freelancerId: string, shiftId: string, start: Date): Promise<Dienst[]> {
  const jaar = Number(amsterdamDayKey(start).slice(0, 4));
  const vanaf = new Date(Math.min(Date.UTC(jaar, 0, 1) - 14 * 86_400_000, start.getTime() - 35 * 86_400_000));
  const tot = new Date(Date.UTC(jaar + 1, 0, 14));
  const rijen = await db.shiftAssignment.findMany({
    where: { freelancerId, cancelledAt: null, shiftId: { not: shiftId }, shift: { startsAt: { gte: vanaf, lt: tot } } },
    select: { shift: { select: { startsAt: true, endsAt: true, breakMinutes: true } } },
  });
  return rijen.map((r) => ({ start: r.shift.startsAt, eind: r.shift.endsAt, pauzeMinuten: r.shift.breakMinutes }));
}

const STORING = () => AppError.precondition("Je leeftijd kon even niet worden gecontroleerd. Probeer het over een minuut opnieuw.").metSleutel("apply.jong.storing");

/**
 * Gooit een AppError (412) als deze werker deze dienst vanwege zijn leeftijd niet mag doen. `db` is de lopende transactie
 * waar die er is, zodat de telling van de andere diensten de stand van dat moment ziet.
 */
export async function eisJongerenRegels(db: Db, freelancerId: string, shiftId: string): Promise<void> {
  const aan = await featureEnabled(JONGEREN_VLAG).catch(() => false);
  let userId: string;
  let geboren: string | null;
  let shift: (Tijden & { viaUitzendbureau: boolean; branch: { tenantId: string } }) | null;
  try {
    const profiel = await db.freelancerProfile.findUnique({ where: { id: freelancerId }, select: { userId: true } });
    if (!profiel) return;
    userId = profiel.userId;
    geboren = (await getFiscal(userId)).birthDate ?? null;
    if (!geboren) return;
    shift = await db.shift.findUnique({
      where: { id: shiftId },
      select: { startsAt: true, endsAt: true, breakMinutes: true, viaUitzendbureau: true, branch: { select: { tenantId: true } } },
    });
    if (!shift?.branch) return;
  } catch {
    if (aan) throw STORING();
    return;
  }
  const klasse = klasseOp(geboren, shift.startsAt);
  if (klasse === null || klasse === "volwassen") return;

  if (!aan) throw AppError.precondition("Werken via ZekerFlex kan vanaf 18 jaar.").metSleutel("apply.jong.vanaf18");
  if (klasse === "te-jong") throw AppError.precondition("Werken via ZekerFlex kan vanaf 13 jaar.").metSleutel("apply.jong.teJong");

  let weigering: ReturnType<typeof toetsDienst>;
  let loondienst: boolean;
  let ouderOk: boolean;
  try {
    loondienst = shift.viaUitzendbureau || (await isUitzendPartnerTenant(shift.branch.tenantId));
    // onder de 16 op de dag van de dienst, of nu nog: dan is de toestemming van een ouder nodig
    const vandaag = klasseOp(geboren, new Date());
    const ouderNodig = klasse !== "16-17" || (vandaag !== null && vandaag !== "16-17" && vandaag !== "volwassen");
    ouderOk = !ouderNodig || (await ouderToestemmingGeldt(userId));
    const andere = await andereDiensten(db, freelancerId, shiftId, shift.startsAt);
    const verklaring = await klusVerklaring(shiftId);
    weigering = toetsDienst(klasse, { start: shift.startsAt, eind: shift.endsAt, pauzeMinuten: shift.breakMinutes }, andere, verklaring.vanaf, verklaring.zondag);
  } catch {
    throw STORING();
  }
  if (!loondienst) {
    throw AppError.precondition("Onder de 18 kun je alleen in loondienst werken, via een uitzendbureau. Deze klus is voor zelfstandigen.").metSleutel("apply.jong.loondienst");
  }
  if (!ouderOk) throw AppError.precondition("Je ouder of voogd moet eerst toestemming geven. Vraag die aan bij je gegevens.").metSleutel("apply.jong.ouder");
  if (weigering) throw AppError.precondition(weigering.tekst).metSleutel(weigering.sleutel, weigering.params);
}

/**
 * Hoeveel al ingeplande jongeren passen niet meer als deze klus andere tijden, een andere pauze of een andere leeftijd
 * krijgt? Het bedrijf mag zo'n wijziging dan niet opslaan (app/werkgever/diensten/[shiftId]/actions.ts en
 * jongeren-actions.ts). 0 als de vlag uit staat of er geen jongere op staat. Een leesfout telt als "past niet".
 */
export async function jongerenDieNietPassen(shiftId: string, nieuw: Tijden, geschikt?: GeschiktVanaf, zondag?: boolean): Promise<number> {
  if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) return 0;
  const rijen = await prisma.shiftAssignment.findMany({ where: { shiftId, cancelledAt: null }, select: { freelancerId: true, freelancer: { select: { userId: true } } } });
  if (rijen.length === 0) return 0;
  const bewaard = await klusVerklaring(shiftId);
  const vanaf = geschikt === undefined ? bewaard.vanaf : geschikt;
  const zondagMag = zondag === undefined ? bewaard.zondag : zondag;
  let n = 0;
  for (const r of rijen) {
    try {
      const klasse = klasseOp((await getFiscal(r.freelancer.userId)).birthDate, nieuw.startsAt);
      if (klasse === null || klasse === "volwassen") continue;
      const andere = await andereDiensten(prisma, r.freelancerId, shiftId, nieuw.startsAt);
      if (toetsDienst(klasse, { start: nieuw.startsAt, eind: nieuw.endsAt, pauzeMinuten: nieuw.breakMinutes }, andere, vanaf, zondagMag)) n += 1;
    } catch {
      n += 1;
    }
  }
  return n;
}

/**
 * Welke van deze klussen mag een jongere zien in de klussenlijst (lib/dashboard/marketplace.ts)? Een klus die hij toch
 * niet mag aannemen (niet geschikt verklaard, geen loondienst, verkeerde tijden of te veel uren) staat er niet tussen.
 * null = niet filteren: de werker is 18 of ouder, we kennen zijn geboortedatum niet, of de vlag staat uit (dan weigert
 * het aannemen zelf). De toestemming van de ouder telt hier niet mee: zonder kan hij kijken, niet aannemen.
 */
export async function zichtbareKlussenVoorJongere(userId: string, shiftIds: string[], nu = new Date()): Promise<Set<string> | null> {
  if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) return null;
  const geboren = (await getFiscal(userId)).birthDate ?? null;
  const vandaag = klasseOp(geboren, nu);
  if (vandaag === null || vandaag === "volwassen") return null;
  if (shiftIds.length === 0) return new Set();
  const profiel = await prisma.freelancerProfile.findUnique({ where: { userId }, select: { id: true } });
  const [shifts, rijen] = await Promise.all([
    prisma.shift.findMany({
      where: { id: { in: shiftIds } },
      select: { id: true, startsAt: true, endsAt: true, breakMinutes: true, viaUitzendbureau: true, branch: { select: { tenantId: true } } },
    }),
    profiel
      ? prisma.shiftAssignment.findMany({
          where: { freelancerId: profiel.id, cancelledAt: null, shift: { startsAt: { gte: new Date(nu.getTime() - 400 * 86_400_000) } } },
          select: { shiftId: true, shift: { select: { startsAt: true, endsAt: true, breakMinutes: true } } },
        })
      : Promise.resolve([]),
  ]);
  // eerst de goedkope afvallers (geen loondienst), dan pas per overgebleven klus de verklaring van het bedrijf ophalen
  const partner = new Map<string, boolean>();
  for (const t of new Set(shifts.filter((s) => !s.viaUitzendbureau).map((s) => s.branch.tenantId))) {
    partner.set(t, await isUitzendPartnerTenant(t).catch(() => false));
  }
  const kandidaten = shifts.filter((s) => s.viaUitzendbureau || partner.get(s.branch.tenantId));
  const geschikt = new Map(await Promise.all(kandidaten.map(async (s) => [s.id, await klusVerklaring(s.id)] as const)));
  const mag = new Set<string>();
  for (const s of shifts) {
    const klasse = klasseOp(geboren, s.startsAt);
    if (klasse === "volwassen") mag.add(s.id);
    if (klasse === null || klasse === "volwassen" || klasse === "te-jong" || !geschikt.has(s.id)) continue;
    const andere: Dienst[] = rijen.filter((r) => r.shiftId !== s.id).map((r) => ({ start: r.shift.startsAt, eind: r.shift.endsAt, pauzeMinuten: r.shift.breakMinutes }));
    const v = geschikt.get(s.id);
    if (!toetsDienst(klasse, { start: s.startsAt, eind: s.endsAt, pauzeMinuten: s.breakMinutes }, andere, v?.vanaf ?? null, v?.zondag === true)) mag.add(s.id);
  }
  return mag;
}
