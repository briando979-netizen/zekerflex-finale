// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 446ebbd0df08e0be9bd49dc309972822f905577af3882fc8a93f3271de651788
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "bg",
  "gemaakt": "2026-11-29T21:32:46.599Z",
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
  "middelbaar": "Средно училище",
  "mbo": "Професионално образование (MBO)",
  "hbo": "Приложни науки (HBO)",
  "universiteit": "Университет"
 },
 "richting": {
  "gedrag": "Поведение и общество",
  "economie": "Икономика, бизнес администрация и мениджмънт",
  "communicatie": "Комуникации, маркетинг и персонал",
  "financieel": "Финанси и счетоводство",
  "gezondheid": "Здравеопазване, спорт и движение",
  "horeca": "Хотелиерство, туризъм и обслужване на обекти",
  "informatica": "Информатика и графичен дизайн",
  "recht": "Право и управление",
  "landbouw": "Земеделие и природна среда",
  "techniek": "Техника и строителство",
  "onderwijs": "Образование и възпитание",
  "taal": "Език и култура",
  "logistiek": "Логистика и транспорт",
  "zorg": "Грижи и социални дейности",
  "veiligheid": "Сигурност",
  "overig": "Друго"
 },
 "uitzendAanvraag": {
  "titel": "Поискай договор за временна работа",
  "letOp": "Внимание!",
  "letOpTekst": "Ако агенцията за временна работа те наеме, {klant} очаква да дойдеш на работа.",
  "zoKop": "Как става",
  "stappen": [
   "Заявката ти се изпраща до {bureau} с твоето име, имейл адрес и телефонен номер.",
   "Агенцията ще се свърже с теб до 2 работни дни относно договора ти за временна работа.",
   "Подпишеш ли договора, агенцията те планира. После виждаш задачата в „Моите задачи“."
  ],
  "dienst": "Смяна",
  "uurloon": "Часова ставка",
  "uurloonUitleg": "бруто на час, определена по колективния трудов договор на агенцията",
  "bericht": "Искаш ли да кажеш нещо на агенцията? (по желание)",
  "berichtPlaats": "Например опита ти или кога си на разположение",
  "bevestig": "Потвърди заявката си",
  "annuleren": "Отказ",
  "verstuurdKop": "Заявката е изпратена",
  "verstuurdTekst": "{bureau} ще се свърже с теб относно договора ти за временна работа."
 }
};
