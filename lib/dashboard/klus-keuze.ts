import { haversineMeters } from "@/lib/geo/geofencing";

// ---------------------------------------------------------------------------
// Welke open klussen komen in de lijst van een werker als er meer zijn dan er in
// één keer passen? Tot 21 dec 2026 waren dat altijd de 60 die het eerst beginnen,
// van heel Nederland: stonden er meer, dan vielen klussen bij de werker in de
// buurt weg zonder dat hij het merkte. Nu: past alles, dan alles; anders de
// klussen het dichtst bij zijn thuisbasis. Puur bestand, geen database.
// ---------------------------------------------------------------------------

/** Zoveel klussen laadt de lijst hooguit in één keer. */
export const KLUSSEN_IN_LIJST = 120;
/** Zoveel open klussen bekijkt de keuze hooguit (alleen plaats en begintijd, dus licht). */
export const KLUSSEN_BEKEKEN = 3000;

export interface KlusPunt {
  id: string;
  startsAt: Date;
  lat: number;
  lng: number;
}

/**
 * De id's voor de lijst. Met een thuisbasis: de dichtstbijzijnde `max` (bij gelijke afstand eerst wat het eerst begint).
 * Zonder thuisbasis: de `max` die het eerst beginnen, zoals het was.
 */
export function kiesKlusIds(punten: KlusPunt[], thuis: { lat: number; lng: number } | null, max = KLUSSEN_IN_LIJST): string[] {
  if (punten.length <= max) return punten.map((p) => p.id);
  if (!thuis) {
    return [...punten].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()).slice(0, max).map((p) => p.id);
  }
  return punten
    .map((p) => ({
      id: p.id,
      start: p.startsAt.getTime(),
      // een vestiging zonder plaats (0,0) hoort achteraan, niet "vlak bij de evenaar"
      meter: Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0)
        ? haversineMeters({ latitude: thuis.lat, longitude: thuis.lng }, { latitude: p.lat, longitude: p.lng })
        : Number.POSITIVE_INFINITY,
    }))
    .sort((a, b) => a.meter - b.meter || a.start - b.start)
    .slice(0, max)
    .map((p) => p.id);
}
