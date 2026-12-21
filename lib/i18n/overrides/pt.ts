import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Autorização de faturação" },
  page: {
    noJobsBody: "A ZekerFlex começou há pouco tempo. As empresas publicam aqui os seus próprios trabalhos quando precisam de pessoal, por isso haver trabalho perto de ti depende das empresas da tua zona. Vai espreitando a app: com as notificações ativas, podemos enviar-te uma mensagem quando houver um trabalho perto de ti.",
    geenEchtInBuurt: "Ainda não há trabalhos perto de ti. A ZekerFlex começou há pouco tempo e as empresas publicam elas próprias os trabalhos quando precisam de pessoal. Vai espreitando a app e ativa as notificações para saberes em primeira mão.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Urgente · é preciso alguém depressa",
  },
};
