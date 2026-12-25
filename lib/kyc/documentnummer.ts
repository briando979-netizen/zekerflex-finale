// ---------------------------------------------------------------------------
// Heeft het documentnummer een vorm die bij een paspoort of ID-kaart past? Puur bestand (lib/onboarding/verify.ts).
//
// 25 dec 2026 (eigenaar): paspoorten en ID-kaarten van over de hele wereld tellen mee. Tot dan moest het nummer precies 9
// tekens hebben, de vorm van een Nederlands document. Een Oekraïens paspoort (2 letters en 6 cijfers), en ook een paspoort
// uit bijvoorbeeld Canada, India of Australië, heeft er 8 en ging zo altijd naar een medewerker. Het nummerveld in de
// machineleesbare code (ICAO 9303) is hooguit 9 tekens; de echte controle is het controlecijfer van dat nummer in de code
// (mrzNummerOk in verify.ts), niet de lengte.
// ---------------------------------------------------------------------------

export type DocumentSoort = "PASSPORT" | "ID_CARD" | "DRIVERS_LICENSE";

const VORM: Record<DocumentSoort, RegExp> = {
  PASSPORT: /^[A-Za-z0-9]{6,9}$/,
  ID_CARD: /^[A-Za-z0-9]{6,9}$/,
  // alleen nog voor oude controles: een rijbewijs telt niet meer als ID (15 dec 2026)
  DRIVERS_LICENSE: /^[0-9]{9,10}$/,
};

export function documentNummerVormOk(soort: DocumentSoort, nummer: string): boolean {
  return VORM[soort].test(nummer.trim());
}
