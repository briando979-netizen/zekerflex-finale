// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: f9dc399e012a1207c7d9cee7ab5420b3dfa3f3b3cde9aafd4bb3cfd6a35e29c9
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "hr",
  "gemaakt": "2026-11-29T21:32:46.660Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 36,
  "vertaald": 36,
  "steekproef": {
    "gekozen": 20,
    "klopt": 19,
    "percentage": 95
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeels<WerkerKleinDict> = {
 "niveau": {
  "middelbaar": "Srednja škola",
  "mbo": "Strukovno obrazovanje (MBO)",
  "hbo": "Veleučilište (HBO)",
  "universiteit": "Sveučilište"
 },
 "richting": {
  "gedrag": "Ponašanje i društvo",
  "economie": "Ekonomija, poslovna administracija i menadžment",
  "communicatie": "Komunikacija, marketing i kadrovi",
  "financieel": "Financije i računovodstvo",
  "gezondheid": "Zdravstvo, sport i kretanje",
  "horeca": "Ugostiteljstvo, turizam i održavanje objekata",
  "informatica": "Informatika i grafički dizajn",
  "recht": "Pravo i uprava",
  "landbouw": "Poljoprivreda i prirodni okoliš",
  "techniek": "Tehnika i graditeljstvo",
  "onderwijs": "Obrazovanje i odgoj",
  "taal": "Jezik i kultura",
  "logistiek": "Logistika i promet",
  "zorg": "Skrb i socijalna dobrobit",
  "veiligheid": "Sigurnost",
  "overig": "Ostalo"
 },
 "uitzendAanvraag": {
  "titel": "Zatraži ugovor o privremenom radu",
  "letOp": "Pažnja!",
  "letOpTekst": "Ako te agencija zaposli, {klant} očekuje da ćeš doći raditi.",
  "zoKop": "Kako to funkcionira",
  "stappen": [
   "Tvoj zahtjev s tvojim imenom, e-adresom i brojem telefona ide agenciji: {bureau}.",
   "Agencija će te kontaktirati u roku od 2 radna dana u vezi s tvojim ugovorom o privremenom radu.",
   "Kad potpišeš ugovor, agencija će te rasporediti. Posao ćeš tada vidjeti u odjeljku „Moji poslovi“."
  ],
  "dienst": "Smjena",
  "uurloon": "Satnica",
  "uurloonUitleg": "bruto po satu, utvrđena prema kolektivnom ugovoru agencije",
  "bericht": "Želiš li nešto poručiti agenciji? (nije obavezno)",
  "berichtPlaats": "Na primjer tvoje iskustvo ili kada ti odgovara da te kontaktiraju",
  "bevestig": "Potvrdi svoj zahtjev",
  "annuleren": "Odustani",
  "verstuurdKop": "Zahtjev poslan",
  "verstuurdTekst": "U vezi s ugovorom o privremenom radu javit će ti se {bureau}."
 }
};
