// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: c33c7b5899bd63aec77e1c3fdcee23d77b063320575ae80bedb3bb5ec60c1e2c
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "es",
  "gemaakt": "2026-11-29T21:32:46.571Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 36,
  "vertaald": 36,
  "steekproef": {
    "gekozen": 20,
    "klopt": 20,
    "percentage": 100
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeels<WerkerKleinDict> = {
 "niveau": {
  "middelbaar": "Educación secundaria",
  "mbo": "Formación profesional (MBO)",
  "hbo": "Universidad aplicada (HBO)",
  "universiteit": "Universidad"
 },
 "richting": {
  "gedrag": "Comportamiento y sociedad",
  "economie": "Economía, empresa y gestión",
  "communicatie": "Comunicación, marketing y recursos humanos",
  "financieel": "Finanzas y contabilidad",
  "gezondheid": "Salud, deporte y actividad física",
  "horeca": "Hostelería, turismo y servicios generales",
  "informatica": "Informática y diseño gráfico",
  "recht": "Derecho y administración pública",
  "landbouw": "Agricultura y entorno natural",
  "techniek": "Técnica y construcción",
  "onderwijs": "Educación y pedagogía",
  "taal": "Lengua y cultura",
  "logistiek": "Logística y transporte",
  "zorg": "Cuidados y bienestar social",
  "veiligheid": "Seguridad",
  "overig": "Otros"
 },
 "uitzendAanvraag": {
  "titel": "Solicita un contrato de trabajo temporal",
  "letOp": "¡Atención!",
  "letOpTekst": "Si la agencia de trabajo temporal te contrata, {klant} espera que vayas a trabajar.",
  "zoKop": "Así funciona",
  "stappen": [
   "Tu solicitud se envía a {bureau}, con tu nombre, tu correo electrónico y tu número de teléfono.",
   "La agencia se pondrá en contacto contigo en un plazo de 2 días laborables sobre tu contrato temporal.",
   "Cuando firmes el contrato, la agencia te asignará turno. Verás el trabajo en «Mis trabajos»."
  ],
  "dienst": "Turno",
  "uurloon": "Salario por hora",
  "uurloonUitleg": "bruto por hora, fijado según el convenio colectivo de la agencia",
  "bericht": "¿Quieres comunicarle algo a la agencia? (opcional)",
  "berichtPlaats": "Por ejemplo, tu experiencia o cuándo se te puede localizar",
  "bevestig": "Confirma tu solicitud",
  "annuleren": "Cancelar",
  "verstuurdKop": "Solicitud enviada",
  "verstuurdTekst": "{bureau} se pondrá en contacto contigo sobre tu contrato de trabajo temporal."
 }
};
