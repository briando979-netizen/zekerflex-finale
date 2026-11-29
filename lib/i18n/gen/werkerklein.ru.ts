// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 467d9faefc9c8359b9261fca2d973e2f9a60da39d7c99935b960f39b822ebbe7
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "ru",
  "gemaakt": "2026-11-29T21:32:46.681Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 36,
  "vertaald": 36,
  "steekproef": {
    "gekozen": 20,
    "klopt": 18,
    "percentage": 90
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeels<WerkerKleinDict> = {
 "niveau": {
  "middelbaar": "Средняя школа",
  "mbo": "Среднее профессиональное (MBO)",
  "hbo": "Вуз прикладных наук (HBO)",
  "universiteit": "Университет"
 },
 "richting": {
  "gedrag": "Поведение и общество",
  "economie": "Экономика, бизнес-администрирование и менеджмент",
  "communicatie": "Коммуникации, маркетинг и персонал",
  "financieel": "Финансы и бухгалтерия",
  "gezondheid": "Здравоохранение, спорт и движение",
  "horeca": "Гостеприимство, туризм и эксплуатация зданий",
  "informatica": "Информатика и графический дизайн",
  "recht": "Право и управление",
  "landbouw": "Сельское хозяйство и природная среда",
  "techniek": "Техника и строительство",
  "onderwijs": "Образование и воспитание",
  "taal": "Язык и культура",
  "logistiek": "Логистика и транспорт",
  "zorg": "Уход и социальное обеспечение",
  "veiligheid": "Безопасность",
  "overig": "Другое"
 },
 "uitzendAanvraag": {
  "titel": "Запроси договор временной работы",
  "letOp": "Внимание!",
  "letOpTekst": "Если агентство временной занятости возьмёт тебя, {klant} ждёт, что ты выйдешь на работу.",
  "zoKop": "Как это работает",
  "stappen": [
   "Твоя заявка с твоим именем, адресом электронной почты и номером телефона уходит в агентство: {bureau}.",
   "Агентство свяжется с тобой в течение 2 рабочих дней по поводу договора временной работы.",
   "Подпишешь договор — агентство поставит тебя в график. Работу ты увидишь в разделе «Мои задания»."
  ],
  "dienst": "Смена",
  "uurloon": "Почасовая ставка",
  "uurloonUitleg": "брутто за час, фиксированная по коллективному договору агентства",
  "bericht": "Хочешь что-то сообщить агентству? (необязательно)",
  "berichtPlaats": "Например, твой опыт или когда с тобой можно связаться",
  "bevestig": "Подтверди заявку",
  "annuleren": "Отмена",
  "verstuurdKop": "Заявка отправлена",
  "verstuurdTekst": "По поводу договора временной работы с тобой свяжется {bureau}."
 }
};
