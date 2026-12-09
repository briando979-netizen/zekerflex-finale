// Routeknoppen op de klus-pagina (9 dec 2026, ronde 3): een gewone kaartlink met de vervoerswijze erin, zonder sleutel.
// Op een telefoon opent de link de kaarten-app (Android: Google Maps; iPhone: Google Maps als die er is, anders de website).
// Alleen de coördinaten van de werkplek gaan mee, niets over de werker. Puur bestand (tests/route-link.test.ts).

import type { TravelModeKey } from "@/lib/geo/travel-modes";

/** De volgorde van de knoppen: auto, OV, fiets, lopen. */
export const ROUTE_KNOPPEN: readonly TravelModeKey[] = ["driving", "transit", "bicycling", "walking"];

/** Heeft deze plek bruikbare coördinaten? (0,0 = niet ingevuld; buiten de wereld = kapot) */
export function heeftRoutePlek(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/** De link naar de route van "hier" naar de werkplek met deze vervoerswijze (Google Maps URLs, zonder sleutel). */
export function routeLink(lat: number, lng: number, modus: TravelModeKey): string {
  const params = new URLSearchParams({ api: "1", destination: `${lat.toFixed(6)},${lng.toFixed(6)}`, travelmode: modus });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
