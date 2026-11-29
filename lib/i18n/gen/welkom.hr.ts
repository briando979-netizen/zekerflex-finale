// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 8d603f140461cb51ef9de2e35ea995678ffc72799681bde2dc537762fae4cbfa
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "hr",
  "gemaakt": "2026-11-28T21:18:12.629Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 21,
  "vertaald": 21,
  "steekproef": {
    "gekozen": 20,
    "klopt": 20,
    "percentage": 100
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeels<WelkomDict> = {
 "lang": "Jezik",
 "carousel": "Dobro došli na ZekerFlex",
 "slideOf": "Slajd {n} od {total}",
 "prev": "Prethodno",
 "next": "Sljedeće",
 "slides": [
  {
   "title": "Radi gdje i kada želiš",
   "text": "Ti biraš koje poslove radiš, u svojoj blizini i u svoje vrijeme.",
   "alt": "Nasmiješena baristica toči cappuccino"
  },
  {
   "title": "Poslovi u mnogim djelatnostima",
   "text": "Ugostiteljstvo, logistika, maloprodaja, čišćenje, njega i još mnogo toga. Pogledaj što ima i prijavi se u aplikaciji.",
   "alt": "Četiri fleksibilna radnika: u skladištu, na mjestu događaja, na degustaciji i za šankom"
  },
  {
   "title": "Sati i isplata riješeni",
   "text": "Tvoji sati i isplata idu preko ZekerFlexa. Za radnike je besplatno.",
   "alt": "Dostavljač gleda u svoj mobitel"
  }
 ],
 "create": "Izradi račun",
 "login": "Prijava",
 "back": "Natrag",
 "loginHero": {
  "title": "Dobro došli natrag!",
  "subtitle": "Prijavi se za nastavak."
 },
 "registerHero": {
  "title": "Izradi račun",
  "subtitle": "Besplatno za radnike."
 }
};
