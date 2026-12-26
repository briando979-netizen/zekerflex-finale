// ---------------------------------------------------------------------------
// Het pijltje "naar boven" op de openbare site (components/marketing/NaarBoven.tsx, 26 dec 2026, eigenaar: "als je beneden
// de pagina bent komt er een pijltje vanzelf in beeld om weer boven naar de pagina te gaan"). Puur: de browser en de tests
// lezen het.
// ---------------------------------------------------------------------------

/** Na hoeveel schermhoogtes naar beneden het pijltje verschijnt: op een korte pagina is het dus nooit nodig. */
export const NAAR_BOVEN_NA_SCHERMEN = 1.5;

/** Laat het pijltje zien? Pas als de bezoeker anderhalve schermhoogte (of meer) naar beneden is gescrold. */
export function toonNaarBoven(scrollTop: number, vensterHoogte: number): boolean {
  if (!(vensterHoogte > 0)) return false;
  return scrollTop > vensterHoogte * NAAR_BOVEN_NA_SCHERMEN;
}
