// ---------------------------------------------------------------------------
// Light/dark theme for the freelancer (/dashboard) and employer (/werkgever)
// workspaces — lives in a cookie exactly like lib/i18n/config.ts's locale,
// read server-side so the right theme is there on first paint (no flash).
// Scoped to those two shells via the `.app-scope` CSS block in globals.css;
// marketing/auth/admin pages are untouched (admin already has its own,
// separate dark mode in AdminShell.tsx / .admin-scope).
// ---------------------------------------------------------------------------

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const DEFAULT_THEME: Theme = "light";
export const THEME_COOKIE = "zf_theme";
export const THEME_MAX_AGE = 60 * 60 * 24 * 365;

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// Automatisch (9 dec 2026): naast licht en donker kan de werker kiezen dat de app het systeem van zijn telefoon of computer
// volgt. Het cookie bewaart dan `auto`; een bestaande keuze (light/dark) blijft gewoon gelden. `Theme` blijft het thema dat
// echt op het scherm staat (licht of donker); `ThemaKeuze` is wat de werker koos. De server kent het systeem niet: bij
// `auto` rendert hij de standaard en zet AUTO_THEMA_SCRIPT vóór de eerste weergave het juiste thema.
// ---------------------------------------------------------------------------

export const THEMA_KEUZES = ["light", "dark", "auto"] as const;
export type ThemaKeuze = (typeof THEMA_KEUZES)[number];

export function isThemaKeuze(value: unknown): value is ThemaKeuze {
  return typeof value === "string" && (THEMA_KEUZES as readonly string[]).includes(value);
}

/** De mediaquery van het systeemthema. */
export const DONKER_SYSTEEM = "(prefers-color-scheme: dark)";

/**
 * Kleine inline-code (met de nonce van de pagina) die bij `auto` het thema van het systeem op elke schil met data-theme
 * zet, nog voordat het scherm getekend wordt. Fouten (oude browser) laten de standaard staan.
 */
export const AUTO_THEMA_SCRIPT = `try{var t=window.matchMedia(${JSON.stringify(DONKER_SYSTEEM)}).matches?"dark":"light";document.querySelectorAll("[data-theme]").forEach(function(e){e.setAttribute("data-theme",t)})}catch(e){}`;

// ---------------------------------------------------------------------------
// Feestdagenthema aan of uit, per werker (9 dec 2026): de sneeuw in de kopbalk tijdens de winterperiode (lib/thema/winter.ts).
// Een cookie naar het voorbeeld van zf_theme: `uit` = geen sneeuw, geen cookie of elke andere waarde = aan (de standaard).
// ---------------------------------------------------------------------------

export const FEESTTHEMA_COOKIE = "zf_feestthema";
export const FEESTTHEMA_MAX_AGE = 60 * 60 * 24 * 365;
/** De waarde van het cookie als de werker het feestdagenthema uitzet. */
export const FEESTTHEMA_UIT = "uit";

/** Staat het feestdagenthema aan voor dit cookie? Alleen de waarde `uit` zet het uit. */
export function feestthemaAan(raw: string | null | undefined): boolean {
  return raw !== FEESTTHEMA_UIT;
}
