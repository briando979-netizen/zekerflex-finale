import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Доверенность на выставление счетов" },
  page: {
    noJobsBody: "ZekerFlex только начал работу. Компании сами размещают здесь заказы, когда им нужны люди, поэтому есть ли работа рядом с тобой, зависит от компаний в твоём регионе. Следи за приложением: если включить уведомления, мы сможем написать тебе, когда рядом с тобой появится заказ.",
    geenEchtInBuurt: "Рядом с тобой пока нет заказов. ZekerFlex только начал работу, а компании сами размещают заказы, когда им нужны люди. Следи за приложением и включи уведомления — так ты узнаешь первым.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Срочно · быстро нужен человек",
  },
};
