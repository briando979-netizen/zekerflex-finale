// ---------------------------------------------------------------------------
// De gelijkenis tussen de pasfoto en de selfie als gemiddelde over meerdere bewerkingen van hetzelfde gezicht (17 dec 2026,
// eigenaar: "maak de gezichtsvergelijking zelf beter, niet alleen de drempels"). Puur bestand: alleen getallen, zonder modellen.
//
// Eén selfie tegen één pasfoto met één uitlijning is een toevallig getal: de vijf punten (ogen, neus, mond) van een pasfoto
// van 50 pixels liggen een paar pixels ernaast, een kant van het gezicht is donkerder. Van elk gezicht worden daarom vier
// kenmerken gemaakt (gewone uitlijning, uitlijning op een ruime uitsnede, elk met en zonder belichting en contrast gelijk
// getrokken) en gemiddeld tot één sjabloon per kant; de score is de cosinus van de twee sjablonen.
//
// Waarom een gemiddelde en niet "de beste van alle vergelijkingen": gemeten op de echte controles van 17 dec 2026 (op de
// server, alleen getallen; 110 controles van 106 personen, 11.978 paren van een pasfoto met de selfie van een ander):
//  - de oude score (één uitlijning): 89 van 110 echte paren boven 42% en 104 boven 36,3%; van de vreemde paren haalde
//    0,025% de 42% en 0,24% de 36,3%;
//  - het sjabloon van vier: 94 van 110 boven 42% en 105 boven 36,3%, bij dezelfde kans op een vreemd gezicht (de drempels die
//    daarvoor nodig zijn, 41,8% en 36,8%, liggen op de bestaande 42% en 36,3%);
//  - "de beste van alle varianten, pasfoto's en selfies" geeft hogere scores, maar de vreemde paren stijgen net zo hard
//    (de hoogste vreemde score 51% in plaats van 43%): bij dezelfde kans op een vreemd gezicht kwamen er dan niet meer echte
//    paren door;
//  - de tweede selfie erbij (als sjabloon, of als beste) voegde bij dezelfde kans op een vreemd gezicht niets toe (93 tot 95
//    van 110, bij drempels van 45% en 38,4%); daarom telt de tweede selfie niet mee in de score, maar staat zijn score wel
//    bij de controle (voor de beoordelaar).
// De drempels van GEZICHT_DREMPEL blijven dus gelijk. De kans dat een willekeurige vreemde boven de 36,3% komt is bij deze
// meting 0,24% en boven 42% 0,025%: zie het verslag, en de vlag id-gezicht-twijfelband.
// ---------------------------------------------------------------------------

/** Eén gezicht in één variant ("basis", "basis+gelijk", "verfijnd", "verfijnd+gelijk"). */
export interface Kenmerk {
  variant: string;
  vector: ArrayLike<number>;
}

function lengte(v: ArrayLike<number>): number {
  let som = 0;
  for (let i = 0; i < v.length; i++) som += (v[i] ?? 0) ** 2;
  return Math.sqrt(som);
}

/** Het gemiddelde van de kenmerken, elk eerst op lengte 1 gebracht; `null` bij geen enkel bruikbaar kenmerk. */
export function maakSjabloon(kenmerken: readonly Kenmerk[]): Float32Array | null {
  const bruikbaar = kenmerken.filter((k) => k.vector.length > 0 && lengte(k.vector) > 0);
  const eerste = bruikbaar[0];
  if (!eerste) return null;
  const uit = new Float32Array(eerste.vector.length);
  for (const k of bruikbaar) {
    const l = lengte(k.vector);
    for (let i = 0; i < uit.length; i++) uit[i] = (uit[i] ?? 0) + (k.vector[i] ?? 0) / l;
  }
  return uit;
}

/** Cosinus van twee sjablonen, tussen −1 en 1. */
export function cosinusVan(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let punt = 0;
  for (let i = 0; i < n; i++) punt += (a[i] ?? 0) * (b[i] ?? 0);
  const noemer = lengte(a) * lengte(b);
  return noemer > 0 ? punt / noemer : 0;
}

/**
 * De score van een pasfoto (of pasfoto plus chipfoto) tegen een selfie: de cosinus van de sjablonen. `null` als een kant geen
 * enkel bruikbaar kenmerk heeft.
 */
export function sjabloonScore(referentie: readonly Kenmerk[], selfie: readonly Kenmerk[]): number | null {
  const r = maakSjabloon(referentie);
  const s = maakSjabloon(selfie);
  return r && s ? cosinusVan(r, s) : null;
}

/** De score zoals die tot 17 dec 2026 werd bepaald (alleen de gewone uitlijning), om de verbetering te kunnen meten. */
export function basisScore(referentie: readonly Kenmerk[], selfie: readonly Kenmerk[]): number | null {
  const r = referentie.find((k) => k.variant === "basis");
  const s = selfie.find((k) => k.variant === "basis");
  return r && s ? cosinusVan(r.vector, s.vector) : null;
}
