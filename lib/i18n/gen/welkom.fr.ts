// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 3c036d1f714285d757db4e828cb5e5cd8ae3dd82923898725eaad6e9ab2c045b
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "fr",
  "gemaakt": "2026-11-28T21:18:08.329Z",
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
 "lang": "Langue",
 "carousel": "Bienvenue sur ZekerFlex",
 "slideOf": "Diapositive {n} sur {total}",
 "prev": "Précédent",
 "next": "Suivant",
 "slides": [
  {
   "title": "Travaille où et quand tu veux",
   "text": "Tu choisis les missions que tu fais, près de chez toi et à tes horaires.",
   "alt": "Barista souriante qui verse un cappuccino"
  },
  {
   "title": "Des missions dans de nombreux secteurs",
   "text": "Hôtellerie-restauration, logistique, commerce, nettoyage, soins et plus encore. Regarde ce qui est disponible et réponds dans l’appli.",
   "alt": "Quatre travailleurs flexibles : dans un entrepôt, sur un site d’événement, lors d’une dégustation et derrière le bar"
  },
  {
   "title": "Heures et paiement réglés",
   "text": "Tes heures et ton paiement passent par ZekerFlex. C’est gratuit pour les travailleurs.",
   "alt": "Livreur qui regarde son téléphone"
  }
 ],
 "create": "Créer un compte",
 "login": "Se connecter",
 "back": "Retour",
 "loginHero": {
  "title": "Bon retour !",
  "subtitle": "Connecte-toi pour continuer."
 },
 "registerHero": {
  "title": "Créer un compte",
  "subtitle": "Gratuit pour les travailleurs."
 }
};
