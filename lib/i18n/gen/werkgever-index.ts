// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 45cb54efdb2657a11f99f9600baa357b559f07fdbfeae8dcae725da4995e99c2
import type { Dict } from "@/lib/i18n/dictionaries";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

/** Per taal een eigen lazy chunk; de lader legt hem met legOver over het Engels. */
export const WERKGEVER_LADERS: Readonly<Record<string, () => Promise<{ dict: DiepDeelsLijst<Dict> }>>> = {
  "bg": () => import("./werkgever.bg"),
  "cs": () => import("./werkgever.cs"),
  "de": () => import("./werkgever.de"),
  "el": () => import("./werkgever.el"),
  "es": () => import("./werkgever.es"),
  "fr": () => import("./werkgever.fr"),
  "hr": () => import("./werkgever.hr"),
  "hu": () => import("./werkgever.hu"),
  "it": () => import("./werkgever.it"),
  "lt": () => import("./werkgever.lt"),
  "lv": () => import("./werkgever.lv"),
  "pl": () => import("./werkgever.pl"),
  "pt": () => import("./werkgever.pt"),
  "ro": () => import("./werkgever.ro"),
  "ru": () => import("./werkgever.ru"),
  "sk": () => import("./werkgever.sk"),
  "tr": () => import("./werkgever.tr"),
  "uk": () => import("./werkgever.uk"),
};
