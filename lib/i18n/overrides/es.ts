import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Autorización de facturación" },
  page: {
    noJobsBody: "ZekerFlex acaba de empezar. Las empresas publican aquí sus propios trabajos cuando necesitan personal, así que si hay trabajo cerca de ti depende de las empresas de tu zona. Echa un ojo a la app: con las notificaciones activadas podemos mandarte un mensaje cuando haya un trabajo cerca de ti.",
    geenEchtInBuurt: "Todavía no hay trabajos cerca de ti. ZekerFlex acaba de empezar y las empresas publican ellas mismas los trabajos cuando necesitan personal. Echa un ojo a la app y activa las notificaciones para ser el primero en enterarte.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Urgente · se necesita a alguien pronto",
  },
};
