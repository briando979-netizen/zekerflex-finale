// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 0aeef2e461a5c667377b2c0983d917036ab8ac966d0746f36fe977d8a9f5eaf9
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "pt",
  "gemaakt": "2026-11-28T21:18:09.132Z",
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
 "carousel": "Bem-vindo ao ZekerFlex",
 "slideOf": "Diapositivo {n} de {total}",
 "prev": "Anterior",
 "next": "Seguinte",
 "slides": [
  {
   "title": "Trabalha onde e quando quiseres",
   "text": "Tu escolhes os trabalhos que fazes, perto de ti e nos teus horários.",
   "alt": "Barista sorridente a servir um cappuccino"
  },
  {
   "title": "Trabalhos em muitos setores",
   "text": "Restauração, logística, retalho, limpeza, cuidados e muito mais. Vê o que há e responde na app.",
   "alt": "Quatro trabalhadores flexíveis: num armazém, num recinto de eventos, numa degustação e atrás do balcão"
  },
  {
   "title": "Horas e pagamento tratados",
   "text": "As tuas horas e o teu pagamento passam pelo ZekerFlex. Para os trabalhadores é gratuito.",
   "alt": "Estafeta a olhar para o telemóvel"
  }
 ],
 "create": "Criar conta",
 "login": "Iniciar sessão",
 "back": "Voltar",
 "loginHero": {
  "title": "Bem-vindo de volta!",
  "subtitle": "Inicia sessão para continuar."
 },
 "registerHero": {
  "title": "Criar conta",
  "subtitle": "Gratuito para trabalhadores."
 }
};
