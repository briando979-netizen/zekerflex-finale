// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 8bd11556b36f71f3538b2a421c06b58357fb2501a910a98c37bd39586ee304e9
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "it",
  "gemaakt": "2026-11-29T21:32:46.591Z",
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
  "middelbaar": "Scuola secondaria",
  "mbo": "Formazione professionale (MBO)",
  "hbo": "Università professionale (HBO)",
  "universiteit": "Università"
 },
 "richting": {
  "gedrag": "Comportamento e società",
  "economie": "Economia, gestione aziendale e management",
  "communicatie": "Comunicazione, marketing e risorse umane",
  "financieel": "Finanza e contabilità",
  "gezondheid": "Sanità, sport e movimento",
  "horeca": "Ristorazione, turismo e servizi generali",
  "informatica": "Informatica e grafica",
  "recht": "Diritto e pubblica amministrazione",
  "landbouw": "Agricoltura e ambiente naturale",
  "techniek": "Tecnica ed edilizia",
  "onderwijs": "Istruzione ed educazione",
  "taal": "Lingue e cultura",
  "logistiek": "Logistica e trasporti",
  "zorg": "Assistenza e benessere sociale",
  "veiligheid": "Sicurezza",
  "overig": "Altro"
 },
 "uitzendAanvraag": {
  "titel": "Richiedi un contratto interinale",
  "letOp": "Attenzione!",
  "letOpTekst": "Se l'agenzia interinale ti assume, {klant} si aspetta che tu vada a lavorare.",
  "zoKop": "Come funziona",
  "stappen": [
   "La tua richiesta va a {bureau}, con il tuo nome, il tuo indirizzo e-mail e il tuo numero di telefono.",
   "L'agenzia ti contatta entro 2 giorni lavorativi per il tuo contratto interinale.",
   "Quando firmi il contratto, l'agenzia ti pianifica. Vedrai poi il lavoro in «I miei lavori»."
  ],
  "dienst": "Turno",
  "uurloon": "Paga oraria",
  "uurloonUitleg": "lorda all'ora, fissata dal contratto collettivo dell'agenzia",
  "bericht": "Vuoi far sapere qualcosa all'agenzia? (facoltativo)",
  "berichtPlaats": "Per esempio la tua esperienza o quando sei reperibile",
  "bevestig": "Conferma la tua richiesta",
  "annuleren": "Annulla",
  "verstuurdKop": "Richiesta inviata",
  "verstuurdTekst": "{bureau} ti contatterà per il tuo contratto interinale."
 }
};
