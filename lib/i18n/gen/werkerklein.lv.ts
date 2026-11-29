// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 6cea2c3e07aa6da289db93d4107fe4fc7f8e196c97451c3d2c54d9e6fe90b6a6
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "lv",
  "gemaakt": "2026-11-29T21:32:46.628Z",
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
  "middelbaar": "Vidusskola",
  "mbo": "Profesionālā izglītība (MBO)",
  "hbo": "Koledža (HBO)",
  "universiteit": "Universitāte"
 },
 "richting": {
  "gedrag": "Uzvedība un sabiedrība",
  "economie": "Ekonomika, uzņēmējdarbība un vadība",
  "communicatie": "Komunikācija, mārketings un personāls",
  "financieel": "Finanses un grāmatvedība",
  "gezondheid": "Veselības aprūpe, sports un kustības",
  "horeca": "Viesmīlība, tūrisms un apsaimniekošana",
  "informatica": "Informātika un grafiskais dizains",
  "recht": "Tiesības un pārvalde",
  "landbouw": "Lauksaimniecība un dabas vide",
  "techniek": "Tehnika un būvniecība",
  "onderwijs": "Izglītība un audzināšana",
  "taal": "Valoda un kultūra",
  "logistiek": "Loģistika un transports",
  "zorg": "Aprūpe un sociālā labklājība",
  "veiligheid": "Drošība",
  "overig": "Cits"
 },
 "uitzendAanvraag": {
  "titel": "Pieprasi pagaidu darba līgumu",
  "letOp": "Uzmanību!",
  "letOpTekst": "Ja darba aģentūra tevi pieņems darbā, {klant} sagaida, ka tu ieradīsies strādāt.",
  "zoKop": "Kā tas notiek",
  "stappen": [
   "Tavs pieprasījums kopā ar tavu vārdu, e-pasta adresi un tālruņa numuru tiek nosūtīts aģentūrai: {bureau}.",
   "Aģentūra sazināsies ar tevi 2 darbdienu laikā par tavu pagaidu darba līgumu.",
   "Kad parakstīsi līgumu, aģentūra tevi ieplānos. Darbu tad redzēsi sadaļā „Mani darbi“."
  ],
  "dienst": "Maiņa",
  "uurloon": "Stundas likme",
  "uurloonUitleg": "bruto par stundu, noteikta pēc aģentūras koplīguma",
  "bericht": "Vai vēlies kaut ko paziņot aģentūrai? (nav obligāti)",
  "berichtPlaats": "Piemēram, tava pieredze vai kad tevi var sasniegt",
  "bevestig": "Apstiprini pieprasījumu",
  "annuleren": "Atcelt",
  "verstuurdKop": "Pieprasījums nosūtīts",
  "verstuurdTekst": "Par tavu pagaidu darba līgumu ar tevi sazināsies {bureau}."
 }
};
