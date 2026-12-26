// ---------------------------------------------------------------------------
// Regels voor het tegenbod van het bedrijf op een reactie van een werker (30 nov 2026). Puur: de ondergrens is die van klussen
// (MIN_SHIFT_RATE_CENTS, sinds 26 dec 2026 alleen tegen typfouten), bij een uitzendklus het wettelijk minimumloon; de bovengrens
// is een vaste rem tegen typfouten.
// ---------------------------------------------------------------------------

import { minimumloonCents } from "@/lib/shifts/uurtarief";

export const MAX_TEGENBOD_CENTS = 20_000;

/** Een uurtarief in hele centen dat het bedrijf mag voorstellen. */
export function tegenbodTariefGeldig(cents: number, minCents: number): boolean {
  return Number.isInteger(cents) && cents >= minCents && cents <= MAX_TEGENBOD_CENTS;
}

/** Het laagste tegenbod op deze klus: de gewone ondergrens, bij een uitzendklus het wettelijk minimumloon op de dag van de klus. */
export function tegenbodMinimumCents(k: { basisCents: number; viaUitzendbureau: boolean; dag: string }): number {
  return k.viaUitzendbureau ? Math.max(k.basisCents, minimumloonCents(k.dag)) : k.basisCents;
}
