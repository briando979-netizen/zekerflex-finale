import { BASIS_LOCALES, type BasisLocale, type Locale } from "@/lib/i18n/config";

// De mail "je factuur is ingetrokken" (16 dec 2026, lib/claims/factuur-intrekken.ts): een annuleringsfactuur die een werker
// kreeg voor een klus die het bedrijf zelf al had geannuleerd. Door een fout in "Mijn werk" stond die klus nog bij hem
// ingepland en lukte afzeggen niet op tijd. In de vijf handgemaakte talen; een machinetaal krijgt Engels. Puur bestand.
// Machine-assisted translations: native-speaker review recommended.

export interface FactuurIntrekkenTekst {
  subject: string;
  hoi: string;
  alinea1: string;
  alinea2: string;
  slot: string;
}

export const FACTUUR_INTREKKEN: Record<BasisLocale, FactuurIntrekkenTekst> = {
  nl: {
    subject: "Je factuur {nummer} is ingetrokken",
    hoi: "Hoi {naam},",
    alinea1:
      "We stuurden je een factuur van {bedrag} omdat je de klus \"{klus}\" te laat zou hebben afgezegd. Dat was onze fout: het bedrijf had deze klus al geannuleerd, maar door een fout in onze app stond hij nog bij jou en lukte afzeggen niet.",
    alinea2: "We hebben de factuur ingetrokken. Je hoeft niets te betalen en het telt niet mee voor je betrouwbaarheid.",
    slot: "Sorry voor het ongemak. Team ZekerFlex",
  },
  en: {
    subject: "Your invoice {nummer} has been cancelled",
    hoi: "Hi {naam},",
    alinea1:
      "We sent you an invoice of {bedrag} for cancelling the shift \"{klus}\" too late. That was our mistake: the client had already cancelled this shift, but a fault in our app still showed it to you and cancelling did not work.",
    alinea2: "We have cancelled the invoice. You do not have to pay anything, and it does not count against your reliability.",
    slot: "Sorry for the trouble. Team ZekerFlex",
  },
  pl: {
    subject: "Twoja faktura {nummer} została anulowana",
    hoi: "Cześć {naam},",
    alinea1:
      "Wysłaliśmy Ci fakturę na kwotę {bedrag} za zbyt późne odwołanie zlecenia \"{klus}\". To był nasz błąd: firma już wcześniej anulowała to zlecenie, ale przez błąd w naszej aplikacji nadal było ono u Ciebie i nie dało się go odwołać.",
    alinea2: "Anulowaliśmy fakturę. Nie musisz nic płacić i nie wpływa to na Twoją ocenę rzetelności.",
    slot: "Przepraszamy za kłopot. Zespół ZekerFlex",
  },
  ro: {
    subject: "Factura ta {nummer} a fost anulată",
    hoi: "Salut {naam},",
    alinea1:
      "Ți-am trimis o factură de {bedrag} pentru că ai fi anulat prea târziu tura \"{klus}\". A fost greșeala noastră: firma anulase deja această tură, dar din cauza unei erori în aplicația noastră ea apărea încă la tine și anularea nu a funcționat.",
    alinea2: "Am anulat factura. Nu trebuie să plătești nimic și nu contează pentru fiabilitatea ta.",
    slot: "Ne pare rău pentru neplăcere. Echipa ZekerFlex",
  },
  uk: {
    subject: "Ваш рахунок {nummer} скасовано",
    hoi: "Привіт, {naam}!",
    alinea1:
      "Ми надіслали вам рахунок на {bedrag} за те, що ви нібито запізно скасували зміну \"{klus}\". Це була наша помилка: компанія вже скасувала цю зміну, але через збій у нашому застосунку вона все ще була у вас, і скасувати її не вдавалося.",
    alinea2: "Ми скасували рахунок. Вам нічого не потрібно платити, і це не впливає на вашу надійність.",
    slot: "Перепрошуємо за незручності. Команда ZekerFlex",
  },
};

export function factuurIntrekkenTekst(taal: Locale): FactuurIntrekkenTekst {
  return (BASIS_LOCALES as readonly string[]).includes(taal) ? FACTUUR_INTREKKEN[taal as BasisLocale] : FACTUUR_INTREKKEN.en;
}
