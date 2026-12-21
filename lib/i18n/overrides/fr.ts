import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Autorisation de facturation" },
  page: {
    noJobsBody: "ZekerFlex vient tout juste de démarrer. Les entreprises publient elles-mêmes leurs missions ici dès qu'elles ont besoin de personnel. Qu'il y ait du travail près de chez toi dépend donc des entreprises de ta région. Garde un œil sur l'appli : avec les notifications activées, nous pouvons t'envoyer un message quand une mission apparaît près de chez toi.",
    geenEchtInBuurt: "Il n'y a pas encore de missions près de chez toi. ZekerFlex vient tout juste de démarrer, et les entreprises publient elles-mêmes des missions quand elles ont besoin de personnel. Garde un œil sur l'appli et active les notifications pour être le premier ou la première à le savoir.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Urgent · quelqu'un est recherché rapidement",
  },
};
