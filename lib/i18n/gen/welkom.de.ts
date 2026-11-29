// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 6b18a84c20701f70d3b1e6c086c14ce2de0e635a503d25237ab1b8ce7b5f9149
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "de",
  "gemaakt": "2026-11-28T21:18:07.977Z",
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
 "lang": "Sprache",
 "carousel": "Willkommen bei ZekerFlex",
 "slideOf": "Folie {n} von {total}",
 "prev": "Vorherige",
 "next": "Weiter",
 "slides": [
  {
   "title": "Arbeite, wo und wann du willst",
   "text": "Du wählst, welche Jobs du machst – in deiner Nähe und zu deinen Zeiten.",
   "alt": "Lachende Barista schenkt einen Cappuccino ein"
  },
  {
   "title": "Jobs in vielen Branchen",
   "text": "Gastronomie, Logistik, Einzelhandel, Reinigung, Pflege und mehr. Sieh dir an, was es gibt, und reagiere in der App.",
   "alt": "Vier Flexkräfte: in einem Lager, auf einem Veranstaltungsgelände, bei einer Verkostung und hinter der Bar"
  },
  {
   "title": "Stunden und Auszahlung geregelt",
   "text": "Deine Stunden und deine Auszahlung laufen über ZekerFlex. Für Arbeitskräfte ist es kostenlos.",
   "alt": "Kurier schaut auf sein Handy"
  }
 ],
 "create": "Konto erstellen",
 "login": "Anmelden",
 "back": "Zurück",
 "loginHero": {
  "title": "Willkommen zurück!",
  "subtitle": "Melde dich an, um fortzufahren."
 },
 "registerHero": {
  "title": "Konto erstellen",
  "subtitle": "Kostenlos für Arbeitskräfte."
 }
};
