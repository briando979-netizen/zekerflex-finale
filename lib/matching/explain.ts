// ---------------------------------------------------------------------------
// Match-uitleg: zet de opgeslagen score + scoreBreakdown van een ShiftMatch om
// in leesbare redenen ("waarom past deze kandidaat?"). De breakdown komt als
// JSON uit de DB, dus alles wordt defensief gelezen — nooit gooien. Zuiver →
// makkelijk te testen. De scoring zelf zit in lib/matching/score.ts; dit legt
// alleen uit wat daar al berekend is.
// ---------------------------------------------------------------------------

import { vulIn } from "@/lib/i18n/vul-in";

export type ReasonStrength = "goed" | "ok" | "zwak";

/** De zichtbare woorden van de uitleg; de werkgeversapp geeft ze in de eigen taal mee (dictionaries.ts `matchUitleg`, 27 dec 2026). */
export interface MatchTeksten {
  betrouwbaarheid: string;
  /** met {pct} */
  betrouwbaarheidDetail: string;
  vaardigheid: string;
  ruimVoldoende: string;
  voldoende: string;
  netAan: string;
  reistijd: string;
  inDeBuurt: string;
  badge: string;
  badgeDetail: string;
  letOp: string;
  reistijdGeschat: string;
  sterk: string;
  goed: string;
  redelijk: string;
  zwak: string;
}

export const MATCH_TEKSTEN_NL: MatchTeksten = {
  betrouwbaarheid: "Betrouwbaarheid",
  betrouwbaarheidDetail: "{pct}% op basis van eerdere diensten",
  vaardigheid: "Vaardigheid",
  ruimVoldoende: "ruim voldoende voor deze klus",
  voldoende: "voldoende voor deze klus",
  netAan: "net aan voor deze klus",
  reistijd: "Reistijd",
  inDeBuurt: "in de buurt",
  badge: "Badge-bonus",
  badgeDetail: "extra punten voor een aangetoond keurmerk",
  letOp: "Let op",
  reistijdGeschat: "reistijd is geschat uit de afstand (geen live route)",
  sterk: "Sterke match",
  goed: "Goede match",
  redelijk: "Redelijke match",
  zwak: "Zwakke match",
};

export interface MatchReason {
  label: string;
  strength: ReasonStrength;
  detail: string;
}

export interface MatchExplanation {
  scorePct: number;
  verdict: string;
  reasons: MatchReason[];
}

export interface ExplainMatchInput {
  score: number;
  travelMinutes: number;
  distanceMeters?: number | null;
  withinGeofence?: boolean | null;
  breakdown?: unknown; // het opgeslagen scoreBreakdown-JSON
}

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}
function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
function band(x: number): ReasonStrength {
  return x >= 0.75 ? "goed" : x >= 0.45 ? "ok" : "zwak";
}

function translatePenalty(p: string, t: MatchTeksten): string {
  if (/travel estimated/i.test(p)) return t.reistijdGeschat;
  return p;
}

export function explainMatch(input: ExplainMatchInput, t: MatchTeksten = MATCH_TEKSTEN_NL): MatchExplanation {
  const scorePct = Math.round(clamp01(input.score) * 100);
  const reasons: MatchReason[] = [];
  const b = (input.breakdown ?? {}) as Record<string, unknown>;

  const reliability = num(b.reliability);
  if (reliability !== null) {
    reasons.push({ label: t.betrouwbaarheid, strength: band(reliability), detail: vulIn(t.betrouwbaarheidDetail, { pct: Math.round(reliability * 100) }) });
  }

  const skill = num(b.skill);
  if (skill !== null) {
    reasons.push({
      label: t.vaardigheid,
      strength: band(skill),
      detail: skill >= 0.75 ? t.ruimVoldoende : skill >= 0.45 ? t.voldoende : t.netAan,
    });
  }

  const km = input.distanceMeters != null && Number.isFinite(input.distanceMeters) ? Math.round(input.distanceMeters / 100) / 10 : null;
  const travelComp = num(b.travel);
  reasons.push({
    label: t.reistijd,
    strength: travelComp !== null ? band(travelComp) : input.travelMinutes <= 20 ? "goed" : input.travelMinutes <= 40 ? "ok" : "zwak",
    detail: `${input.travelMinutes} min${km !== null ? ` · ${km} km` : ""}${input.withinGeofence ? ` · ${t.inDeBuurt}` : ""}`,
  });

  const badge = num(b.badge);
  if (badge !== null && badge > 0) {
    reasons.push({ label: t.badge, strength: "goed", detail: t.badgeDetail });
  }

  const penalties = Array.isArray(b.penalties) ? (b.penalties as unknown[]).filter((p): p is string => typeof p === "string") : [];
  for (const p of penalties) {
    reasons.push({ label: t.letOp, strength: "zwak", detail: translatePenalty(p, t) });
  }

  const verdict = scorePct >= 75 ? t.sterk : scorePct >= 50 ? t.goed : scorePct >= 30 ? t.redelijk : t.zwak;
  return { scorePct, verdict, reasons };
}
