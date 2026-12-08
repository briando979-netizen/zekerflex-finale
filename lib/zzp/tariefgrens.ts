// ---------------------------------------------------------------------------
// De tariefgrens voor zzp-klussen (8 dec 2026, besluit eigenaar: "go").
//
// Achtergrond: onder een bepaald uurtarief mag een zzp'er zich erop beroepen dat hij eigenlijk werknemer is (rechtsvermoeden
// van een arbeidsovereenkomst, art. 7:610aa BW, volgens de vakpers in werking op 31 december 2026). Het gerechtshof Amsterdam
// zag Temper op 16 juni 2026 als uitzendbureau. Daarom plaatst een gewoon bedrijf in Nederland geen zzp-klus meer onder die
// grens: zulk werk hoort in loondienst, via een uitzendpartner (lib/uitzend/partners-kern.ts).
//
// Wat hier NIET onder valt: klussen van een uitzendpartner (het bureau is de werkgever, het uurbedrag is daar loon) en
// klussen op een Belgische werklocatie (eigen regels, lib/belgie/lonen.ts).
//
// Het bedrag: 38 euro per uur in 2026. Het bedrag voor 2027 was op 8 dec 2026 nog niet officieel (verwacht rond 39 euro):
// zet het in GRENZEN zodra het is bekendgemaakt. Puur bestand, zonder prisma of kv: ook in de browser te gebruiken.
// ---------------------------------------------------------------------------

/** De schakelaar (lib/flags). Standaard aan. */
export const ZZP_TARIEFGRENS_VLAG = "zzp-tariefgrens";

/** Vanaf welke dag (Nederlandse kalenderdag, jjjj-mm-dd) welk bedrag geldt; oplopend op datum. */
export const GRENZEN: readonly { vanaf: string; cents: number }[] = [{ vanaf: "2026-01-01", cents: 3800 }];

/** De grens die geldt op deze dag (jjjj-mm-dd). Vóór de eerste regel geldt de eerste regel. */
export function tariefgrensCents(dag: string): number {
  let cents = GRENZEN[0]!.cents;
  for (const g of GRENZEN) if (g.vanaf <= dag) cents = g.cents;
  return cents;
}

export interface ZzpKlus {
  /** staat de schakelaar aan */
  aan: boolean;
  /** klus van een uitzendpartner: het bureau is de werkgever */
  viaUitzendbureau: boolean;
  /** werklocatie in België */
  belgisch: boolean;
  /** het gewone minimum uurtarief van het platform */
  basisCents: number;
  /** de dag van de klus, jjjj-mm-dd */
  dag: string;
}

/** Het laagste uurtarief waarvoor deze klus geplaatst of afgesproken mag worden. */
export function zzpMinimumCents(k: ZzpKlus): number {
  if (!k.aan || k.viaUitzendbureau || k.belgisch) return k.basisCents;
  return Math.max(k.basisCents, tariefgrensCents(k.dag));
}

/** Valt deze klus onder de tariefgrens, en ligt dit uurtarief eronder? */
export function onderTariefgrens(k: ZzpKlus, uurCents: number): boolean {
  if (!k.aan || k.viaUitzendbureau || k.belgisch) return false;
  return uurCents < tariefgrensCents(k.dag);
}

const euro = (cents: number) => `€ ${(cents / 100).toFixed(2).replace(".", ",")}`;

/** De melding voor het bedrijf als het tarief onder de grens ligt. */
export function tariefgrensTekst(grensCents: number): string {
  return `Een klus voor een zzp'er kan vanaf ${euro(grensCents)} per uur. Onder dat tarief hoort het werk in loondienst, via een uitzendbureau. Neem contact met ons op via zekerflex.com/contact, dan helpen we je verder.`;
}
