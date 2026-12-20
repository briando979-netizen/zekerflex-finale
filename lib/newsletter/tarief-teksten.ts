import { type BasisLocale } from "@/lib/i18n/config";

// De eenmalige nieuwsbrief over het verhoogde minimum-uurtarief (19 dec 2026, eigenaar: "Zorg dat het minimum niet meer € 16,20
// is maar € 16,50 per uur, en stuur iedereen een mail met de wijziging"). Het tarief zelf staat live in de app
// (MIN_SHIFT_RATE_CENTS in lib/env.ts, nu 1650); deze tekst zegt er niets méér over dan het tariefscherm. In de vijf handgemaakte
// talen; een andere taal krijgt Engels (lib/i18n/config.ts, basisLocale). {naam} wordt per werker ingevuld. Puur bestand.
// Machine-assisted translations: native-speaker review recommended.

export interface TariefMailTekst {
  subject: string;
  /** Platte tekst met één plaatshouder {naam}; newsletterBroadcastEmail maakt er HTML van. */
  body: string;
}

export const TARIEF_MAIL: Record<BasisLocale, TariefMailTekst> = {
  nl: {
    subject: "Het minimum-uurtarief is verhoogd naar € 16,50",
    body:
      "Hoi {naam},\n\n" +
      "Goed nieuws! Het minimum-uurtarief bij ZekerFlex is verhoogd van € 16,20 naar € 16,50 per uur.\n\n" +
      "Je hoeft hier zelf niets voor te doen — nieuwe klussen gaan automatisch uit van dit nieuwe minimum.\n\n" +
      "Bedankt dat je bij ZekerFlex werkt.\n\n" +
      "Team ZekerFlex",
  },
  en: {
    subject: "The minimum hourly rate has gone up to € 16.50",
    body:
      "Hi {naam},\n\n" +
      "Good news! The minimum hourly rate at ZekerFlex has gone up from € 16.20 to € 16.50 per hour.\n\n" +
      "You don't have to do anything — new jobs automatically use this new minimum.\n\n" +
      "Thanks for working with ZekerFlex.\n\n" +
      "The ZekerFlex team",
  },
  pl: {
    subject: "Minimalna stawka godzinowa wzrosła do 16,50 €",
    body:
      "Cześć {naam},\n\n" +
      "Dobra wiadomość! Minimalna stawka godzinowa w ZekerFlex wzrosła z 16,20 € do 16,50 € za godzinę.\n\n" +
      "Nie musisz nic robić — nowe zlecenia automatycznie korzystają z tej nowej stawki minimalnej.\n\n" +
      "Dziękujemy, że pracujesz z ZekerFlex.\n\n" +
      "Zespół ZekerFlex",
  },
  ro: {
    subject: "Tariful minim pe oră a crescut la 16,50 €",
    body:
      "Salut {naam},\n\n" +
      "Vești bune! Tariful minim pe oră la ZekerFlex a crescut de la 16,20 € la 16,50 € pe oră.\n\n" +
      "Nu trebuie să faci nimic — lucrările noi folosesc automat acest nou minim.\n\n" +
      "Mulțumim că lucrezi cu ZekerFlex.\n\n" +
      "Echipa ZekerFlex",
  },
  uk: {
    subject: "Мінімальна погодинна ставка зросла до 16,50 €",
    body:
      "Привіт, {naam},\n\n" +
      "Гарні новини! Мінімальна погодинна ставка в ZekerFlex зросла з 16,20 € до 16,50 € за годину.\n\n" +
      "Тобі нічого не треба робити — нові замовлення автоматично використовують цей новий мінімум.\n\n" +
      "Дякуємо, що працюєш із ZekerFlex.\n\n" +
      "Команда ZekerFlex",
  },
};

/** De tekst voor deze taal; de aanroeper brengt een machinetaal eerst met basisLocale terug tot een van de vijf. */
export function tariefMailTekst(taal: BasisLocale): TariefMailTekst {
  return TARIEF_MAIL[taal];
}

/** Het onderwerp in het Nederlands (voor de campagne in Beheer → Nieuwsbrief). */
export function tariefOnderwerpNl(): string {
  return TARIEF_MAIL.nl.subject;
}

/** De Nederlandse tekst zonder persoonlijke gegevens (voor de campagne in Beheer → Nieuwsbrief). */
export function tariefVoorbeeldTekstNl(): string {
  return (
    TARIEF_MAIL.nl.body.split("{naam}").join("[voornaam]") +
    "\n\nElke werker krijgt deze mail in zijn eigen taal (Nederlands, Engels, Pools, Roemeens of Oekraïens; andere talen Engels), met een afmeldlink."
  );
}
