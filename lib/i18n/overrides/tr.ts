import type { FreelancerDict } from "@/lib/i18n/freelancer";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

// Verbeteringen op de gegenereerde vertaling (lib/i18n/overrides/index.ts). 29 nov 2026 (eigenaar): de lege klussenlijst
// zegt dat ZekerFlex net begonnen is en dat bedrijven zelf klussen uitzetten, dus de app in de gaten houden.
export const overrides: DiepDeels<FreelancerDict> = {
  // 16 dec 2026: het menu-item "Machtiging" is de machtiging om te factureren (lib/machtiging), geen incassomachtiging
  acct: { mandate: "Fatura kesme yetkisi" },
  page: {
    noJobsBody: "ZekerFlex yeni başladı. Şirketler personele ihtiyaç duyduklarında işlerini burada kendileri yayınlıyor; yani yakınında iş olup olmaması bölgendeki şirketlere bağlı. Uygulamayı takip et: bildirimler açıkken yakınında bir iş çıktığında sana mesaj gönderebiliriz.",
    geenEchtInBuurt: "Yakınında henüz iş yok. ZekerFlex yeni başladı ve şirketler personele ihtiyaç duyduklarında işleri kendileri yayınlıyor. Uygulamayı takip et ve bildirimleri aç, ilk sen haberdar ol.",
  },
  card: {
    // 21 dec 2026: het label op een klus met een open spoedoproep (lib/spoed/regels.ts)
    spoed: "Acil · hemen biri lazım",
  },
};
