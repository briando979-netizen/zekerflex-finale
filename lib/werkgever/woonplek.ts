import { fmt } from "@/lib/i18n/dictionaries";

/**
 * De regel onder de naam van een reactie (werkgever → klus): "Veendam · ± 12 km", alleen "± 12 km van de klus",
 * alleen de plaats, of null als beide onbekend zijn. Puur, zodat de tabel en de test hetzelfde rekenen.
 */
export function woonplek(o: { woonplaats: string | null; afstandKm: number | null }, k: { woonplek: string; woonplekKm: string }): string | null {
  if (o.woonplaats && o.afstandKm !== null) return fmt(k.woonplek, { plaats: o.woonplaats, km: o.afstandKm });
  if (o.afstandKm !== null) return fmt(k.woonplekKm, { km: o.afstandKm });
  return o.woonplaats;
}
