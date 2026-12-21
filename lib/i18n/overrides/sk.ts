import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Splnomocnenie na fakturáciu" },
  page: {
    noJobsBody: "ZekerFlex práve začal. Firmy sem samy pridávajú zákazky, keď potrebujú ľudí, takže či bude práca v tvojom okolí, závisí od firiem v tvojom regióne. Sleduj aplikáciu: so zapnutými upozorneniami ti môžeme poslať správu, keď bude zákazka v tvojom okolí.",
    geenEchtInBuurt: "V tvojom okolí zatiaľ nie sú žiadne zákazky. ZekerFlex práve začal a firmy samy pridávajú zákazky, keď potrebujú ľudí. Sleduj aplikáciu a zapni upozornenia, budeš to vedieť medzi prvými.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Súrne · rýchlo je niekto potrebný",
  },
};
