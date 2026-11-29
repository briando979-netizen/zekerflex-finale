// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 686635c47a1578df73fcd27685fb4dfe46ff731601567efac77b2632c1b0bc71
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "hu",
  "gemaakt": "2026-11-28T21:18:10.344Z",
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
 "lang": "Nyelv",
 "carousel": "Üdv a ZekerFlexen",
 "slideOf": "Dia: {n} / {total}",
 "prev": "Előző",
 "next": "Következő",
 "slides": [
  {
   "title": "Dolgozz, ahol és amikor csak akarsz",
   "text": "Te döntöd el, milyen munkákat vállalsz, a közeledben és a saját idődben.",
   "alt": "Mosolygó barista cappuccinót tölt"
  },
  {
   "title": "Munkák számos ágazatban",
   "text": "Vendéglátás, logisztika, kiskereskedelem, takarítás, gondozás és még sok más. Nézd meg, mi érhető el, és jelentkezz az appban.",
   "alt": "Négy rugalmas munkavállaló: raktárban, rendezvényhelyszínen, kóstolón és a pult mögött"
  },
  {
   "title": "Órák és kifizetés elintézve",
   "text": "Az óráid és a kifizetésed a ZekerFlexen keresztül futnak. A munkavállalóknak ingyenes.",
   "alt": "Futár a telefonját nézi"
  }
 ],
 "create": "Fiók létrehozása",
 "login": "Bejelentkezés",
 "back": "Vissza",
 "loginHero": {
  "title": "Üdv újra!",
  "subtitle": "Jelentkezz be a folytatáshoz."
 },
 "registerHero": {
  "title": "Fiók létrehozása",
  "subtitle": "Munkavállalóknak ingyenes."
 }
};
