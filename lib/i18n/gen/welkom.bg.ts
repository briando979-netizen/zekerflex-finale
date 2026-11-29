// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 350a9811f027f74d13a277c06e3fb65ee3c8e16c8c18b9b2a986c3e2cdb49416
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "bg",
  "gemaakt": "2026-11-28T21:18:09.963Z",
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
 "lang": "Език",
 "carousel": "Добре дошли в ZekerFlex",
 "slideOf": "Слайд {n} от {total}",
 "prev": "Предишен",
 "next": "Напред",
 "slides": [
  {
   "title": "Работи където и когато искаш",
   "text": "Ти избираш какви задачи да поемеш – близо до теб и в удобно за теб време.",
   "alt": "Усмихната бариста налива капучино"
  },
  {
   "title": "Задачи в много сектори",
   "text": "Ресторантьорство, логистика, търговия, почистване, грижи и още. Виж какво има и кандидатствай в приложението.",
   "alt": "Четирима гъвкави работници: в склад, на терен за събития, на дегустация и зад бара"
  },
  {
   "title": "Часове и изплащане – уредени",
   "text": "Часовете и изплащането ти минават през ZekerFlex. За работниците е безплатно.",
   "alt": "Куриер гледа телефона си"
  }
 ],
 "create": "Създай акаунт",
 "login": "Вход",
 "back": "Назад",
 "loginHero": {
  "title": "Добре дошъл отново!",
  "subtitle": "Влез, за да продължиш."
 },
 "registerHero": {
  "title": "Създай акаунт",
  "subtitle": "Безплатно за работници."
 }
};
