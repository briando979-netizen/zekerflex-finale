import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Упълномощаване за фактуриране" },
  page: {
    noJobsBody: "ZekerFlex току-що стартира. Фирмите сами публикуват задачи тук, когато имат нужда от хора, така че дали има работа близо до теб зависи от фирмите в твоя район. Следи приложението: с включени известия можем да ти пишем, когато има задача близо до теб.",
    geenEchtInBuurt: "Още няма задачи близо до теб. ZekerFlex току-що стартира, а фирмите сами публикуват задачи, когато имат нужда от хора. Следи приложението и включи известията, за да научиш първи.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Спешно · бързо трябва човек",
  },
};
