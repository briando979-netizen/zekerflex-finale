// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 572b4240975a61105af108aca82c733032372fa6825e652f7c134a7f123f622c
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "ru",
  "gemaakt": "2026-11-28T21:18:13.335Z",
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
 "lang": "Язык",
 "carousel": "Добро пожаловать в ZekerFlex",
 "slideOf": "Слайд {n} из {total}",
 "prev": "Предыдущий",
 "next": "Далее",
 "slides": [
  {
   "title": "Работай где и когда хочешь",
   "text": "Ты сам выбираешь, какие заказы брать, — рядом с тобой и в удобное время.",
   "alt": "Улыбающаяся бариста наливает капучино"
  },
  {
   "title": "Заказы во многих сферах",
   "text": "Общепит, логистика, розница, уборка, уход и многое другое. Посмотри, что есть, и откликайся в приложении.",
   "alt": "Четверо работников на гибком графике: на складе, на площадке мероприятия, на дегустации и за барной стойкой"
  },
  {
   "title": "Часы и выплаты под контролем",
   "text": "Твои часы и выплаты проходят через ZekerFlex. Для работников это бесплатно.",
   "alt": "Курьер смотрит в свой телефон"
  }
 ],
 "create": "Создать аккаунт",
 "login": "Войти",
 "back": "Назад",
 "loginHero": {
  "title": "С возвращением!",
  "subtitle": "Войди, чтобы продолжить."
 },
 "registerHero": {
  "title": "Создать аккаунт",
  "subtitle": "Бесплатно для работников."
 }
};
