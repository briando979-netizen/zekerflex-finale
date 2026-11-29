// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 051f529d0dbbabef9643ebebde55cd60c1f87dbb7a212b616fd0cc04e423892c
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DomeinLader } from "@/lib/i18n/domein";

/** Per taal een eigen lazy chunk (lib/i18n/domein.ts). */
export const WERKERKLEIN_LADERS: Readonly<Record<string, DomeinLader<WerkerKleinDict>>> = {
  "bg": () => import("./werkerklein.bg"),
  "cs": () => import("./werkerklein.cs"),
  "de": () => import("./werkerklein.de"),
  "el": () => import("./werkerklein.el"),
  "es": () => import("./werkerklein.es"),
  "fr": () => import("./werkerklein.fr"),
  "hr": () => import("./werkerklein.hr"),
  "hu": () => import("./werkerklein.hu"),
  "it": () => import("./werkerklein.it"),
  "lt": () => import("./werkerklein.lt"),
  "lv": () => import("./werkerklein.lv"),
  "pt": () => import("./werkerklein.pt"),
  "ru": () => import("./werkerklein.ru"),
  "sk": () => import("./werkerklein.sk"),
  "tr": () => import("./werkerklein.tr"),
};
