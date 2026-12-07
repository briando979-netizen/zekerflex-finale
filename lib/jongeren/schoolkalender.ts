// ---------------------------------------------------------------------------
// Schoolvakanties voor de regels voor jongeren (lib/jongeren/regels.ts), 7 dec 2026.
//
// De wet maakt verschil tussen een schooldag, een vrije dag en een vakantieweek. Nederland heeft drie regio's (noord,
// midden, zuid) met eigen data, en een school mag van het advies afwijken. Wij weten niet op welke school een jongere zit.
// Daarom staan hier alleen de dagen waarop ALLE drie de regio's vrij zijn (de doorsnede van de adviesdata van de
// Rijksoverheid). Alles daarbuiten telt als schoolweek. Dat is altijd de strenge kant: een jongere mag hierdoor soms
// minder dan de wet toelaat, nooit meer.
//
// Bron: rijksoverheid.nl, "Overzicht schoolvakanties 2026-2027" en de pagina "Kerstvakantie 2027" (gelezen 7 dec 2026).
//   herfst 2026    noord 10–18 okt, midden en zuid 17–25 okt   → geen gezamenlijke week
//   kerst 2026     19 dec – 3 jan (alle regio's)
//   voorjaar 2027  noord en midden 20–28 feb, zuid 13–21 feb   → geen gezamenlijke week
//   mei 2027       24 apr – 2 mei (alle regio's)
//   zomer 2027     noord 10 jul – 22 aug, midden 17 jul – 29 aug, zuid 24 jul – 5 sep → 24 jul – 22 aug
//   kerst 2027     25 dec – 9 jan (alle regio's)
// Na de laatste regel is er geen vakantie bekend en telt elke week als schoolweek: vul de lijst elk jaar aan.
// Puur: los te testen in tests/jongeren-regels.test.ts.
// ---------------------------------------------------------------------------

/** Eerste en laatste vrije dag (yyyy-mm-dd, allebei meegeteld). */
export const GEZAMENLIJKE_VAKANTIES: ReadonlyArray<readonly [string, string]> = [
  ["2026-12-19", "2027-01-03"],
  ["2027-04-24", "2027-05-02"],
  ["2027-07-24", "2027-08-22"],
  ["2027-12-25", "2028-01-09"],
];

/** Valt deze dag (yyyy-mm-dd) in een vakantie die in heel Nederland geldt? */
export function isVakantiedag(dag: string): boolean {
  return GEZAMENLIJKE_VAKANTIES.some(([van, tot]) => dag >= van && dag <= tot);
}

function plusDagen(dag: string, n: number): string {
  const [j, m, d] = dag.split("-").map(Number);
  return new Date(Date.UTC(j ?? 1970, (m ?? 1) - 1, (d ?? 1) + n)).toISOString().slice(0, 10);
}

/** 0 = zondag … 6 = zaterdag, van een kalenderdag (yyyy-mm-dd). */
export function weekdagVan(dag: string): number {
  const [j, m, d] = dag.split("-").map(Number);
  return new Date(Date.UTC(j ?? 1970, (m ?? 1) - 1, d ?? 1)).getUTCDay();
}

/** De maandag (yyyy-mm-dd) van de week waarin deze dag valt; een week loopt van maandag tot en met zondag. */
export function maandagVan(dag: string): string {
  const w = weekdagVan(dag);
  return plusDagen(dag, w === 0 ? -6 : 1 - w);
}

/** Een vakantieweek: maandag tot en met vrijdag zijn alle vijf vrij. `maandag` = de maandag van die week. */
export function isVakantieweek(maandag: string): boolean {
  for (let i = 0; i < 5; i++) if (!isVakantiedag(plusDagen(maandag, i))) return false;
  return true;
}

/** Een schooldag: maandag tot en met vrijdag buiten de vakanties. Een feestdag telt hier als schooldag (de strenge kant). */
export function isSchooldag(dag: string): boolean {
  const w = weekdagVan(dag);
  return w >= 1 && w <= 5 && !isVakantiedag(dag);
}

export { plusDagen };
