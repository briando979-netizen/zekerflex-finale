import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { featureEnabled } from "@/lib/flags";
import { getFiscal } from "@/lib/fiscal/store";
import { kvGet } from "@/lib/storage/kv";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { leeftijdOp } from "@/lib/kyc/werkrecht";
import { isUitzendPartnerTenant } from "@/lib/uitzend/partners";
import { geschiktVanafVoor } from "@/lib/jongeren/klus";
import { klasseVan, toetsDienst, type Dienst, type Jongerenklasse } from "@/lib/jongeren/regels";
import { leesOuderToestemming, toestemmingGeldt } from "@/lib/jongeren/ouder-kern";
import { JONGEREN_VLAG, ouderSleutel } from "@/lib/jongeren/vlag";

// ---------------------------------------------------------------------------
// De poort voor jongeren onder de 18 (7 dec 2026). Elke weg die iemand op een dienst zet, roept eisJongerenRegels aan
// vlak vóór de ShiftAssignment wordt gemaakt: zelf reageren, een aanbod aannemen, het bedrijf dat een reactie accepteert,
// de vaste schil, de spoedoproep (allemaal via recordOfferResponse), automatisch inplannen (lib/matching/engine.ts),
// overnemen (lib/replacements/reassign.ts) en het herstel (lib/matching/heal.ts).
//
// Wie 18 of ouder is, of van wie we geen geboortedatum hebben (een ouder account; de aanmelding weigerde altijd al
// iedereen onder de 18), merkt hier niets van. Voor wie jonger is geldt, in deze volgorde:
//   1. de vlag `jongeren-werk` staat aan, anders "vanaf 18 jaar" (zoals het altijd was)
//   2. alleen in loondienst: een klus via een uitzendbureau of van een uitzendpartner, nooit als zzp'er
//   3. onder de 16: een ouder of voogd heeft toestemming gegeven (lib/jongeren/ouder-kern.ts)
//   4. het bedrijf heeft de dienst geschikt verklaard voor die leeftijd (lib/jongeren/klus.ts)
//   5. de uren, tijden, rust en vakantieweken passen binnen de wet (lib/jongeren/regels.ts)
// De leeftijd telt op de dag van de dienst, niet op vandaag. De geboortedatum komt uit de eigen gegevens van de werker;
// de ID-controle vergelijkt die met het document (lib/onboarding/verify.ts) en een mens beoordeelt elke jongere.
// ---------------------------------------------------------------------------

type Db = Prisma.TransactionClient | typeof prisma;

/** De klasse van een werker op een dag; null als we geen geboortedatum hebben. */
export async function jongerenklasseVan(userId: string, op: Date): Promise<Jongerenklasse | null> {
  const fiscal = await getFiscal(userId);
  if (!fiscal.birthDate) return null;
  const leeftijd = leeftijdOp(fiscal.birthDate, amsterdamDayKey(op));
  if (leeftijd === null || leeftijd < 0 || leeftijd > 120) return null;
  return klasseVan(leeftijd);
}

export async function ouderToestemmingGeldt(userId: string): Promise<boolean> {
  return toestemmingGeldt(leesOuderToestemming(await kvGet<unknown>(ouderSleutel(userId)).catch(() => null)));
}

async function leesWie(db: Db, freelancerId: string, shiftId: string) {
  const profiel = await db.freelancerProfile.findUnique({ where: { id: freelancerId }, select: { userId: true } });
  if (!profiel) return null;
  const shift = await db.shift.findUnique({
    where: { id: shiftId },
    select: { id: true, startsAt: true, endsAt: true, breakMinutes: true, viaUitzendbureau: true, branch: { select: { tenantId: true } } },
  });
  if (!shift?.branch) return null;
  return { profiel, shift, klasse: await jongerenklasseVan(profiel.userId, shift.startsAt) };
}

/**
 * Gooit een AppError (412) als deze werker deze dienst vanwege zijn leeftijd niet mag doen. `db` is de lopende transactie
 * waar die er is, zodat de telling van de andere diensten de stand van dat moment ziet.
 */
export async function eisJongerenRegels(db: Db, freelancerId: string, shiftId: string): Promise<void> {
  // Wie is dit en hoe oud is hij op de dag van de dienst. De geboortedatum staat in dezelfde database als de dienst zelf
  // (de KV is een tabel): is die niet te lezen, dan kan er ook niemand worden ingepland. Een leesfout hier laat de
  // gewone foutafhandeling van de aanroeper dus zijn werk doen en maakt van deze poort geen extra storingsbron.
  const wie = await leesWie(db, freelancerId, shiftId).catch(() => null);
  if (!wie) return;
  const { profiel, shift, klasse } = wie;
  if (klasse === null || klasse === "volwassen") return;

  if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) {
    throw AppError.precondition("Werken via ZekerFlex kan vanaf 18 jaar.").metSleutel("apply.jong.vanaf18");
  }
  if (klasse === "te-jong") throw AppError.precondition("Werken via ZekerFlex kan vanaf 13 jaar.").metSleutel("apply.jong.teJong");
  if (!shift.viaUitzendbureau && !(await isUitzendPartnerTenant(shift.branch.tenantId))) {
    throw AppError.precondition("Onder de 18 kun je alleen in loondienst werken, via een uitzendbureau. Deze klus is voor zelfstandigen.").metSleutel("apply.jong.loondienst");
  }
  if (klasse !== "16-17" && !(await ouderToestemmingGeldt(profiel.userId))) {
    throw AppError.precondition("Je ouder of voogd moet eerst toestemming geven. Vraag die aan bij je gegevens.").metSleutel("apply.jong.ouder");
  }

  // de andere diensten van het hele jaar (vakantieweken tellen per jaar) en de vier weken ervoor
  const jaar = Number(amsterdamDayKey(shift.startsAt).slice(0, 4));
  const vanaf = new Date(Math.min(Date.UTC(jaar, 0, 1) - 2 * 86_400_000, shift.startsAt.getTime() - 35 * 86_400_000));
  const tot = new Date(Date.UTC(jaar + 1, 0, 14));
  const rijen = await db.shiftAssignment.findMany({
    where: { freelancerId, cancelledAt: null, shiftId: { not: shiftId }, shift: { startsAt: { gte: vanaf, lt: tot } } },
    select: { shift: { select: { startsAt: true, endsAt: true, breakMinutes: true } } },
  });
  const andere: Dienst[] = rijen.map((r) => ({ start: r.shift.startsAt, eind: r.shift.endsAt, pauzeMinuten: r.shift.breakMinutes }));
  const weigering = toetsDienst(klasse, { start: shift.startsAt, eind: shift.endsAt, pauzeMinuten: shift.breakMinutes }, andere, await geschiktVanafVoor(shiftId));
  if (weigering) throw AppError.precondition(weigering.tekst).metSleutel(weigering.sleutel, weigering.params);
}

/**
 * Welke van deze klussen mag een jongere zien in de klussenlijst (lib/dashboard/marketplace.ts)? Een klus die hij toch
 * niet mag aannemen (niet geschikt verklaard, geen loondienst, verkeerde tijden of te veel uren) staat er niet tussen.
 * null = niet filteren: de werker is 18 of ouder, we kennen zijn geboortedatum niet, of de vlag staat uit (dan weigert
 * het aannemen zelf). De toestemming van de ouder telt hier niet mee: zonder kan hij kijken, niet aannemen.
 */
export async function zichtbareKlussenVoorJongere(userId: string, shiftIds: string[], nu = new Date()): Promise<Set<string> | null> {
  const vandaag = await jongerenklasseVan(userId, nu);
  if (vandaag === null || vandaag === "volwassen") return null;
  if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) return null;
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
  const partner = new Map<string, boolean>();
  const mag = new Set<string>();
  for (const s of shifts) {
    const klasse = await jongerenklasseVan(userId, s.startsAt);
    if (klasse === null || klasse === "volwassen") {
      mag.add(s.id);
      continue;
    }
    if (klasse === "te-jong") continue;
    if (!s.viaUitzendbureau) {
      if (!partner.has(s.branch.tenantId)) partner.set(s.branch.tenantId, await isUitzendPartnerTenant(s.branch.tenantId).catch(() => false));
      if (!partner.get(s.branch.tenantId)) continue;
    }
    const andere: Dienst[] = rijen.filter((r) => r.shiftId !== s.id).map((r) => ({ start: r.shift.startsAt, eind: r.shift.endsAt, pauzeMinuten: r.shift.breakMinutes }));
    if (!toetsDienst(klasse, { start: s.startsAt, eind: s.endsAt, pauzeMinuten: s.breakMinutes }, andere, await geschiktVanafVoor(s.id))) mag.add(s.id);
  }
  return mag;
}
