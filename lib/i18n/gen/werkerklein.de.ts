// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 6f2e1fdb3e7ec8c817d306643d551762a69b63763650aa8aef7d6f4697a86b2e
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "de",
  "gemaakt": "2026-11-29T21:32:46.541Z",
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
  "middelbaar": "Weiterführende Schule",
  "mbo": "Berufsausbildung (MBO)",
  "hbo": "Fachhochschule (HBO)",
  "universiteit": "Universität"
 },
 "richting": {
  "gedrag": "Verhalten und Gesellschaft",
  "economie": "Wirtschaft, Betriebswirtschaft und Management",
  "communicatie": "Kommunikation, Marketing und Personal",
  "financieel": "Finanzen und Buchhaltung",
  "gezondheid": "Gesundheitswesen, Sport und Bewegung",
  "horeca": "Gastronomie, Tourismus und Gebäudeservice",
  "informatica": "Informatik und Grafikdesign",
  "recht": "Recht und Verwaltung",
  "landbouw": "Landwirtschaft und natürliche Umwelt",
  "techniek": "Technik und Bau",
  "onderwijs": "Bildung und Erziehung",
  "taal": "Sprache und Kultur",
  "logistiek": "Logistik und Transport",
  "zorg": "Pflege und Soziales",
  "veiligheid": "Sicherheit",
  "overig": "Sonstiges"
 },
 "uitzendAanvraag": {
  "titel": "Zeitarbeitsvertrag anfragen",
  "letOp": "Achtung!",
  "letOpTekst": "Wenn dich die Zeitarbeitsfirma einstellt, erwartet {klant}, dass du zur Arbeit kommst.",
  "zoKop": "So läuft es ab",
  "stappen": [
   "Deine Anfrage geht mit deinem Namen, deiner E-Mail-Adresse und deiner Telefonnummer an {bureau}.",
   "Die Agentur meldet sich innerhalb von 2 Werktagen bei dir wegen deines Zeitarbeitsvertrags.",
   "Unterschreibst du den Vertrag, plant dich die Agentur ein. Den Job siehst du dann unter „Meine Jobs“."
  ],
  "dienst": "Schicht",
  "uurloon": "Stundenlohn",
  "uurloonUitleg": "brutto pro Stunde, festgelegt nach dem Tarifvertrag der Agentur",
  "bericht": "Möchtest du der Agentur etwas mitteilen? (optional)",
  "berichtPlaats": "Zum Beispiel deine Erfahrung oder wann du erreichbar bist",
  "bevestig": "Bestätige deine Anfrage",
  "annuleren": "Abbrechen",
  "verstuurdKop": "Anfrage gesendet",
  "verstuurdTekst": "{bureau} meldet sich bei dir wegen deines Zeitarbeitsvertrags."
 }
};
