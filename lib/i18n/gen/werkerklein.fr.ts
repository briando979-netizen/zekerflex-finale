// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 99cc03f490c663e8c681ba3e38aabb4e30052d5b3839f55e3c9add78cc18f87f
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "fr",
  "gemaakt": "2026-11-29T21:32:46.558Z",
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
  "middelbaar": "Enseignement secondaire",
  "mbo": "Formation professionnelle (MBO)",
  "hbo": "Haute école spécialisée (HBO)",
  "universiteit": "Université"
 },
 "richting": {
  "gedrag": "Comportement et société",
  "economie": "Économie, gestion d'entreprise et management",
  "communicatie": "Communication, marketing et RH",
  "financieel": "Finance et comptabilité",
  "gezondheid": "Santé, sport et mouvement",
  "horeca": "Hôtellerie-restauration, tourisme et services généraux",
  "informatica": "Informatique et design graphique",
  "recht": "Droit et administration publique",
  "landbouw": "Agriculture et environnement naturel",
  "techniek": "Technique et construction",
  "onderwijs": "Enseignement et éducation",
  "taal": "Langues et culture",
  "logistiek": "Logistique et transport",
  "zorg": "Soins et aide sociale",
  "veiligheid": "Sécurité",
  "overig": "Autre"
 },
 "uitzendAanvraag": {
  "titel": "Demander un contrat d'intérim",
  "letOp": "Attention !",
  "letOpTekst": "Si l'agence d'intérim t'embauche, {klant} compte sur toi pour venir travailler.",
  "zoKop": "Comment ça marche",
  "stappen": [
   "Ta demande est envoyée à {bureau}, avec ton nom, ton adresse e-mail et ton numéro de téléphone.",
   "L'agence te contacte sous 2 jours ouvrés au sujet de ton contrat d'intérim.",
   "Une fois ton contrat signé, l'agence te planifie. Tu verras alors la mission dans « Mes missions »."
  ],
  "dienst": "Créneau",
  "uurloon": "Salaire horaire",
  "uurloonUitleg": "brut par heure, fixé selon la convention collective de l'agence",
  "bericht": "Veux-tu faire savoir quelque chose à l'agence ? (facultatif)",
  "berichtPlaats": "Par exemple ton expérience ou quand on peut te joindre",
  "bevestig": "Confirme ta demande",
  "annuleren": "Annuler",
  "verstuurdKop": "Demande envoyée",
  "verstuurdTekst": "{bureau} te contactera au sujet de ton contrat d'intérim."
 }
};
