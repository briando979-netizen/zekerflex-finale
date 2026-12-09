// De teksten van de aanbrengbonus (10 dec 2026, lib/rewards/aanbrengbonus.ts): het werkerscherm (Account → Aanbrengbonus) in
// de vijf talen van de werker-app, met de hand geschreven (nl, en, pl, ro, uk); een machinetaal valt terug op het Engels. En de
// ene regel voor een bedrijf dat zich via een link aanmeldt, in het Nederlands en Engels (zoals de werkgeversapp).
// Puur bestand: een invulling is een plaatshouder ({bedrag}, {dagen}, {uren}, {naam}) die de aanroeper met vulIn
// (lib/i18n/vul-in.ts) invult, nooit een functie (een servercomponent geeft geen functie aan een clientcomponent).
// Geen beloftes over de bank, een voorschot of het doorverwijzen van werkers: alleen deze regeling.

import { metMachineTalen, type Locale } from "@/lib/i18n/config";

export interface AanbrengbonusTeksten {
  /** de rij in Account */
  menu: string;
  /** de kop; {bedrag} */
  titel: string;
  /** {bedrag} */
  uitleg: string;
  stappenKop: string;
  stappen: string[];
  linkKop: string;
  kopieer: string;
  deel: string;
  gekopieerd: string;
  mislukt: string;
  /** onder de knoppen: het bericht bij de link is voor het bedrijf, dus in het Nederlands */
  deelHint: string;
  /** de kant-en-klare tekst bij het delen: voor het bedrijf, dus in elke taal Nederlands */
  deelTitel: string;
  deelTekst: string;
  /** de link kon niet gemaakt worden */
  geenLink: string;
  lijstKop: string;
  leeg: string;
  status: {
    aangemeld: string;
    /** {uren} */
    bezig: string;
    beoordelen: string;
    verdiend: string;
    uitbetaald: string;
    teltNiet: string;
  };
  /** nog geen rekeningnummer: dan kan ZekerFlex niets overmaken */
  ibanOntbreekt: string;
  ibanLink: string;
  voorwaardenKop: string;
  /** {bedrag}, {dagen} */
  voorwaarden: string[];
}

// Het bericht bij de link gaat naar een bedrijf in Nederland: in elke taal hetzelfde Nederlands.
const DEEL_TITEL = "Personeel nodig? Probeer ZekerFlex";
const DEEL_TEKST = "Zoek je flexkrachten? Via ZekerFlex zet je snel een klus uit. Meld je bedrijf aan via mijn link:";

export const AANBRENGBONUS_TEKSTEN: Record<Locale, AanbrengbonusTeksten> = metMachineTalen<AanbrengbonusTeksten>({
  nl: {
    menu: "Aanbrengbonus",
    titel: "Breng een bedrijf aan, krijg {bedrag}",
    uitleg:
      "Ken je een bedrijf dat mensen zoekt? Deel je persoonlijke link. Meldt het bedrijf zich via jouw link aan en heeft het 8 goedgekeurde uren via ZekerFlex, dan krijg jij {bedrag}.",
    stappenKop: "Zo werkt het",
    stappen: [
      "Deel je link met een bedrijf dat je kent.",
      "Het bedrijf maakt via jouw link een account en zet een klus uit.",
      "Heeft het bedrijf 8 goedgekeurde uren, dan is de bonus van jou.",
    ],
    linkKop: "Jouw persoonlijke link",
    kopieer: "Kopieer link",
    deel: "Deel link",
    gekopieerd: "Link gekopieerd.",
    mislukt: "Kopiëren lukte niet. Houd de link ingedrukt om hem te kopiëren.",
    deelHint: "Het bericht bij de link is in het Nederlands, voor het bedrijf.",
    deelTitel: DEEL_TITEL,
    deelTekst: DEEL_TEKST,
    geenLink: "Je link is nu niet beschikbaar. Probeer het later opnieuw.",
    lijstKop: "Jouw aangebrachte bedrijven",
    leeg: "Nog geen bedrijven. Deel je link met een bedrijf dat mensen zoekt.",
    status: {
      aangemeld: "Aangemeld",
      bezig: "{uren} van 8 uur",
      beoordelen: "We kijken het na",
      verdiend: "Verdiend",
      uitbetaald: "Uitbetaald",
      teltNiet: "Telt niet mee",
    },
    ibanOntbreekt: "Je hebt nog geen rekeningnummer ingevuld. Zonder rekeningnummer kunnen we een bonus niet overmaken.",
    ibanLink: "Rekeningnummer invullen",
    voorwaardenKop: "Voorwaarden",
    voorwaarden: [
      "Je krijgt {bedrag} voor elk nieuw bedrijf dat zich via jouw link aanmeldt, zodra dat bedrijf 8 goedgekeurde uren via ZekerFlex heeft.",
      "Alleen een bedrijf dat nog geen account bij ZekerFlex had telt. Meldt het zich via meer links aan, dan telt de eerste.",
      "Je eigen bedrijf telt niet, ook niet een bedrijf waar je beheerder of medewerker bent. Uren die je daar zelf werkt tellen niet mee.",
      "ZekerFlex maakt de bonus binnen {dagen} dagen na het verdienen over naar je eigen rekening.",
      "Je regelt zelf de belasting over de bonus.",
      "Bij misbruik kan ZekerFlex de bonus weigeren. Deel je link persoonlijk, met bedrijven die je kent.",
      "De regeling kan stoppen. Een bonus die je al verdiende, krijg je dan nog.",
    ],
  },
  en: {
    menu: "Referral bonus",
    titel: "Bring in a company, get {bedrag}",
    uitleg:
      "Know a company that needs people? Share your personal link. If the company signs up through your link and has 8 approved hours via ZekerFlex, you get {bedrag}.",
    stappenKop: "How it works",
    stappen: [
      "Share your link with a company you know.",
      "The company creates an account through your link and posts a job.",
      "Once the company has 8 approved hours, the bonus is yours.",
    ],
    linkKop: "Your personal link",
    kopieer: "Copy link",
    deel: "Share link",
    gekopieerd: "Link copied.",
    mislukt: "Copying didn't work. Press and hold the link to copy it.",
    deelHint: "The message with the link is in Dutch, for the company.",
    deelTitel: DEEL_TITEL,
    deelTekst: DEEL_TEKST,
    geenLink: "Your link isn't available right now. Please try again later.",
    lijstKop: "Companies you brought in",
    leeg: "No companies yet. Share your link with a company that needs people.",
    status: {
      aangemeld: "Signed up",
      bezig: "{uren} of 8 hours",
      beoordelen: "We're checking it",
      verdiend: "Earned",
      uitbetaald: "Paid out",
      teltNiet: "Doesn't count",
    },
    ibanOntbreekt: "You haven't entered a bank account number yet. Without one we can't transfer a bonus.",
    ibanLink: "Enter bank account number",
    voorwaardenKop: "Terms",
    voorwaarden: [
      "You get {bedrag} for every new company that signs up through your link, once that company has 8 approved hours via ZekerFlex.",
      "Only a company that didn't have a ZekerFlex account yet counts. If it signs up through more than one link, the first one counts.",
      "Your own company doesn't count, nor does a company where you are an admin or staff member. Hours you work there yourself don't count.",
      "ZekerFlex transfers the bonus to your own account within {dagen} days after you earn it.",
      "You take care of any tax on the bonus yourself.",
      "ZekerFlex can refuse the bonus in case of misuse. Share your link personally, with companies you know.",
      "The scheme can end. A bonus you already earned will still be paid.",
    ],
  },
  pl: {
    menu: "Premia za polecenie",
    titel: "Poleć firmę, dostań {bedrag}",
    uitleg:
      "Znasz firmę, która szuka ludzi? Udostępnij jej swój osobisty link. Jeśli firma zarejestruje się przez Twój link i będzie miała 8 zatwierdzonych godzin przez ZekerFlex, dostaniesz {bedrag}.",
    stappenKop: "Jak to działa",
    stappen: [
      "Udostępnij swój link firmie, którą znasz.",
      "Firma zakłada konto przez Twój link i dodaje zlecenie.",
      "Gdy firma ma 8 zatwierdzonych godzin, premia jest Twoja.",
    ],
    linkKop: "Twój osobisty link",
    kopieer: "Kopiuj link",
    deel: "Udostępnij link",
    gekopieerd: "Link skopiowany.",
    mislukt: "Nie udało się skopiować. Przytrzymaj link, aby go skopiować.",
    deelHint: "Wiadomość z linkiem jest po niderlandzku, dla firmy.",
    deelTitel: DEEL_TITEL,
    deelTekst: DEEL_TEKST,
    geenLink: "Twój link jest teraz niedostępny. Spróbuj ponownie później.",
    lijstKop: "Firmy, które poleciłeś",
    leeg: "Jeszcze brak firm. Udostępnij link firmie, która szuka ludzi.",
    status: {
      aangemeld: "Zarejestrowana",
      bezig: "{uren} z 8 godzin",
      beoordelen: "Sprawdzamy to",
      verdiend: "Zarobiona",
      uitbetaald: "Wypłacona",
      teltNiet: "Nie liczy się",
    },
    ibanOntbreekt: "Nie podałeś jeszcze numeru konta. Bez numeru konta nie możemy przelać premii.",
    ibanLink: "Podaj numer konta",
    voorwaardenKop: "Warunki",
    voorwaarden: [
      "Dostajesz {bedrag} za każdą nową firmę, która zarejestruje się przez Twój link, gdy ta firma będzie miała 8 zatwierdzonych godzin przez ZekerFlex.",
      "Liczy się tylko firma, która nie miała jeszcze konta w ZekerFlex. Jeśli zarejestruje się przez kilka linków, liczy się pierwszy.",
      "Twoja własna firma się nie liczy, tak samo jak firma, w której jesteś administratorem lub pracownikiem. Godziny, które sam tam przepracujesz, się nie liczą.",
      "ZekerFlex przeleje premię na Twoje własne konto w ciągu {dagen} dni od jej zarobienia.",
      "Podatek od premii rozliczasz sam.",
      "W razie nadużycia ZekerFlex może odmówić premii. Udostępniaj link osobiście, firmom, które znasz.",
      "Program może się zakończyć. Premię, którą już zarobiłeś, i tak dostaniesz.",
    ],
  },
  ro: {
    menu: "Bonus de recomandare",
    titel: "Recomandă o firmă și primești {bedrag}",
    uitleg:
      "Cunoști o firmă care caută oameni? Trimite-i linkul tău personal. Dacă firma se înscrie prin linkul tău și are 8 ore aprobate prin ZekerFlex, primești {bedrag}.",
    stappenKop: "Cum funcționează",
    stappen: [
      "Trimite linkul tău unei firme pe care o cunoști.",
      "Firma își face cont prin linkul tău și publică un job.",
      "Când firma are 8 ore aprobate, bonusul e al tău.",
    ],
    linkKop: "Linkul tău personal",
    kopieer: "Copiază linkul",
    deel: "Distribuie linkul",
    gekopieerd: "Link copiat.",
    mislukt: "Copierea nu a reușit. Ține apăsat pe link ca să-l copiezi.",
    deelHint: "Mesajul cu linkul este în neerlandeză, pentru firmă.",
    deelTitel: DEEL_TITEL,
    deelTekst: DEEL_TEKST,
    geenLink: "Linkul tău nu este disponibil acum. Încearcă din nou mai târziu.",
    lijstKop: "Firmele recomandate de tine",
    leeg: "Încă nicio firmă. Trimite linkul unei firme care caută oameni.",
    status: {
      aangemeld: "Înscrisă",
      bezig: "{uren} din 8 ore",
      beoordelen: "Verificăm",
      verdiend: "Câștigat",
      uitbetaald: "Plătit",
      teltNiet: "Nu se pune",
    },
    ibanOntbreekt: "Nu ai completat încă numărul de cont. Fără număr de cont nu putem transfera bonusul.",
    ibanLink: "Completează numărul de cont",
    voorwaardenKop: "Condiții",
    voorwaarden: [
      "Primești {bedrag} pentru fiecare firmă nouă care se înscrie prin linkul tău, după ce firma are 8 ore aprobate prin ZekerFlex.",
      "Contează doar o firmă care nu avea încă un cont ZekerFlex. Dacă se înscrie prin mai multe linkuri, contează primul.",
      "Propria ta firmă nu contează, nici o firmă la care ești administrator sau angajat. Orele pe care le lucrezi tu acolo nu se pun.",
      "ZekerFlex îți transferă bonusul în contul tău în cel mult {dagen} zile după ce l-ai câștigat.",
      "Impozitul pe bonus îl declari tu.",
      "În caz de abuz, ZekerFlex poate refuza bonusul. Trimite linkul personal, firmelor pe care le cunoști.",
      "Programul se poate opri. Un bonus pe care l-ai câștigat deja îl primești în continuare.",
    ],
  },
  uk: {
    menu: "Бонус за рекомендацію",
    titel: "Порекомендуй компанію й отримай {bedrag}",
    uitleg:
      "Знаєш компанію, якій потрібні люди? Поділися з нею своїм особистим посиланням. Якщо компанія зареєструється за твоїм посиланням і матиме 8 затверджених годин через ZekerFlex, ти отримаєш {bedrag}.",
    stappenKop: "Як це працює",
    stappen: [
      "Поділися посиланням із компанією, яку знаєш.",
      "Компанія створює акаунт за твоїм посиланням і публікує роботу.",
      "Коли компанія має 8 затверджених годин, бонус твій.",
    ],
    linkKop: "Твоє особисте посилання",
    kopieer: "Копіювати посилання",
    deel: "Поділитися посиланням",
    gekopieerd: "Посилання скопійовано.",
    mislukt: "Не вдалося скопіювати. Натисни й утримуй посилання, щоб скопіювати його.",
    deelHint: "Повідомлення з посиланням нідерландською, для компанії.",
    deelTitel: DEEL_TITEL,
    deelTekst: DEEL_TEKST,
    geenLink: "Твоє посилання зараз недоступне. Спробуй пізніше.",
    lijstKop: "Компанії, які ти порекомендував",
    leeg: "Поки що немає компаній. Поділися посиланням із компанією, якій потрібні люди.",
    status: {
      aangemeld: "Зареєстрована",
      bezig: "{uren} з 8 годин",
      beoordelen: "Перевіряємо",
      verdiend: "Зароблено",
      uitbetaald: "Виплачено",
      teltNiet: "Не зараховується",
    },
    ibanOntbreekt: "Ти ще не вказав номер рахунку. Без нього ми не можемо переказати бонус.",
    ibanLink: "Вказати номер рахунку",
    voorwaardenKop: "Умови",
    voorwaarden: [
      "Ти отримуєш {bedrag} за кожну нову компанію, яка зареєструється за твоїм посиланням, щойно ця компанія матиме 8 затверджених годин через ZekerFlex.",
      "Зараховується лише компанія, яка ще не мала акаунта в ZekerFlex. Якщо вона реєструється за кількома посиланнями, зараховується перше.",
      "Твоя власна компанія не зараховується, як і компанія, де ти адміністратор чи працівник. Години, які ти сам там відпрацював, не враховуються.",
      "ZekerFlex перекаже бонус на твій власний рахунок протягом {dagen} днів після того, як ти його заробиш.",
      "Податок із бонусу ти сплачуєш сам.",
      "У разі зловживання ZekerFlex може відмовити в бонусі. Ділися посиланням особисто, з компаніями, які ти знаєш.",
      "Програма може завершитися. Бонус, який ти вже заробив, ти все одно отримаєш.",
    ],
  },
});

/** De regel voor een bedrijf dat zich via een link aanmeldt (Nederlands en Engels, zoals de werkgeversapp). {naam} = voornaam. */
export interface AanbrengBedrijfTeksten {
  tipVan: string;
  tipVanWerker: string;
}

export const AANBRENG_BEDRIJF_TEKSTEN: Record<"nl" | "en", AanbrengBedrijfTeksten> = {
  nl: {
    tipVan: "Je meldt je aan via een tip van {naam}, een werker bij ZekerFlex.",
    tipVanWerker: "Je meldt je aan via een tip van een werker bij ZekerFlex.",
  },
  en: {
    tipVan: "You're signing up through a tip from {naam}, a worker on ZekerFlex.",
    tipVanWerker: "You're signing up through a tip from a worker on ZekerFlex.",
  },
};
