// ---------------------------------------------------------------------------
// Het uurtarief van een klus (26 dec 2026, eigenaar: "werkgever kiest zelf, ook als het eronder is", en daarna over het
// minimum van € 16,50: "ja zeker", weg). ZekerFlex legt geen minimumtarief meer op en noemt er ook geen op de site. Wat blijft:
// - een ondergrens tegen typfouten ("1,65" in plaats van "16,50"), dezelfde als bij het tegenbod van een werker;
// - bij een uitzendklus het wettelijk minimumloon: daar is het uitzendbureau de werkgever en het uurbedrag loon
//   (lib/zzp/tariefgrens.ts zzpOndergrens);
// - in België de Belgische regels (lib/belgie/lonen.ts).
// Minder sturing op het tarief door het platform is ook juridisch beter: het hof woog bij Temper (16 juni 2026) mee dat het
// platform de tarieven beinvloedde. Puur bestand, zonder prisma of kv: ook in de formulieren in de browser te gebruiken.
// ---------------------------------------------------------------------------

/** De ondergrens tegen typfouten, geen minimum dat we noemen. De standaard van env MIN_SHIFT_RATE_CENTS (lib/env.ts). */
export const UURTARIEF_VLOER_CENTS = 1000;

/** Waar een formulier zonder sjabloon mee begint: een voorstel dat het bedrijf zelf verandert, geen minimum. */
export const START_UURTARIEF_CENTS = 1650;

/**
 * Het wettelijk minimumloon per uur voor 21 jaar en ouder, vanaf welke dag (jjjj-mm-dd); oplopend op datum
 * (rijksoverheid.nl: 14,99 per 1 juli 2026, 15,29 per 1 januari 2027). Een nieuw bedrag: een regel met een latere "vanaf".
 */
export const MINIMUMLOON: readonly { vanaf: string; cents: number }[] = [
  { vanaf: "2026-07-01", cents: 1499 },
  { vanaf: "2027-01-01", cents: 1529 },
];

/** Het wettelijk minimumloon op deze dag (jjjj-mm-dd). Vóór de eerste regel geldt de eerste regel. */
export function minimumloonCents(dag: string): number {
  let cents = MINIMUMLOON[0]!.cents;
  for (const r of MINIMUMLOON) if (r.vanaf <= dag) cents = r.cents;
  return cents;
}

/**
 * Noemt een formulier dit minimum onder het tariefveld? Alleen als het een echt minimum is (het minimumloon bij een uitzendklus,
 * België, of dat van de sector), niet de ondergrens tegen typfouten: die verschijnt pas als iemand eronder zit.
 */
export function minimumNoemen(minCents: number): boolean {
  return minCents > UURTARIEF_VLOER_CENTS;
}

/** Het tarief waarmee een formulier begint: het voorstel, of het minimum als dat hoger is. */
export function startTariefCents(minCents: number): number {
  return Math.max(minCents, START_UURTARIEF_CENTS);
}
