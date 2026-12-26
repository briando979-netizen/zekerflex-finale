// ---------------------------------------------------------------------------
// Uren aanpassen met een reden (26 dec 2026, eigenaar): een werker mag zijn uren aanpassen, ook nadat hij ze heeft
// ingediend (zolang het bedrijf ze nog niet goedkeurde), maar dan moet hij altijd zeggen waarom. Het bedrijf ziet die reden
// bij het goedkeuren. Een aanpassing ná het indienen gaat nooit vanzelf mee in "alles goedkeuren" of het automatisch
// goedkeuren: daar kijkt het bedrijf zelf naar.
// Puur: geen database, ook de browser (TimesheetSubmitForm, UrenAanpassen) rekent hiermee.
// ---------------------------------------------------------------------------

const MIN = 60_000;

/** Een reden is minstens zo lang: "ok" of "." zegt het bedrijf niets. */
export const REDEN_MIN = 5;
export const REDEN_MAX = 500;
/** Zoveel aanpassingen per urenbriefje bewaren we (de laatste). */
export const MAX_AANPASSINGEN = 10;

/** "bij-indienen": andere uren dan ingecheckt of gepland; "na-indienen": de werker paste ingediende uren aan. */
export type AanpassingMoment = "bij-indienen" | "na-indienen";

export interface UrenStand {
  /** ISO-tijdstippen */
  start: string;
  end: string;
  pauze: number;
  /** de betaalde minuten */
  minuten: number;
}

export interface UrenAanpassing {
  moment: AanpassingMoment;
  reden: string;
  /** ISO-tijdstip van de aanpassing */
  op: string;
  van: UrenStand;
  naar: UrenStand;
}

export function aanpassingSleutel(timesheetId: string): string {
  return `timesheet-aanpassing:${timesheetId}`;
}

function tijd(d: Date | string | number): number {
  return new Date(d).getTime();
}

/**
 * Wijken de nieuwe uren af van wat er stond? Een verschil onder de minuut telt niet: het formulier rekent in hele minuten,
 * een check-in heeft seconden.
 */
export function isAangepast(p: {
  voor: { start: Date | string; end: Date | string; pauze: number };
  na: { start: Date | string; end: Date | string; pauze: number };
}): boolean {
  return (
    Math.abs(tijd(p.voor.start) - tijd(p.na.start)) >= MIN ||
    Math.abs(tijd(p.voor.end) - tijd(p.na.end)) >= MIN ||
    Math.max(0, p.voor.pauze) !== Math.max(0, p.na.pauze)
  );
}

/** Wat er mis is met een reden, of null als hij goed is. */
export function redenProbleem(reden: string | null | undefined): "leeg" | "kort" | null {
  const r = (reden ?? "").trim();
  if (r.length === 0) return "leeg";
  if (r.length < REDEN_MIN) return "kort";
  return null;
}

export function stand(p: { start: Date | string; end: Date | string; pauze: number; minuten: number }): UrenStand {
  return { start: new Date(p.start).toISOString(), end: new Date(p.end).toISOString(), pauze: Math.max(0, p.pauze), minuten: Math.max(0, p.minuten) };
}

function isStand(v: unknown): v is UrenStand {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return typeof s.start === "string" && typeof s.end === "string" && typeof s.pauze === "number" && typeof s.minuten === "number";
}

export function isAanpassing(v: unknown): v is UrenAanpassing {
  if (!v || typeof v !== "object") return false;
  const a = v as Record<string, unknown>;
  return (a.moment === "bij-indienen" || a.moment === "na-indienen") && typeof a.reden === "string" && typeof a.op === "string" && isStand(a.van) && isStand(a.naar);
}

/** De geldige aanpassingen uit wat er in de KV staat (oudste eerst). */
export function aanpassingenUit(v: unknown): UrenAanpassing[] {
  return Array.isArray(v) ? v.filter(isAanpassing) : [];
}

/** Voeg een aanpassing toe en houd alleen de laatste MAX_AANPASSINGEN. */
export function metAanpassing(lijst: readonly UrenAanpassing[], nieuw: UrenAanpassing): UrenAanpassing[] {
  return [...lijst, nieuw].slice(-MAX_AANPASSINGEN);
}

/** Heeft de werker ingediende uren nog aangepast? Dan keurt het bedrijf ze zelf goed (niet in bulk, niet automatisch). */
export function naIndienenAangepast(lijst: readonly UrenAanpassing[]): boolean {
  return lijst.some((a) => a.moment === "na-indienen");
}
