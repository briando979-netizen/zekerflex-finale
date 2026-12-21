import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Εξουσιοδότηση τιμολόγησης" },
  page: {
    noJobsBody: "Το ZekerFlex μόλις ξεκίνησε. Οι επιχειρήσεις δημοσιεύουν μόνες τους δουλειές εδώ όταν χρειάζονται προσωπικό, οπότε το αν υπάρχει δουλειά κοντά σου εξαρτάται από τις επιχειρήσεις της περιοχής σου. Έχε το νου σου στην εφαρμογή: με ενεργές ειδοποιήσεις μπορούμε να σου στείλουμε μήνυμα όταν υπάρχει δουλειά κοντά σου.",
    geenEchtInBuurt: "Δεν υπάρχουν ακόμα δουλειές κοντά σου. Το ZekerFlex μόλις ξεκίνησε και οι επιχειρήσεις δημοσιεύουν μόνες τους δουλειές όταν χρειάζονται προσωπικό. Έχε το νου σου στην εφαρμογή και ενεργοποίησε τις ειδοποιήσεις για να ενημερωθείς πρώτος.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Επείγον · χρειάζεται κάποιος γρήγορα",
  },
};
