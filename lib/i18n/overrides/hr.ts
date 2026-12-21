import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Ovlaštenje za izdavanje računa" },
  page: {
    noJobsBody: "ZekerFlex je tek počeo s radom. Tvrtke ovdje same objavljuju poslove kad im treba osoblje, pa to ima li posla u tvojoj blizini ovisi o tvrtkama u tvojoj regiji. Prati aplikaciju: s uključenim obavijestima možemo ti poslati poruku kad se pojavi posao u tvojoj blizini.",
    geenEchtInBuurt: "U tvojoj blizini još nema poslova. ZekerFlex je tek počeo s radom, a tvrtke same objavljuju poslove kad im treba osoblje. Prati aplikaciju i uključi obavijesti, pa ćeš prvi saznati.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Hitno · brzo je netko potreban",
  },
};
