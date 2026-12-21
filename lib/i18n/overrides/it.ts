import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Autorizzazione alla fatturazione" },
  page: {
    noJobsBody: "ZekerFlex è appena partito. Le aziende pubblicano qui i propri lavori quando hanno bisogno di personale, quindi se c'è lavoro vicino a te dipende dalle aziende della tua zona. Tieni d'occhio l'app: con le notifiche attive possiamo mandarti un messaggio quando c'è un lavoro vicino a te.",
    geenEchtInBuurt: "Non ci sono ancora lavori vicino a te. ZekerFlex è appena partito e le aziende pubblicano da sole i lavori quando hanno bisogno di personale. Tieni d'occhio l'app e attiva le notifiche: lo saprai subito.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Urgente · serve qualcuno subito",
  },
};
