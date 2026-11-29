// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: c453e521ae83e9fe8679e21b612677dc88b701917efb3b949dc3b8c5af8cdd6c
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "cs",
  "gemaakt": "2026-11-28T21:18:11.897Z",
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
 "carousel": "Vítej v ZekerFlex",
 "slideOf": "Snímek {n} z {total}",
 "prev": "Předchozí",
 "next": "Další",
 "slides": [
  {
   "title": "Pracuj kde a kdy chceš",
   "text": "Sám si vybíráš, jaké zakázky děláš – ve svém okolí a ve svém čase.",
   "alt": "Usměvavá baristka nalévá cappuccino"
  },
  {
   "title": "Zakázky v mnoha oborech",
   "text": "Gastro, logistika, maloobchod, úklid, péče a další. Podívej se, co je k dispozici, a reaguj v aplikaci.",
   "alt": "Čtyři flexibilní pracovníci: ve skladu, v areálu akce, na ochutnávce a za barem"
  },
  {
   "title": "Hodiny a výplata vyřízené",
   "text": "Tvoje hodiny a výplata jdou přes ZekerFlex. Pro pracovníky je to zdarma.",
   "alt": "Kurýr se dívá do telefonu"
  }
 ],
 "create": "Vytvořit účet",
 "login": "Přihlásit se",
 "back": "Zpět",
 "loginHero": {
  "title": "Vítej zpět!",
  "subtitle": "Přihlas se a pokračuj."
 },
 "registerHero": {
  "title": "Vytvořit účet",
  "subtitle": "Pro pracovníky zdarma."
 }
};
