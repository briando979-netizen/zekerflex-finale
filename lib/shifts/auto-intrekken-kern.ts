// ---------------------------------------------------------------------------
// Automatisch reactie intrekken (9 dec 2026, ronde 2): bij het reageren kiest de werker of zijn reactie vanzelf vervalt
// als het bedrijf hem tot een bepaald moment nog niet heeft uitgekozen. Zo zit hij niet de avond vóór een klus nog in
// onzekerheid. Puur bestand: de reageer-knop in de browser (welke keuzes nog kunnen) en de ronde op de server
// (lib/shifts/auto-intrekken.ts) rekenen hier allebei mee, zodat ze hetzelfde moment zien.
// ---------------------------------------------------------------------------

import { amsterdamParts, amsterdamToUtc } from "@/lib/time/amsterdam";

/** avond = 23:00 (Nederlandse tijd) op de dag vóór de klus; 6u/12u = zoveel uur vóór aanvang; nooit = blijft staan. */
export const INTREK_KEUZES = ["avond", "6u", "12u", "nooit"] as const;
export type IntrekKeuze = (typeof INTREK_KEUZES)[number];

/** Wat er geldt zonder keuze: niets veranderen aan hoe het altijd ging. */
export const STANDAARD_INTREK_KEUZE: IntrekKeuze = "nooit";

export function isIntrekKeuze(v: unknown): v is IntrekKeuze {
  return typeof v === "string" && (INTREK_KEUZES as readonly string[]).includes(v);
}

const UUR_MS = 3_600_000;

/**
 * Het moment waarop de reactie vervalt, of null bij "nooit". "avond" is 23:00 Nederlandse tijd op de kalenderdag vóór
 * de dag waarop de klus begint (zomer- en wintertijd via amsterdamToUtc; 1 januari → 31 december van het jaar ervoor).
 */
export function intrekMoment(keuze: IntrekKeuze, startsAt: Date | string | number): Date | null {
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return null;
  switch (keuze) {
    case "nooit":
      return null;
    case "6u":
      return new Date(start.getTime() - 6 * UUR_MS);
    case "12u":
      return new Date(start.getTime() - 12 * UUR_MS);
    case "avond": {
      const p = amsterdamParts(start);
      // Date.UTC rekent dag 0 netjes terug naar de laatste dag van de vorige maand (en van het vorige jaar)
      const v = new Date(Date.UTC(p.year, p.month - 1, p.day - 1));
      return amsterdamToUtc(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate(), 23, 0);
    }
  }
}

/** Kan deze keuze nog? "nooit" altijd; de andere alleen als hun moment nog moet komen. */
export function keuzeMogelijk(keuze: IntrekKeuze, startsAt: Date | string | number, now: Date | number = Date.now()): boolean {
  const m = intrekMoment(keuze, startsAt);
  return m === null || m.getTime() > new Date(now).getTime();
}

/** Is het moment bereikt (en dus intrekken aan de beurt)? Nooit bij "nooit". */
export function intrekkenAanDeBeurt(keuze: IntrekKeuze, startsAt: Date | string | number, now: Date | number): boolean {
  const m = intrekMoment(keuze, startsAt);
  return m !== null && m.getTime() <= new Date(now).getTime();
}

/** De KV-sleutel per werker en klus; staat in ERASABLE_KV_PREFIXES (lib/privacy/user-kv.ts). */
export const INTREK_VOORVOEGSEL = "reactie-intrekken:";
export const intrekSleutel = (userId: string, shiftId: string) => `reactie-intrekken:${userId}:${shiftId}`;

/** Wat er per reactie bewaard staat. intrekOm = het berekende moment (ISO, UTC) bij de begintijd van toen. */
export interface IntrekRecord {
  userId: string;
  shiftId: string;
  keuze: Exclude<IntrekKeuze, "nooit">;
  intrekOm: string;
  /** schrijfmoment; de ronde claimt een record door het alleen met deze waarde te verwijderen (kvVerwijderAlsVeld) */
  at: string;
}

export function isIntrekRecord(v: unknown): v is IntrekRecord {
  // bewust niet via Partial<IntrekRecord>: dan kent tsc "nooit" niet meer en keurt hij de controle hieronder af
  const r = v as { userId?: unknown; shiftId?: unknown; keuze?: unknown; intrekOm?: unknown; at?: unknown } | null;
  return (
    Boolean(r) &&
    typeof r?.userId === "string" &&
    typeof r.shiftId === "string" &&
    isIntrekKeuze(r.keuze) &&
    r.keuze !== "nooit" &&
    typeof r.intrekOm === "string" &&
    typeof r.at === "string"
  );
}
