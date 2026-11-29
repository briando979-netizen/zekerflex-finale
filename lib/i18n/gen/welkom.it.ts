// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 67b923949dfcd0cefd98fa595e7f09c203119d03be7dde955750eb315aa9d30c
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "it",
  "gemaakt": "2026-11-28T21:18:09.532Z",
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
 "lang": "Lingua",
 "carousel": "Benvenuto su ZekerFlex",
 "slideOf": "Slide {n} di {total}",
 "prev": "Precedente",
 "next": "Avanti",
 "slides": [
  {
   "title": "Lavora dove e quando vuoi",
   "text": "Scegli tu quali lavori fare, vicino a te e nei tuoi orari.",
   "alt": "Barista sorridente che versa un cappuccino"
  },
  {
   "title": "Lavori in tanti settori",
   "text": "Ristorazione, logistica, retail, pulizie, assistenza e altro. Guarda cosa c’è e rispondi nell’app.",
   "alt": "Quattro lavoratori flessibili: in un magazzino, in un’area eventi, a una degustazione e dietro il bancone"
  },
  {
   "title": "Ore e pagamento gestiti",
   "text": "Le tue ore e il tuo pagamento passano da ZekerFlex. Per i lavoratori è gratis.",
   "alt": "Corriere che guarda il telefono"
  }
 ],
 "create": "Crea account",
 "login": "Accedi",
 "back": "Indietro",
 "loginHero": {
  "title": "Bentornato!",
  "subtitle": "Accedi per continuare."
 },
 "registerHero": {
  "title": "Crea account",
  "subtitle": "Gratis per i lavoratori."
 }
};
