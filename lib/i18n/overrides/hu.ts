import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Meghatalmazás számlázásra" },
  page: {
    noJobsBody: "A ZekerFlex most indult. A cégek maguk hirdetik meg itt a munkáikat, amikor munkaerőre van szükségük, így az, hogy van-e munka a közeledben, a környékbeli cégeken múlik. Figyeld az alkalmazást: bekapcsolt értesítésekkel üzenetet tudunk küldeni, ha van munka a közeledben.",
    geenEchtInBuurt: "A közeledben még nincs munka. A ZekerFlex most indult, és a cégek maguk hirdetnek meg munkát, amikor munkaerőre van szükségük. Figyeld az alkalmazást, és kapcsold be az értesítéseket, így elsőként értesülsz.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Sürgős · gyorsan kell valaki",
  },
};
