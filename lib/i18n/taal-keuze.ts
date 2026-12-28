import { LOCALE_COOKIE, LOCALE_MAX_AGE, type Locale } from "@/lib/i18n/config";

// De taal kiezen in de browser (28 dec 2026). Stond in components/i18n/I18nProvider.tsx, maar dat bestand neemt de hele
// Nederlandse woordenlijst van de werkgeversapp mee (lib/i18n/dictionaries.ts, ±60 KB ingepakt). De taalkeuze op de openbare
// site (SiteTaal, TaalStartLink) haalde die daardoor op elke pagina binnen. Hier staat alleen wat de keuze zelf nodig heeft;
// I18nProvider geeft beide functies door, dus bestaande imports blijven werken (tests/site-bundel-licht.test.ts).

/** Alleen het taalcookie zetten, zonder herladen (de knoppen op /pl/praca-w-holandii e.d. gaan daarna zelf door). */
export function bewaarTaalKeuze(locale: Locale): void {
  try {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_MAX_AGE}; samesite=lax`;
  } catch {
    /* ignore */
  }
}

/** Set the locale cookie and reload so server components re-render. */
export function setLocale(locale: Locale): void {
  bewaarTaalKeuze(locale);
  // Also on the server, for pushes in this language (/api/me/taal). sendBeacon survives the reload;
  // a visitor without an account just gets a 401, which is fine.
  try {
    navigator.sendBeacon?.("/api/me/taal", new Blob([JSON.stringify({ locale })], { type: "application/json" }));
  } catch {
    /* ignore */
  }
  window.location.reload();
}
