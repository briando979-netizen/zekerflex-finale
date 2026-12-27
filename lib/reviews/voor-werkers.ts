// Beoordelingen van een bedrijf zoals andere freelancers ze zien (27 dec 2026, eigenaar: "bij de kaart over het bedrijf
// zie je de beoordelingen als je erop klikt"). Puur, zodat de klus-pagina en de test dezelfde regel gebruiken.
// Alleen wat freelancers over het bedrijf schreven, nieuwste eerst, en van de schrijver alleen de voornaam: de volledige
// naam en het account blijven tussen de freelancer en het bedrijf. Bij het schrijven staat al "Je beoordeling helpt
// andere freelancers" (lib/i18n/freelancer.ts, reviewHint).

import type { Review } from "@/lib/reviews/store";

export const MAX_BEOORDELINGEN = 20;

export interface WerkerBeoordeling {
  id: string;
  /** Alleen de voornaam; leeg als de naam ontbreekt (dan toont de pagina "Freelancer"). */
  voornaam: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  at: string;
}

export function voornaam(naam: string): string {
  return naam.trim().split(/\s+/)[0] ?? "";
}

export function beoordelingenVoorWerkers(lijst: readonly Review[], max = MAX_BEOORDELINGEN): WerkerBeoordeling[] {
  return lijst
    .filter((r) => r.subjectType === "company" && r.authorRole === "freelancer")
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .slice(0, max)
    .map((r) => ({
      id: r.id,
      voornaam: voornaam(r.authorName ?? ""),
      rating: Math.min(5, Math.max(1, Math.round(r.rating))) as WerkerBeoordeling["rating"],
      text: (r.text ?? "").trim(),
      at: r.at,
    }));
}
