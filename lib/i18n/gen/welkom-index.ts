// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 0b18c5c615b05248741aa2eb920a7aa5556353168b94a3ccc4cc65773c556ab9
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DomeinLader } from "@/lib/i18n/domein";

/** Per taal een eigen lazy chunk (lib/i18n/domein.ts). */
export const WELKOM_LADERS: Readonly<Record<string, DomeinLader<WelkomDict>>> = {
  "bg": () => import("./welkom.bg"),
  "cs": () => import("./welkom.cs"),
  "de": () => import("./welkom.de"),
  "el": () => import("./welkom.el"),
  "es": () => import("./welkom.es"),
  "fr": () => import("./welkom.fr"),
  "hr": () => import("./welkom.hr"),
  "hu": () => import("./welkom.hu"),
  "it": () => import("./welkom.it"),
  "lt": () => import("./welkom.lt"),
  "lv": () => import("./welkom.lv"),
  "pt": () => import("./welkom.pt"),
  "ru": () => import("./welkom.ru"),
  "sk": () => import("./welkom.sk"),
  "tr": () => import("./welkom.tr"),
};
