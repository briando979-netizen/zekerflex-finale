// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 5621482ed5b86f2653c9d6cb1175831788d6cda98563444ed5699af247a93da0
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";
import { dict as taal_bg } from "./werkgeverklein.bg";
import { dict as taal_cs } from "./werkgeverklein.cs";
import { dict as taal_de } from "./werkgeverklein.de";
import { dict as taal_el } from "./werkgeverklein.el";
import { dict as taal_es } from "./werkgeverklein.es";
import { dict as taal_fr } from "./werkgeverklein.fr";
import { dict as taal_hr } from "./werkgeverklein.hr";
import { dict as taal_hu } from "./werkgeverklein.hu";
import { dict as taal_it } from "./werkgeverklein.it";
import { dict as taal_lt } from "./werkgeverklein.lt";
import { dict as taal_lv } from "./werkgeverklein.lv";
import { dict as taal_pl } from "./werkgeverklein.pl";
import { dict as taal_pt } from "./werkgeverklein.pt";
import { dict as taal_ro } from "./werkgeverklein.ro";
import { dict as taal_ru } from "./werkgeverklein.ru";
import { dict as taal_sk } from "./werkgeverklein.sk";
import { dict as taal_tr } from "./werkgeverklein.tr";
import { dict as taal_uk } from "./werkgeverklein.uk";

/** Alle talen tegelijk, alleen voor de server: importeer dit nooit in een clientbestand. */
export const WERKGEVERKLEIN_VERTALINGEN: Readonly<Record<string, DiepDeelsLijst<WerkgeverKleinDict>>> = {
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
  "pl": taal_pl,
  "pt": taal_pt,
  "ro": taal_ro,
  "ru": taal_ru,
  "sk": taal_sk,
  "tr": taal_tr,
  "uk": taal_uk,
};
