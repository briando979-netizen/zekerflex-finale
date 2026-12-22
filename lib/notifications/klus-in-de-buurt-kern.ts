// ---------------------------------------------------------------------------
// Klus in de buurt per mail (22 dec 2026): wie krijgt het bericht? Puur (geen prisma, geen netwerk), zodat de keuze
// te testen is. De server-kant staat in lib/notifications/klus-in-de-buurt.ts.
//
// Waarom: bij een nieuwe klus stuurt de matching alleen een voorstel aan werkers met een gecontroleerd KVK- én
// btw-nummer (lib/matching/geschikt.ts). Een zzp'er of flexwerker met proefklussen over mag wel zelf reageren
// (lib/fiscal/eligibility.ts), maar hoorde niets van de klus. Op 22 dec waren er 133 werkers klaar en hadden er 32
// meldingen aan: de eerste klus van een bedrijf bleef zo ongezien.
// ---------------------------------------------------------------------------

/** Zo ver van huis (hemelsbreed) krijgt een werker nog bericht. */
export const BUURT_STRAAL_KM = 25;

/** Hoogstens zoveel werkers per klus: de dichtstbijzijnde eerst. */
export const BUURT_MAX_ONTVANGERS = 40;

export interface BuurtKandidaat {
  userId: string;
  freelancerId: string;
  km: number;
}

/** De dichtstbijzijnde werkers binnen de straal, zonder wie het bedrijf blokkeerde. Een onleesbare afstand telt niet mee. */
export function kiesBuurtOntvangers(
  kandidaten: readonly BuurtKandidaat[],
  geblokkeerd: ReadonlySet<string>,
  straalKm: number = BUURT_STRAAL_KM,
  max: number = BUURT_MAX_ONTVANGERS,
): BuurtKandidaat[] {
  return kandidaten
    .filter((k) => Number.isFinite(k.km) && k.km >= 0 && k.km <= straalKm && !geblokkeerd.has(k.userId))
    .sort((a, b) => a.km - b.km)
    .slice(0, Math.max(0, max));
}
