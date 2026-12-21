import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Zmocnění k fakturaci" },
  page: {
    noJobsBody: "ZekerFlex právě začal. Firmy sem samy přidávají zakázky, když potřebují lidi, takže jestli bude práce u tebe poblíž, záleží na firmách ve tvém regionu. Sleduj aplikaci: se zapnutými upozorněními ti můžeme poslat zprávu, když bude zakázka u tebe poblíž.",
    geenEchtInBuurt: "U tebe poblíž zatím nejsou žádné zakázky. ZekerFlex právě začal a firmy samy přidávají zakázky, když potřebují lidi. Sleduj aplikaci a zapni upozornění, dozvíš se to jako první.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Spěchá · rychle je někdo potřeba",
  },
};
