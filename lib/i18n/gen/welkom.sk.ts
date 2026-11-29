// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 6ee5dc381106c5eaa887c46728dc1cffafb3200c736dcaadbcfdf607cea41e27
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "sk",
  "gemaakt": "2026-11-28T21:18:11.544Z",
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
 "lang": "Jazyk",
 "carousel": "Vitaj v ZekerFlex",
 "slideOf": "Snímka {n} z {total}",
 "prev": "Predchádzajúca",
 "next": "Ďalšia",
 "slides": [
  {
   "title": "Pracuj kde a kedy chceš",
   "text": "Sám si vyberáš, aké zákazky robíš – v tvojom okolí a v tvojom čase.",
   "alt": "Usmiata baristka nalieva cappuccino"
  },
  {
   "title": "Zákazky v mnohých odvetviach",
   "text": "Gastro, logistika, maloobchod, upratovanie, starostlivosť a ďalšie. Pozri sa, čo je k dispozícii, a reaguj v aplikácii.",
   "alt": "Štyria flexibilní pracovníci: v sklade, na mieste podujatia, na degustácii a za barom"
  },
  {
   "title": "Hodiny a výplata vybavené",
   "text": "Tvoje hodiny a výplata idú cez ZekerFlex. Pre pracovníkov je to zadarmo.",
   "alt": "Kuriér sa pozerá na svoj telefón"
  }
 ],
 "create": "Vytvoriť účet",
 "login": "Prihlásiť sa",
 "back": "Späť",
 "loginHero": {
  "title": "Vitaj späť!",
  "subtitle": "Prihlás sa a pokračuj."
 },
 "registerHero": {
  "title": "Vytvoriť účet",
  "subtitle": "Pre pracovníkov zadarmo."
 }
};
