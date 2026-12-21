import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Pilnvara izrakstīt rēķinus" },
  page: {
    noJobsBody: "ZekerFlex tikko ir sācis darboties. Uzņēmumi paši šeit publicē darbus, kad tiem vajag darbiniekus, tāpēc tas, vai tavā tuvumā ir darbs, ir atkarīgs no uzņēmumiem tavā reģionā. Seko līdzi lietotnei: ar ieslēgtiem paziņojumiem varam tev nosūtīt ziņu, kad tavā tuvumā parādās darbs.",
    geenEchtInBuurt: "Tavā tuvumā vēl nav darbu. ZekerFlex tikko ir sācis darboties, un uzņēmumi paši publicē darbus, kad tiem vajag darbiniekus. Seko līdzi lietotnei un ieslēdz paziņojumus, tad tu to uzzināsi vispirms.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Steidzami · ātri vajadzīgs cilvēks",
  },
};
