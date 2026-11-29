// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 878789c241204d9f9ff150b0256431296c619447582445126ec3914605a6c613
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "lv",
  "gemaakt": "2026-11-28T21:18:11.167Z",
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
 "lang": "Valoda",
 "carousel": "Laipni lūgti ZekerFlex",
 "slideOf": "{n}. slaids no {total}",
 "prev": "Iepriekšējais",
 "next": "Nākamais",
 "slides": [
  {
   "title": "Strādā, kur un kad vēlies",
   "text": "Tu izvēlies, kādus darbus darīt — tuvu tev un tev ērtā laikā.",
   "alt": "Smaidoša bārista lej kapučīno"
  },
  {
   "title": "Darbi daudzās nozarēs",
   "text": "Ēdināšana, loģistika, mazumtirdzniecība, uzkopšana, aprūpe un vēl citas. Apskati, kas pieejams, un piesakies lietotnē.",
   "alt": "Četri elastīgi darbinieki: noliktavā, pasākumu vietā, degustācijā un aiz bāra letes"
  },
  {
   "title": "Stundas un izmaksa nokārtotas",
   "text": "Tavas stundas un izmaksa notiek caur ZekerFlex. Darbiniekiem tas ir bez maksas.",
   "alt": "Kurjers skatās savā telefonā"
  }
 ],
 "create": "Izveidot kontu",
 "login": "Pieslēgties",
 "back": "Atpakaļ",
 "loginHero": {
  "title": "Laipni lūgti atpakaļ!",
  "subtitle": "Pieslēdzies, lai turpinātu."
 },
 "registerHero": {
  "title": "Izveidot kontu",
  "subtitle": "Darbiniekiem bez maksas."
 }
};
