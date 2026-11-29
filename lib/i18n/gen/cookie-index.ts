// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 8de29b3373850f41daf9d1b1ad7ef7e6dd337008846e653f11fa1c1dd1fd8df6
import type { CookieTekst } from "@/lib/i18n/cookie";
import type { DomeinLader } from "@/lib/i18n/domein";

/** Per taal een eigen lazy chunk (lib/i18n/domein.ts). */
export const COOKIE_LADERS: Readonly<Record<string, DomeinLader<CookieTekst>>> = {
  "bg": () => import("./cookie.bg"),
  "cs": () => import("./cookie.cs"),
  "de": () => import("./cookie.de"),
  "el": () => import("./cookie.el"),
  "es": () => import("./cookie.es"),
  "fr": () => import("./cookie.fr"),
  "hr": () => import("./cookie.hr"),
  "hu": () => import("./cookie.hu"),
  "it": () => import("./cookie.it"),
  "lt": () => import("./cookie.lt"),
  "lv": () => import("./cookie.lv"),
  "pt": () => import("./cookie.pt"),
  "ru": () => import("./cookie.ru"),
  "sk": () => import("./cookie.sk"),
  "tr": () => import("./cookie.tr"),
};
