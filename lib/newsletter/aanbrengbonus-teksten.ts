import { BASIS_LOCALES, type BasisLocale, type Locale } from "@/lib/i18n/config";

// De eenmalige nieuwsbrief over de aanbrengbonus (16 dec 2026, eigenaar: "stuur elke gebruiker in zijn taal dat ze € 30 kunnen
// verdienen door bedrijven te laten aanmelden bij ZekerFlex, en dat ze betaald krijgen als dat bedrijf 8 uren heeft gedaan").
// De regeling zelf staat in lib/rewards/aanbrengbonus.ts; de tekst hieronder zegt er niets méér over dan het werkerscherm
// (lib/i18n/aanbrengbonus.ts). Bedrag, uren en dagen staan er niet in als cijfer maar als plaatshouder ({bedrag}, {uren},
// {dagen}, {naam}), die de mail invult uit de regeling zelf (lib/mail/werker/aanbrengbonus.ts): verandert de regeling, dan
// verandert deze tekst mee. In de vijf handgemaakte talen; een andere taal krijgt Engels. Puur bestand.
// Machine-assisted translations: native-speaker review recommended.

export interface AanbrengbonusMailTekst {
  /** {bedrag} */
  subject: string;
  /** {naam} */
  hoi: string;
  /** {bedrag} */
  intro: string;
  stappenKop: string;
  /** {bedrag}, {uren} */
  stappen: readonly [string, string, string];
  linkKop: string;
  knop: string;
  goedKop: string;
  /** {bedrag}, {dagen} */
  regels: readonly [string, string, string];
  slot: string;
  /** Waarom deze mail (onderaan, bij de afmeldlink). */
  waarom: string;
  afmelden: string;
}

export const AANBRENGBONUS_MAIL: Record<BasisLocale, AanbrengbonusMailTekst> = {
  nl: {
    subject: "Verdien {bedrag} per bedrijf dat je bij ZekerFlex aanmeldt",
    hoi: "Hoi {naam},",
    intro: "Ken je een bedrijf dat mensen zoekt? Laat het zich via jouw link aanmelden bij ZekerFlex en verdien {bedrag}.",
    stappenKop: "Zo werkt het",
    stappen: [
      "Deel je persoonlijke link met een bedrijf dat je kent.",
      "Het bedrijf meldt zich aan via jouw link en plaatst klussen.",
      "Zodra dat bedrijf {uren} goedgekeurde uren via ZekerFlex heeft, krijg jij {bedrag}.",
    ],
    linkKop: "Jouw persoonlijke link",
    knop: "Bekijk je aanbrengbonus",
    goedKop: "Goed om te weten",
    regels: [
      "Je krijgt {bedrag} één keer per nieuw bedrijf. Alleen een bedrijf dat nog geen account bij ZekerFlex had telt. Meldt het zich via meer links aan, dan telt de eerste.",
      "Je eigen bedrijf telt niet, ook niet een bedrijf waar je beheerder of medewerker bent.",
      "ZekerFlex maakt de bonus binnen {dagen} dagen nadat je hem hebt verdiend over naar je eigen rekening. Zorg dat je rekeningnummer in je account staat, anders kunnen we niets overmaken.",
    ],
    slot: "Alle voorwaarden staan in je account bij Aanbrengbonus.",
    waarom: "Je ontvangt deze mail omdat je een ZekerFlex-account hebt.",
    afmelden: "Afmelden",
  },
  en: {
    subject: "Earn {bedrag} for every company you bring to ZekerFlex",
    hoi: "Hi {naam},",
    intro: "Know a company that needs people? Have it sign up to ZekerFlex through your link and earn {bedrag}.",
    stappenKop: "How it works",
    stappen: [
      "Share your personal link with a company you know.",
      "The company signs up through your link and posts jobs.",
      "As soon as that company has {uren} approved hours via ZekerFlex, you get {bedrag}.",
    ],
    linkKop: "Your personal link",
    knop: "View your referral bonus",
    goedKop: "Good to know",
    regels: [
      "You get {bedrag} once per new company. Only a company that didn't have a ZekerFlex account yet counts. If it signs up through more than one link, the first one counts.",
      "Your own company doesn't count, nor does a company where you are an admin or staff member.",
      "ZekerFlex transfers the bonus to your own account within {dagen} days after you earn it. Make sure your bank account number is in your account, otherwise we can't transfer anything.",
    ],
    slot: "All the terms are in your account under Referral bonus.",
    waarom: "You're receiving this email because you have a ZekerFlex account.",
    afmelden: "Unsubscribe",
  },
  pl: {
    subject: "Zarób {bedrag} za każdą firmę, którą polecisz w ZekerFlex",
    hoi: "Cześć {naam},",
    intro: "Znasz firmę, która szuka ludzi? Niech zarejestruje się w ZekerFlex przez Twój link, a Ty zarobisz {bedrag}.",
    stappenKop: "Jak to działa",
    stappen: [
      "Udostępnij swój osobisty link firmie, którą znasz.",
      "Firma rejestruje się przez Twój link i dodaje zlecenia.",
      "Gdy ta firma ma {uren} zatwierdzonych godzin przez ZekerFlex, dostajesz {bedrag}.",
    ],
    linkKop: "Twój osobisty link",
    knop: "Zobacz swoją premię za polecenie",
    goedKop: "Warto wiedzieć",
    regels: [
      "Dostajesz {bedrag} jednorazowo za każdą nową firmę. Liczy się tylko firma, która nie miała jeszcze konta w ZekerFlex. Jeśli zarejestruje się przez kilka linków, liczy się pierwszy.",
      "Twoja własna firma się nie liczy, tak samo jak firma, w której jesteś administratorem lub pracownikiem.",
      "ZekerFlex przeleje premię na Twoje własne konto w ciągu {dagen} dni od jej zarobienia. Upewnij się, że w Twoim koncie jest wpisany numer konta bankowego. Bez niego nie możemy nic przelać.",
    ],
    slot: "Wszystkie warunki znajdziesz w swoim koncie, w sekcji „Premia za polecenie”.",
    waarom: "Dostajesz tę wiadomość, bo masz konto w ZekerFlex.",
    afmelden: "Wypisz się",
  },
  ro: {
    subject: "Câștigă {bedrag} pentru fiecare firmă pe care o aduci la ZekerFlex",
    hoi: "Salut {naam},",
    intro: "Cunoști o firmă care caută oameni? Dacă se înscrie la ZekerFlex prin linkul tău, câștigi {bedrag}.",
    stappenKop: "Cum funcționează",
    stappen: [
      "Trimite linkul tău personal unei firme pe care o cunoști.",
      "Firma se înscrie prin linkul tău și publică joburi.",
      "Imediat ce firma are {uren} ore aprobate prin ZekerFlex, primești {bedrag}.",
    ],
    linkKop: "Linkul tău personal",
    knop: "Vezi bonusul tău de recomandare",
    goedKop: "Bine de știut",
    regels: [
      "Primești {bedrag} o singură dată pentru fiecare firmă nouă. Contează doar o firmă care nu avea încă un cont ZekerFlex. Dacă se înscrie prin mai multe linkuri, contează primul.",
      "Propria ta firmă nu contează, nici o firmă la care ești administrator sau angajat.",
      "ZekerFlex îți transferă bonusul în contul tău în cel mult {dagen} zile după ce l-ai câștigat. Asigură-te că numărul tău de cont este completat în contul tău. Fără el nu putem transfera nimic.",
    ],
    slot: "Toate condițiile le găsești în contul tău, la „Bonus de recomandare”.",
    waarom: "Primești acest e-mail pentru că ai un cont ZekerFlex.",
    afmelden: "Dezabonează-te",
  },
  uk: {
    subject: "Заробляй {bedrag} за кожну компанію, яку приведеш до ZekerFlex",
    hoi: "Привіт, {naam}!",
    intro: "Знаєш компанію, якій потрібні люди? Якщо вона зареєструється в ZekerFlex за твоїм посиланням, ти отримаєш {bedrag}.",
    stappenKop: "Як це працює",
    stappen: [
      "Поділися своїм особистим посиланням із компанією, яку знаєш.",
      "Компанія реєструється за твоїм посиланням і публікує роботу.",
      "Щойно ця компанія матиме {uren} затверджених годин через ZekerFlex, ти отримаєш {bedrag}.",
    ],
    linkKop: "Твоє особисте посилання",
    knop: "Переглянути бонус за рекомендацію",
    goedKop: "Варто знати",
    regels: [
      "Ти отримуєш {bedrag} один раз за кожну нову компанію. Зараховується лише компанія, яка ще не мала акаунта в ZekerFlex. Якщо вона реєструється за кількома посиланнями, зараховується перше.",
      "Твоя власна компанія не зараховується, як і компанія, де ти адміністратор чи працівник.",
      "ZekerFlex перекаже бонус на твій власний рахунок протягом {dagen} днів після того, як ти його заробиш. Переконайся, що в акаунті вказано номер рахунку. Без нього ми не можемо нічого переказати.",
    ],
    slot: "Усі умови — у твоєму акаунті, у розділі «Бонус за рекомендацію».",
    waarom: "Ти отримуєш цей лист, бо маєш акаунт у ZekerFlex.",
    afmelden: "Відписатися",
  },
};

/** De tekst voor deze taal: een van de vijf handgemaakte talen, anders Engels. */
export function aanbrengbonusMailTekst(taal: Locale): AanbrengbonusMailTekst {
  return (BASIS_LOCALES as readonly string[]).includes(taal) ? AANBRENGBONUS_MAIL[taal as BasisLocale] : AANBRENGBONUS_MAIL.en;
}

/** De taal waarin de mail uiteindelijk gaat (een machinetaal wordt Engels): voor de tellingen. */
export function aanbrengbonusMailTaal(taal: Locale): BasisLocale {
  return (BASIS_LOCALES as readonly string[]).includes(taal) ? (taal as BasisLocale) : "en";
}
