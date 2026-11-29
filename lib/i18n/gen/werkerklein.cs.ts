// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: c661e06859cf77b6263ab5d919b17e1aabe446941b10dfdcee63b7a41ef1450c
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "cs",
  "gemaakt": "2026-11-29T21:32:46.643Z",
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
  "middelbaar": "Střední škola",
  "mbo": "Odborné vzdělání (MBO)",
  "hbo": "Odborná vysoká škola (HBO)",
  "universiteit": "Univerzita"
 },
 "richting": {
  "gedrag": "Chování a společnost",
  "economie": "Ekonomie, podnikové hospodářství a management",
  "communicatie": "Komunikace, marketing a personalistika",
  "financieel": "Finance a účetnictví",
  "gezondheid": "Zdravotnictví, sport a pohyb",
  "horeca": "Pohostinství, cestovní ruch a správa budov",
  "informatica": "Informatika a grafický design",
  "recht": "Právo a veřejná správa",
  "landbouw": "Zemědělství a přírodní prostředí",
  "techniek": "Technika a stavebnictví",
  "onderwijs": "Vzdělávání a výchova",
  "taal": "Jazyk a kultura",
  "logistiek": "Logistika a doprava",
  "zorg": "Péče a sociální služby",
  "veiligheid": "Bezpečnost",
  "overig": "Ostatní"
 },
 "uitzendAanvraag": {
  "titel": "Požádej o smlouvu s agenturou práce",
  "letOp": "Pozor!",
  "letOpTekst": "Pokud tě agentura přijme, {klant} počítá s tím, že přijdeš pracovat.",
  "zoKop": "Jak to funguje",
  "stappen": [
   "Tvoje žádost se jménem, e-mailem a telefonním číslem putuje agentuře: {bureau}.",
   "Agentura se ti ozve do 2 pracovních dnů ohledně tvé smlouvy.",
   "Až smlouvu podepíšeš, agentura tě naplánuje. Zakázku pak uvidíš v části „Moje zakázky“."
  ],
  "dienst": "Směna",
  "uurloon": "Hodinová mzda",
  "uurloonUitleg": "hrubá za hodinu, stanovená podle kolektivní smlouvy agentury",
  "bericht": "Chceš agentuře něco sdělit? (nepovinné)",
  "berichtPlaats": "Například tvoje zkušenosti nebo kdy se ti dá dovolat",
  "bevestig": "Potvrď svou žádost",
  "annuleren": "Zrušit",
  "verstuurdKop": "Žádost odeslána",
  "verstuurdTekst": "Ohledně tvé smlouvy se ti ozve {bureau}."
 }
};
