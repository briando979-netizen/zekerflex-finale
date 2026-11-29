// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 3dace658738bf9bb7bfb73fa1d4ab018fd205606a61879ebe49506a4d648df4b
import type { ServerTeksten } from "@/lib/i18n/serverteksten";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";
import { dict as taal_bg } from "./serverteksten.bg";
import { dict as taal_cs } from "./serverteksten.cs";
import { dict as taal_de } from "./serverteksten.de";
import { dict as taal_el } from "./serverteksten.el";
import { dict as taal_es } from "./serverteksten.es";
import { dict as taal_fr } from "./serverteksten.fr";
import { dict as taal_hr } from "./serverteksten.hr";
import { dict as taal_hu } from "./serverteksten.hu";
import { dict as taal_it } from "./serverteksten.it";
import { dict as taal_lt } from "./serverteksten.lt";
import { dict as taal_lv } from "./serverteksten.lv";
import { dict as taal_pt } from "./serverteksten.pt";
import { dict as taal_ru } from "./serverteksten.ru";
import { dict as taal_sk } from "./serverteksten.sk";
import { dict as taal_tr } from "./serverteksten.tr";

/** Alle talen tegelijk, alleen voor de server: importeer dit nooit in een clientbestand. */
export const SERVERTEKSTEN_VERTALINGEN: Readonly<Record<string, DiepDeelsLijst<ServerTeksten>>> = {
  "bg": taal_bg,
  "cs": taal_cs,
  "de": taal_de,
  "el": taal_el,
  "es": taal_es,
  "fr": taal_fr,
  "hr": taal_hr,
  "hu": taal_hu,
  "it": taal_it,
  "lt": taal_lt,
  "lv": taal_lv,
  "pt": taal_pt,
  "ru": taal_ru,
  "sk": taal_sk,
  "tr": taal_tr,
};
