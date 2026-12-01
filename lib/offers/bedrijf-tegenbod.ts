// ---------------------------------------------------------------------------
// Regels voor het tegenbod van het bedrijf op een reactie van een werker (30 nov 2026). Puur: de ondergrens is het
// minimumtarief van klussen (MIN_SHIFT_RATE_CENTS), de bovengrens is een vaste rem tegen typfouten.
// ---------------------------------------------------------------------------

export const MAX_TEGENBOD_CENTS = 20_000;

/** Een uurtarief in hele centen dat het bedrijf mag voorstellen. */
export function tegenbodTariefGeldig(cents: number, minCents: number): boolean {
  return Number.isInteger(cents) && cents >= minCents && cents <= MAX_TEGENBOD_CENTS;
}
