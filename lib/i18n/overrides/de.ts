import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Vollmacht zur Rechnungsstellung" },
  page: {
    noJobsBody: "ZekerFlex hat gerade erst angefangen. Unternehmen stellen ihre Jobs hier selbst ein, sobald sie Personal brauchen. Ob es in deiner Nähe Arbeit gibt, hängt also von den Unternehmen dort ab. Behalte die App im Blick: Mit aktivierten Benachrichtigungen können wir dir eine Nachricht schicken, wenn ein Job in deiner Nähe ist.",
    geenEchtInBuurt: "Es gibt noch keine Jobs in deiner Nähe. ZekerFlex hat gerade erst angefangen, und Unternehmen stellen Jobs selbst ein, wenn sie Personal brauchen. Behalte die App im Blick und aktiviere Benachrichtigungen, dann erfährst du es als Erstes.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Eilt · schnell jemand gesucht",
  },
};
