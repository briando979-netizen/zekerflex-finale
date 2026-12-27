// Wat een kracht krijgt als het bedrijf een klus afzegt nadat hij was uitgekozen (27 dec 2026; de percentages en de uitleg staan
// in lib/claims/policy.ts, de afspraak in de modelovereenkomst artikel 7 lid 3, lib/pdf/documents.ts). Puur bestand: het
// afzegscherm van het bedrijf (EmployerShiftControls) laat vooraf zien wat het kost, en de server rekent met dezelfde regel.

import { PCT_BEDRIJF_LAATSTE_DAG, PCT_BEDRIJF_NA_TERMIJN, VOLLEDIG_BINNEN_UREN } from "@/lib/claims/policy";
import { afzegDeadline, annuleerUrenOf } from "@/lib/shifts/annuleertermijn";

export type AfzegVergoeding = 0 | typeof PCT_BEDRIJF_NA_TERMIJN | typeof PCT_BEDRIJF_LAATSTE_DAG;

const tijd = (d: Date | string | number) => new Date(d).getTime();

/**
 * 0 = op tijd (binnen de eigen annuleringstermijn van het bedrijf) of na de start (dan is het geen afzeggen vooraf maar een
 * no-show of naar huis sturen, artikel 7 lid 5 en 6); 50 = na de termijn; 100 = binnen een dag vóór aanvang.
 */
export function vergoedingBijAfzeggen(p: {
  startsAt: Date | string | number;
  afgezegdOp: Date | string | number;
  annuleerUren: number | null | undefined;
}): AfzegVergoeding {
  const tot = tijd(p.startsAt) - tijd(p.afgezegdOp);
  if (tot <= 0) return 0;
  if (tot <= VOLLEDIG_BINNEN_UREN * 3_600_000) return PCT_BEDRIJF_LAATSTE_DAG;
  if (tijd(p.afgezegdOp) >= afzegDeadline(p.startsAt, annuleerUrenOf(p.annuleerUren)).getTime()) return PCT_BEDRIJF_NA_TERMIJN;
  return 0;
}

/** De waarde van één plek: de geplande uren min de pauze, maal het uurtarief, in centen. */
export function klusWaardeCents(s: { startsAt: Date | string | number; endsAt: Date | string | number; breakMinutes: number; hourlyRateCents: number }): number {
  const uren = Math.max(0, (tijd(s.endsAt) - tijd(s.startsAt)) / 3_600_000 - Math.max(0, s.breakMinutes) / 60);
  return Math.round(uren * s.hourlyRateCents);
}

export function vergoedingCents(waardeCents: number, pct: number): number {
  return Math.round((waardeCents * pct) / 100);
}
