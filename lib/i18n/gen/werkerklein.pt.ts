// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 5858be3e92aefde23a36519bcf84868cb403f25509abb177fd806b374b484fa4
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "pt",
  "gemaakt": "2026-11-29T21:32:46.581Z",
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
  "middelbaar": "Ensino secundário",
  "mbo": "Ensino profissional (MBO)",
  "hbo": "Politécnico (HBO)",
  "universiteit": "Universidade"
 },
 "richting": {
  "gedrag": "Comportamento e sociedade",
  "economie": "Economia, gestão de empresas e administração",
  "communicatie": "Comunicação, marketing e recursos humanos",
  "financieel": "Finanças e contabilidade",
  "gezondheid": "Saúde, desporto e atividade física",
  "horeca": "Restauração, turismo e serviços de apoio",
  "informatica": "Informática e design gráfico",
  "recht": "Direito e administração pública",
  "landbouw": "Agricultura e ambiente natural",
  "techniek": "Técnica e construção",
  "onderwijs": "Educação e pedagogia",
  "taal": "Língua e cultura",
  "logistiek": "Logística e transportes",
  "zorg": "Cuidados e bem-estar social",
  "veiligheid": "Segurança",
  "overig": "Outros"
 },
 "uitzendAanvraag": {
  "titel": "Pede um contrato de trabalho temporário",
  "letOp": "Atenção!",
  "letOpTekst": "Se a agência de trabalho temporário te contratar, {klant} conta que vás trabalhar.",
  "zoKop": "Como funciona",
  "stappen": [
   "O teu pedido é enviado para {bureau}, com o teu nome, e-mail e número de telefone.",
   "A agência contacta-te em 2 dias úteis sobre o teu contrato de trabalho temporário.",
   "Assim que assinares o contrato, a agência faz o teu planeamento. Depois vês o trabalho em «Os meus trabalhos»."
  ],
  "dienst": "Turno",
  "uurloon": "Salário por hora",
  "uurloonUitleg": "bruto por hora, fixado segundo o contrato coletivo da agência",
  "bericht": "Queres dizer alguma coisa à agência? (opcional)",
  "berichtPlaats": "Por exemplo, a tua experiência ou quando estás contactável",
  "bevestig": "Confirma o teu pedido",
  "annuleren": "Cancelar",
  "verstuurdKop": "Pedido enviado",
  "verstuurdTekst": "{bureau} vai contactar-te sobre o teu contrato de trabalho temporário."
 }
};
