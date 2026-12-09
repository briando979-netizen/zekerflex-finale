// ---------------------------------------------------------------------------
// Hoe lang je een eigen bericht nog kunt veranderen (9 dec 2026), één bron voor de server (lib/messaging/store.ts, de routes
// edit en delete) en de chat in de browser (components/chat/shared.ts). Puur.
//   bewerken                — 15 minuten na het versturen, zoals WhatsApp (was 24 uur). Daarna staat er wat er staat: een
//                             afspraak in de chat verandert niet ongemerkt achteraf.
//   verwijderen voor iedereen — 48 uur; daarna alleen nog voor jezelf (beheer mag altijd).
// ---------------------------------------------------------------------------

export const BEWERK_VENSTER_MS = 15 * 60_000;
export const VERWIJDER_VENSTER_MS = 48 * 3_600_000;

/** Ligt `nu` binnen `vensterMs` na het versturen (`at`, ISO met zone)? Een onleesbare tijd telt als buiten het venster. */
export function binnenVenster(at: string, vensterMs: number, nu: number | Date = Date.now()): boolean {
  const verstuurd = new Date(at).getTime();
  const t = typeof nu === "number" ? nu : nu.getTime();
  if (!Number.isFinite(verstuurd) || !Number.isFinite(t)) return false;
  return t - verstuurd < vensterMs;
}
