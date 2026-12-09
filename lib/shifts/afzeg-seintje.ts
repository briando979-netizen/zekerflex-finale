// ---------------------------------------------------------------------------
// Seintje "kosteloos afzeggen kan bijna niet meer" (9 dec 2026, ronde 3): ongeveer 6 uur voordat de termijn om kosteloos
// af te zeggen afloopt (lib/shifts/annuleertermijn.ts, gekozen door het bedrijf), krijgt de ingeplande werker een push
// (lib/notifications/worker-push.ts) en een melding in de bel (lib/notifications/feed.ts), met een knop naar de klus.
// Puur bestand: de pushronde en de bel rekenen hier allebei mee, zodat ze hetzelfde venster zien.
// ---------------------------------------------------------------------------

import { afzegDeadline } from "@/lib/shifts/annuleertermijn";

const MIN = 60_000;
const UUR = 60 * MIN;

/** Zoveel tijd vóór het einde van het kosteloos afzeggen gaat het seintje uit. */
export const AFZEG_SEINTJE_VOOR_MS = 6 * UUR;
/** Met minder tijd over heeft een seintje geen zin meer (afzeggen kost dan tijd om te regelen). */
export const AFZEG_SEINTJE_MIN_OVER_MS = 15 * MIN;
/** Net uitgekozen? Dan kreeg de werker al "je bent uitgekozen" met de klus erin: niet meteen nog een push erachteraan. */
export const AFZEG_SEINTJE_NA_KEUZE_MS = 1 * UUR;

export interface AfzegSeintjeInvoer {
  startsAt: Date | string | number;
  /** de termijn van de klus in uren (Shift.annuleerUren); onbekend → de standaard */
  annuleerUren: number | null | undefined;
}

/** Het venster waarin het seintje kan komen, en het einde van het kosteloos afzeggen zelf. */
export function afzegSeintjeVenster(k: AfzegSeintjeInvoer): { van: Date; tot: Date; deadline: Date } {
  const deadline = afzegDeadline(k.startsAt, k.annuleerUren ?? Number.NaN);
  return {
    deadline,
    van: new Date(deadline.getTime() - AFZEG_SEINTJE_VOOR_MS),
    tot: new Date(deadline.getTime() - AFZEG_SEINTJE_MIN_OVER_MS),
  };
}

/** Staat de melding in de bel? Binnen het venster: vanaf 6 uur vóór het einde tot het einde min een kwartier. */
export function afzegSeintjeZichtbaar(k: AfzegSeintjeInvoer, now: Date | number): boolean {
  const { van, tot } = afzegSeintjeVenster(k);
  const t = new Date(now).getTime();
  if (!Number.isFinite(van.getTime())) return false;
  return t >= van.getTime() && t < tot.getTime();
}

/**
 * Is de push aan de beurt? Zoals de melding, maar niet als de werker pas net (minder dan een uur geleden) is uitgekozen:
 * die push noemde de klus al.
 */
export function afzegSeintjeAanDeBeurt(k: AfzegSeintjeInvoer & { acceptedAt: Date | string | number }, now: Date | number): boolean {
  if (!afzegSeintjeZichtbaar(k, now)) return false;
  const gekozen = new Date(k.acceptedAt).getTime();
  return Number.isFinite(gekozen) && new Date(now).getTime() - gekozen >= AFZEG_SEINTJE_NA_KEUZE_MS;
}
