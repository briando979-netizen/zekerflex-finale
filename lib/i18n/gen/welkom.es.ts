// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 2b9c0a67124e735f95340da8445a4d6df0703ca00eeab48c466b625b95802342
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "es",
  "gemaakt": "2026-11-28T21:18:08.770Z",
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
 "lang": "Idioma",
 "carousel": "Bienvenido a ZekerFlex",
 "slideOf": "Diapositiva {n} de {total}",
 "prev": "Anterior",
 "next": "Siguiente",
 "slides": [
  {
   "title": "Trabaja donde y cuando quieras",
   "text": "Tú eliges qué trabajos haces, cerca de ti y en tus horarios.",
   "alt": "Barista sonriente sirviendo un capuchino"
  },
  {
   "title": "Trabajos en muchos sectores",
   "text": "Hostelería, logística, comercio, limpieza, cuidados y más. Mira lo que hay y responde en la app.",
   "alt": "Cuatro trabajadores flexibles: en un almacén, en un recinto de eventos, en una cata y detrás de la barra"
  },
  {
   "title": "Horas y pago resueltos",
   "text": "Tus horas y tu pago pasan por ZekerFlex. Para los trabajadores es gratis.",
   "alt": "Repartidor mirando su teléfono"
  }
 ],
 "create": "Crear cuenta",
 "login": "Iniciar sesión",
 "back": "Volver",
 "loginHero": {
  "title": "¡Bienvenido de nuevo!",
  "subtitle": "Inicia sesión para continuar."
 },
 "registerHero": {
  "title": "Crear cuenta",
  "subtitle": "Gratis para trabajadores."
 }
};
