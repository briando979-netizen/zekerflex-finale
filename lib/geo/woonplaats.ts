import { zoekPlekken } from "@/lib/geo/pdok";
import { calculateDistance } from "@/lib/geo/postcode-coords";

// De woonplaats en de afstand tot de klus bij een reactie (werkgever → klus → reacties, 29 nov: de eigenaar wilde
// "de locatie zien zoals bij YoungOnes"). Alleen de plaatsnaam en hele kilometers: nooit straat, huisnummer of de
// volledige postcode. Naar PDOK gaan alleen de vier cijfers (lib/geo/pdok.ts onthoudt het antwoord een dag).

/** Na zoveel ms zonder antwoord van PDOK toont de rij de afstand zonder plaatsnaam: de pagina wacht nooit langer. */
const WACHT_MS = 1_500;

/** De vier cijfers van een Nederlandse postcode, of null (buitenland "DE-…", leeg of onzin). */
export function pc4Van(postcode: string | null | undefined): string | null {
  const p = postcode?.replace(/\s/g, "").toUpperCase() ?? "";
  return /^[1-9]\d{3}([A-Z]{2})?$/.test(p) ? p.slice(0, 4) : null;
}

/**
 * Hemelsbrede afstand in hele kilometers tussen thuis en de klus, of null als een van beide geen bruikbaar punt
 * heeft (0,0 is "onbekend": zo staat een profiel zonder thuisbasis in de database).
 */
export function afstandKm(thuis: { lat: number; lng: number } | null, klus: { lat: number; lng: number } | null): number | null {
  const bruikbaar = (p: { lat: number; lng: number } | null): p is { lat: number; lng: number } =>
    p !== null && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0);
  if (!bruikbaar(thuis) || !bruikbaar(klus)) return null;
  return Math.round(calculateDistance(thuis.lat, thuis.lng, klus.lat, klus.lng));
}

/** De woonplaats bij een Nederlandse postcode, of null: buitenland, niets gevonden, PDOK traag of onbereikbaar. */
export async function woonplaatsBijPostcode(postcode: string | null | undefined): Promise<string | null> {
  const pc4 = pc4Van(postcode);
  if (!pc4) return null;
  const zoek = zoekPlekken(pc4, 1, { alleenAdressen: true })
    .then(([plek]) => (plek?.postcode?.startsWith(pc4) ? plek.plaats : null))
    .catch(() => null);
  const wacht = new Promise<null>((klaar) => setTimeout(() => klaar(null), WACHT_MS));
  return Promise.race([zoek, wacht]);
}
