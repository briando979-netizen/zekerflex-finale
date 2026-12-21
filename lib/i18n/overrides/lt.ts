import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Įgaliojimas išrašyti sąskaitas" },
  page: {
    noJobsBody: "ZekerFlex ką tik pradėjo veiklą. Įmonės čia pačios skelbia darbus, kai joms reikia darbuotojų, todėl tai, ar netoli tavęs bus darbo, priklauso nuo tavo regiono įmonių. Sek programėlę: įjungus pranešimus galime atsiųsti tau žinutę, kai netoli tavęs atsiranda darbas.",
    geenEchtInBuurt: "Netoli tavęs darbų dar nėra. ZekerFlex ką tik pradėjo veiklą, o įmonės pačios skelbia darbus, kai joms reikia darbuotojų. Sek programėlę ir įjunk pranešimus, tada sužinosi pirmiausia.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Skubu · greitai reikia žmogaus",
  },
};
