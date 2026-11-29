// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 413b475ecbbc0b477aeb55c673f0bf3f8e58a09a5fd23a41ebb2d2912d407f5b
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "lt",
  "gemaakt": "2026-11-28T21:18:10.734Z",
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
 "lang": "Kalba",
 "carousel": "Sveiki atvykę į ZekerFlex",
 "slideOf": "Skaidrė {n} iš {total}",
 "prev": "Ankstesnė",
 "next": "Kita",
 "slides": [
  {
   "title": "Dirbk kur ir kada nori",
   "text": "Pats renkiesi, kokius darbus atlikti – netoli tavęs ir tau patogiu laiku.",
   "alt": "Besišypsanti baristė pila kapučino"
  },
  {
   "title": "Darbai daugelyje sričių",
   "text": "Maitinimas, logistika, mažmeninė prekyba, valymas, priežiūra ir dar daugiau. Pažiūrėk, kas siūloma, ir pateik paraišką programėlėje.",
   "alt": "Keturi lankstūs darbuotojai: sandėlyje, renginių vietoje, degustacijoje ir už baro"
  },
  {
   "title": "Valandos ir išmokos sutvarkytos",
   "text": "Tavo valandos ir išmokos tvarkomos per ZekerFlex. Darbuotojams tai nemokama.",
   "alt": "Kurjeris žiūri į savo telefoną"
  }
 ],
 "create": "Susikurti paskyrą",
 "login": "Prisijungti",
 "back": "Atgal",
 "loginHero": {
  "title": "Sveiki sugrįžę!",
  "subtitle": "Prisijunk, kad tęstum."
 },
 "registerHero": {
  "title": "Susikurti paskyrą",
  "subtitle": "Darbuotojams nemokama."
 }
};
