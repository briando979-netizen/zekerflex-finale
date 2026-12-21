// ---------------------------------------------------------------------------
// Geen werker gevonden bij de eerste klus: het bedrijf krijgt een tegoed (21 dec 2026, eigenaar: "geen werker, geld terug").
// De kern: puur, zonder prisma of kv; alles komt via `GeenWerkerAfhankelijkheden` (zoals lib/shifts/verlopen.ts).
//
// Het is een TEGOED, geen uitbetaling: er is geen bankspoor naar een bedrijf (lib/billing/credits.ts). Het tegoed gaat
// van de eerstvolgende factuur voor platformkosten af. Zo heeft een nepbedrijf er niets aan: het levert pas iets op
// voor wie ZekerFlex daarna echt gebruikt.
//
// Wanneer (alles moet kloppen):
//   - de vlag "geen-werker-tegoed" staat aan (standaard uit: dan telt hij alleen en bewaart hij de stand in KV);
//   - het bedrijf is gecontroleerd en is geen eigen test of intern adres;
//   - het is de allereerste klus van het bedrijf, hij stond openbaar en is niet geannuleerd of een concept;
//   - hij is minstens 24 uur voor het begin geplaatst (een klus van tien minuten vooraf kan niemand vullen);
//   - hij is voorbij (eindtijd ruim verstreken) en hooguit 14 dagen oud;
//   - er heeft nooit iemand op gestaan en geen werker heeft ja gezegd (anders koos het bedrijf zelf niemand);
//   - het bedrijf kreeg dit tegoed nog niet eerder: één keer per bedrijf.
// ---------------------------------------------------------------------------

export const GEEN_WERKER_VLAG = "geen-werker-tegoed";
/** Het tegoed in centen: € 50. */
export const GEEN_WERKER_TEGOED_CENTS = 5_000;
/** Zo begint `TenantCredit.sourceClaimId` voor dit tegoed; lib/billing/credits.ts kiest er de factuurregel op. */
export const GEEN_WERKER_BRON = "geen-werker:";
/** De laatste stand (droog of echt): alleen aantallen, geen klus- of bedrijfsgegevens. */
export const KV_GEEN_WERKER_METING = "meting:geen-werker-tegoed";
/** Eén keer per bedrijf: deze sleutel bestaat zodra het tegoed is geboekt. */
export const kvGeenWerkerGegeven = (tenantId: string): string => `geen-werker-tegoed:${tenantId}`;

/** Een klus telt pas zo lang na zijn eindtijd als voorbij (gelijk aan lib/shifts/verlopen.ts). */
export const MARGE_UREN = 2;
/** Ouder dan dit na de eindtijd: geen tegoed meer (geen terugwerkende kracht voor oude klussen). */
export const MAX_DAGEN_TERUG = 14;
/** Zo lang voor het begin moet de klus geplaatst zijn. */
export const MIN_VOORAF_UREN = 24;
/** Statussen van een klus die echt open heeft gestaan. DRAFT, CANCELLED en COMPLETED vallen af. */
export const HEEFT_OPENGESTAAN = ["OPEN", "MATCHING", "PARTIALLY_FILLED"] as const;

export interface KlusFeit {
  id: string;
  titel: string;
  tenantId: string;
  createdAt: Date;
  startsAt: Date;
  endsAt: Date;
  status: string;
  /** true = stond op de openbare klussenlijst (niet alleen voor een eigen groep) */
  openbaar: boolean;
  /** alle inschrijvingen ooit, ook de afgezegde */
  inschrijvingen: number;
  /** werkers die ja zeiden op een aanbod of zelf reageerden */
  jaGezegd: number;
}

export type Afwijzing =
  | "niet-voorbij"
  | "te-oud"
  | "niet-open-geweest"
  | "niet-openbaar"
  | "te-laat-geplaatst"
  | "er-was-iemand";

/** De regels die alleen van de klus zelf afhangen. `null` = de klus komt in aanmerking. */
export function klusAfwijzing(k: KlusFeit, nu: Date): Afwijzing | null {
  const voorbij = nu.getTime() - k.endsAt.getTime();
  if (voorbij < MARGE_UREN * 3_600_000) return "niet-voorbij";
  if (voorbij > MAX_DAGEN_TERUG * 86_400_000) return "te-oud";
  if (!(HEEFT_OPENGESTAAN as readonly string[]).includes(k.status)) return "niet-open-geweest";
  if (!k.openbaar) return "niet-openbaar";
  if (k.startsAt.getTime() - k.createdAt.getTime() < MIN_VOORAF_UREN * 3_600_000) return "te-laat-geplaatst";
  if (k.inschrijvingen > 0 || k.jaGezegd > 0) return "er-was-iemand";
  return null;
}

export interface GeenWerkerMeting {
  at: string;
  /** true = de vlag stond uit: alleen geteld, niets geboekt */
  droog: boolean;
  /** eerste klussen van een bedrijf die in het venster voorbij zijn */
  bekeken: number;
  /** zoveel daarvan voldoen aan alle regels (in de droge stand: zoveel tegoeden zouden er komen) */
  inAanmerking: number;
  /** zoveel tegoeden zijn er echt geboekt */
  geboekt: number;
}

export interface GeenWerkerAfhankelijkheden {
  aan(): Promise<boolean>;
  /** De allereerste klus van elk bedrijf, voor zover die in het venster (eindtijd tussen `van` en `tot`) voorbij is. */
  eersteKlussen(van: Date, tot: Date): Promise<KlusFeit[]>;
  /** gecontroleerd bedrijf, geen eigen test, geen intern adres */
  bedrijfTelt(tenantId: string): Promise<boolean>;
  alGegeven(tenantId: string): Promise<boolean>;
  /** boekt het tegoed, zet de sleutel "al gegeven" en meldt het aan het bedrijf en aan Beheer; false = een ander was eerder */
  boek(klus: KlusFeit, cents: number): Promise<boolean>;
  bewaar(meting: GeenWerkerMeting): Promise<void>;
}

export async function rondGeenWerkerTegoed(d: GeenWerkerAfhankelijkheden, nu: Date = new Date()): Promise<GeenWerkerMeting> {
  const aan = await d.aan();
  const van = new Date(nu.getTime() - MAX_DAGEN_TERUG * 86_400_000);
  const tot = new Date(nu.getTime() - MARGE_UREN * 3_600_000);
  const klussen = await d.eersteKlussen(van, tot);
  let inAanmerking = 0;
  let geboekt = 0;
  for (const klus of klussen) {
    if (klusAfwijzing(klus, nu) !== null) continue;
    if (!(await d.bedrijfTelt(klus.tenantId))) continue;
    if (await d.alGegeven(klus.tenantId)) continue;
    inAanmerking += 1;
    if (!aan) continue;
    if (await d.boek(klus, GEEN_WERKER_TEGOED_CENTS)) geboekt += 1;
  }
  const meting: GeenWerkerMeting = { at: nu.toISOString(), droog: !aan, bekeken: klussen.length, inAanmerking, geboekt };
  await d.bewaar(meting);
  return meting;
}

/** De regel op de factuur waar tegoeden vanaf gaan (lib/billing/credits.ts): per soort tegoed een eigen, eerlijke tekst. */
export function verrekenTekst(bronnen: readonly string[]): string {
  const geenWerker = bronnen.some((b) => b.startsWith(GEEN_WERKER_BRON));
  const annulering = bronnen.some((b) => !b.startsWith(GEEN_WERKER_BRON));
  if (geenWerker && annulering) return "Verrekening tegoed: geen werker gevonden bij je eerste klus, en eerdere annuleringsvergoeding (geen btw)";
  if (geenWerker) return "Verrekening tegoed: geen werker gevonden bij je eerste klus (geen btw)";
  return "Verrekening eerdere annuleringsvergoeding (geen btw)";
}
