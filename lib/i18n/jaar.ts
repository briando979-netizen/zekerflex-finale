// De teksten van "Jouw jaar" (9 dec 2026): het jaaroverzicht in dia's voor de werker (app/dashboard/jaar,
// components/app/JaarVerhaal.tsx) en de kaart die het aankondigt (components/app/JaarKaart.tsx). Vijf talen, zoals de
// werker-app; een machinetaal zoals lib/i18n/profielfoto.ts. Puur bestand: gewone tekst met plaatshouders ({jaar}, {n},
// {dag}, {bedrag}, {dagen}, {totaal}) die het scherm met vulIn invult, nooit een functie (een servercomponent geeft geen
// functie aan een clientcomponent). Een clientbestand importeert hier alleen types: de tabel laadt de serverteksten.

import { basisLocale, type Locale } from "@/lib/i18n/config";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";
import type { ServerTeksten } from "@/lib/i18n/serverteksten";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

/**
 * Een tekst die van een aantal afhangt; `{n}` wordt het getal. `een` geldt voor precies 1. Bij elk ander getal kiest
 * Intl.PluralRules van de taal een vorm: `one` (Oekraïens ook 21, 31, …), `few` (Pools en Oekraïens 2-4, Roemeens 2-19)
 * of `many`; een vorm die een taal niet heeft, wordt `meer`.
 */
export interface JaarAantal {
  een: string;
  meer: string;
  one?: string;
  few?: string;
  many?: string;
}

export interface JaarTeksten {
  /** naam van het venster voor schermlezers */
  titel: string;
  /** rechtsboven, in hoofdletters getoond */
  jaarLabel: string;
  sluiten: string;
  /** de tikvlakken links en rechts (voor schermlezers) */
  vorige: string;
  volgende: string;
  /** voor schermlezers: de hoeveelste dia */
  voortgang: string;
  /** groot: het jaartal */
  intro: { kop: string; zin: string };
  /** groot: het aantal klussen; de zin noemt het aantal opdrachtgevers */
  klussen: { kop: string; zin: JaarAantal };
  /** groot: de uren; {dag} = de favoriete weekdag */
  uren: { kop: string; zin: string };
  /** groot: de naam van de drukste maand; {bedrag} = alles wat dit jaar verdiend is (bruto) */
  maand: { kop: string; zin: string; noot: string };
  /** groot: de naam van de functie (zoals het bedrijf hem schreef); {n} = hoe vaak */
  functie: { kop: string; zin: JaarAantal };
  /** groot: het aantal dagen met minstens één klus; de zin loopt door op het getal */
  dagen: { kop: string; zin: JaarAantal };
  /** groot: het aantal dagen; de zin loopt door op het getal */
  reeks: { kop: string; zin: JaarAantal };
  /** groot: het gemiddelde uurtarief */
  tarief: { kop: string; zin: string };
  /** groot: het percentage; de zin loopt door op het getal; {dagen} = 3 */
  betaling: { kop: string; zin: string };
  /** groot: het volgende jaar; de kop loopt door op het jaartal. deelTekst gaat met de link mee bij delen */
  slot: { kop: string; zin: string; deel: string; deelTitel: string; deelTekst: JaarAantal; gekopieerd: string; klussen: string };
  /** de korte versie voor wie dit jaar nog geen gewerkte uren heeft */
  leeg: { kop: string; groot: string; zin: string; uitleg: string; knop: string };
  /** de aankondiging (components/app/JaarKaart.tsx); {jaar} vult de kaart zelf in */
  kaart: { label: string; kop: string; zin: string; knop: string };
}

const nl: JaarTeksten = {
  titel: "Jouw jaar bij ZekerFlex",
  jaarLabel: "Jaar {jaar}",
  sluiten: "Sluiten",
  vorige: "Vorige",
  volgende: "Volgende",
  voortgang: "Dia {n} van {totaal}",
  intro: { kop: "Jouw jaar bij ZekerFlex", zin: "Tik en zie hoe jij er werk van maakte." },
  klussen: {
    kop: "Klussen gedaan in {jaar}",
    zin: { een: "Allemaal bij één opdrachtgever.", meer: "Bij {n} verschillende opdrachtgevers." },
  },
  uren: { kop: "Uren aan het werk", zin: "Je favoriete werkdag: {dag}." },
  maand: { kop: "Je drukste maand", zin: "In totaal verdiende je {bedrag}.", noot: "Bruto, vóór belasting." },
  functie: { kop: "Je meest gevraagde functie", zin: { een: "Daar vroegen ze je 1 keer voor.", meer: "Daar vroegen ze je {n} keer voor." } },
  dagen: { kop: "Zo vaak ging je aan de slag", zin: { een: "dag met minstens één klus.", meer: "dagen met minstens één klus." } },
  reeks: { kop: "Je langste reeks", zin: { een: "dag aan het werk. Een mooi begin.", meer: "dagen op rij aan het werk." } },
  tarief: { kop: "Je gemiddelde uurtarief", zin: "Zoveel was een uur van jou gemiddeld waard." },
  betaling: { kop: "Snel op je rekening", zin: "van je uren stond binnen {dagen} dagen na goedkeuring op je rekening." },
  slot: {
    kop: "Op naar",
    zin: "Nieuwe klussen staan al klaar. Maak er weer werk van.",
    deel: "Deel je jaar",
    deelTitel: "Mijn jaar bij ZekerFlex",
    deelTekst: { een: "Mijn {jaar} bij ZekerFlex: 1 klus gedaan.", meer: "Mijn {jaar} bij ZekerFlex: {n} klussen gedaan." },
    gekopieerd: "Gekopieerd. Plak het waar je maar wilt.",
    klussen: "Bekijk klussen",
  },
  leeg: {
    kop: "Nog geen gewerkte uren in {jaar}",
    groot: "Jouw jaar begint nog",
    zin: "Kies een klus die bij je past en maak er werk van.",
    uitleg: "Zodra je eerste uren zijn goedgekeurd, zie je hier je klussen, je uren, je drukste maand en meer.",
    knop: "Bekijk klussen",
  },
  kaart: {
    label: "Jouw jaar {jaar}",
    kop: "Zo zag jouw {jaar} eruit",
    zin: "Je klussen, je uren en je drukste maand, in een paar tikken.",
    knop: "Bekijk jouw jaar",
  },
};

const en: JaarTeksten = {
  titel: "Your year at ZekerFlex",
  jaarLabel: "Year {jaar}",
  sluiten: "Close",
  vorige: "Previous",
  volgende: "Next",
  voortgang: "Slide {n} of {totaal}",
  intro: { kop: "Your year at ZekerFlex", zin: "Tap to see how you made it work." },
  klussen: {
    kop: "Jobs done in {jaar}",
    zin: { een: "All for one client.", meer: "For {n} different clients." },
  },
  uren: { kop: "Hours at work", zin: "Your favourite workday: {dag}." },
  maand: { kop: "Your busiest month", zin: "In total you earned {bedrag}.", noot: "Gross, before tax." },
  functie: { kop: "Your most requested role", zin: { een: "You were booked for it once.", meer: "You were booked for it {n} times." } },
  dagen: { kop: "How often you got to work", zin: { een: "day with at least one job.", meer: "days with at least one job." } },
  reeks: { kop: "Your longest streak", zin: { een: "day at work. A great start.", meer: "days in a row at work." } },
  tarief: { kop: "Your average hourly rate", zin: "That is what an hour of your work was worth on average." },
  betaling: { kop: "Paid fast", zin: "of your hours reached your account within {dagen} days of approval." },
  slot: {
    kop: "On to",
    zin: "New jobs are already waiting. Let's make it work again.",
    deel: "Share your year",
    deelTitel: "My year at ZekerFlex",
    deelTekst: { een: "My {jaar} at ZekerFlex: 1 job done.", meer: "My {jaar} at ZekerFlex: {n} jobs done." },
    gekopieerd: "Copied. Paste it wherever you like.",
    klussen: "View jobs",
  },
  leeg: {
    kop: "No hours worked in {jaar} yet",
    groot: "Your year is just beginning",
    zin: "Pick a job that suits you and make it work.",
    uitleg: "Once your first hours are approved, you will see your jobs, your hours, your busiest month and more here.",
    knop: "View jobs",
  },
  kaart: {
    label: "Your year {jaar}",
    kop: "This was your {jaar}",
    zin: "Your jobs, your hours and your busiest month, in a few taps.",
    knop: "See your year",
  },
};

const pl: JaarTeksten = {
  titel: "Twój rok w ZekerFlex",
  jaarLabel: "Rok {jaar}",
  sluiten: "Zamknij",
  vorige: "Wstecz",
  volgende: "Dalej",
  voortgang: "Slajd {n} z {totaal}",
  intro: { kop: "Twój rok w ZekerFlex", zin: "Dotknij i zobacz, jak wyglądał twój rok pracy." },
  klussen: {
    kop: "Zlecenia wykonane w {jaar} roku",
    zin: { een: "Wszystkie dla jednego zleceniodawcy.", meer: "Dla {n} różnych zleceniodawców." },
  },
  uren: { kop: "Godziny w pracy", zin: "Twój ulubiony dzień pracy: {dag}." },
  maand: { kop: "Twój najbardziej pracowity miesiąc", zin: "Twoje zarobki łącznie: {bedrag}.", noot: "Brutto, przed opodatkowaniem." },
  functie: {
    kop: "Twoja najczęściej zamawiana funkcja",
    zin: { een: "Wybrano cię do niej 1 raz.", meer: "Wybrano cię do niej {n} razy." },
  },
  dagen: { kop: "Dni z pracą", zin: { een: "dzień z co najmniej jednym zleceniem.", meer: "dni z co najmniej jednym zleceniem." } },
  reeks: { kop: "Twoja najdłuższa seria", zin: { een: "dzień w pracy. Dobry początek.", meer: "dni z rzędu w pracy." } },
  tarief: { kop: "Twoja średnia stawka godzinowa", zin: "Tyle średnio była warta godzina twojej pracy." },
  betaling: { kop: "Szybko na koncie", zin: "twoich godzin trafiło na konto w ciągu {dagen} dni od zatwierdzenia." },
  slot: {
    kop: "Czas na",
    zin: "Nowe zlecenia już czekają. Działaj dalej.",
    deel: "Udostępnij swój rok",
    deelTitel: "Mój rok w ZekerFlex",
    deelTekst: {
      een: "Mój rok {jaar} w ZekerFlex: 1 wykonane zlecenie.",
      few: "Mój rok {jaar} w ZekerFlex: {n} wykonane zlecenia.",
      meer: "Mój rok {jaar} w ZekerFlex: {n} wykonanych zleceń.",
    },
    gekopieerd: "Skopiowano. Wklej, gdzie chcesz.",
    klussen: "Zobacz zlecenia",
  },
  leeg: {
    kop: "Brak przepracowanych godzin w {jaar} roku",
    groot: "Twój rok dopiero się zaczyna",
    zin: "Wybierz zlecenie dla siebie i zacznij działać.",
    uitleg: "Gdy twoje pierwsze godziny zostaną zatwierdzone, zobaczysz tu swoje zlecenia, godziny, najbardziej pracowity miesiąc i więcej.",
    knop: "Zobacz zlecenia",
  },
  kaart: {
    label: "Twój rok {jaar}",
    kop: "Tak wyglądał twój rok {jaar}",
    zin: "Zlecenia, godziny i najbardziej pracowity miesiąc w kilku dotknięciach.",
    knop: "Zobacz swój rok",
  },
};

const ro: JaarTeksten = {
  titel: "Anul tău la ZekerFlex",
  jaarLabel: "Anul {jaar}",
  sluiten: "Închide",
  vorige: "Înapoi",
  volgende: "Înainte",
  voortgang: "Pagina {n} din {totaal}",
  intro: { kop: "Anul tău la ZekerFlex", zin: "Atinge și vezi cum a arătat anul tău de muncă." },
  klussen: {
    kop: "Joburi făcute în {jaar}",
    zin: { een: "Toate pentru un singur client.", few: "Pentru {n} clienți diferiți.", meer: "Pentru {n} de clienți diferiți." },
  },
  uren: { kop: "Ore de muncă", zin: "Ziua ta preferată de lucru: {dag}." },
  maand: { kop: "Luna ta cea mai plină", zin: "În total ai câștigat {bedrag}.", noot: "Brut, înainte de impozite." },
  functie: {
    kop: "Rolul tău cel mai cerut",
    zin: { een: "Te-au ales pentru el o dată.", few: "Te-au ales pentru el de {n} ori.", meer: "Te-au ales pentru el de {n} de ori." },
  },
  dagen: {
    kop: "Zile cu treabă",
    zin: { een: "zi cu cel puțin un job.", few: "zile cu cel puțin un job.", meer: "de zile cu cel puțin un job." },
  },
  reeks: {
    kop: "Cea mai lungă serie a ta",
    zin: { een: "zi de muncă. Un început bun.", few: "zile la rând de muncă.", meer: "de zile la rând de muncă." },
  },
  tarief: { kop: "Tariful tău mediu pe oră", zin: "Atât a valorat, în medie, o oră din munca ta." },
  betaling: { kop: "Plătit repede", zin: "din orele tale au ajuns în cont în cel mult {dagen} zile de la aprobare." },
  slot: {
    kop: "Urmează",
    zin: "Joburi noi te așteaptă deja. Hai la treabă.",
    deel: "Distribuie anul tău",
    deelTitel: "Anul meu la ZekerFlex",
    deelTekst: {
      een: "Anul meu {jaar} la ZekerFlex: 1 job făcut.",
      few: "Anul meu {jaar} la ZekerFlex: {n} joburi făcute.",
      meer: "Anul meu {jaar} la ZekerFlex: {n} de joburi făcute.",
    },
    gekopieerd: "Copiat. Lipește-l unde vrei.",
    klussen: "Vezi joburile",
  },
  leeg: {
    kop: "Încă nicio oră lucrată în {jaar}",
    groot: "Anul tău abia începe",
    zin: "Alege un job potrivit pentru tine și pune-te pe treabă.",
    uitleg: "Imediat ce primele tale ore sunt aprobate, vei vedea aici joburile, orele, luna ta cea mai plină și multe altele.",
    knop: "Vezi joburile",
  },
  kaart: {
    label: "Anul tău {jaar}",
    kop: "Așa a arătat anul tău {jaar}",
    zin: "Joburile, orele și luna ta cea mai plină, în câteva atingeri.",
    knop: "Vezi anul tău",
  },
};

const uk: JaarTeksten = {
  titel: "Твій рік у ZekerFlex",
  jaarLabel: "Рік {jaar}",
  sluiten: "Закрити",
  vorige: "Назад",
  volgende: "Далі",
  voortgang: "Слайд {n} з {totaal}",
  intro: { kop: "Твій рік у ZekerFlex", zin: "Торкнися й подивися, яким був твій робочий рік." },
  klussen: {
    kop: "Виконані роботи у {jaar} році",
    zin: { een: "Усі — для одного замовника.", one: "Для {n} різного замовника.", meer: "Для {n} різних замовників." },
  },
  uren: { kop: "Годин у роботі", zin: "Твій улюблений робочий день: {dag}." },
  maand: { kop: "Твій найзавантаженіший місяць", zin: "Загальний заробіток: {bedrag}.", noot: "Брутто, до сплати податків." },
  functie: {
    kop: "Твоя найзатребуваніша роль",
    zin: { een: "Тебе обирали для неї 1 раз.", one: "Тебе обирали для неї {n} раз.", few: "Тебе обирали для неї {n} рази.", meer: "Тебе обирали для неї {n} разів." },
  },
  dagen: {
    kop: "Робочі дні",
    zin: {
      een: "день щонайменше з однією роботою.",
      one: "день щонайменше з однією роботою.",
      few: "дні щонайменше з однією роботою.",
      meer: "днів щонайменше з однією роботою.",
    },
  },
  reeks: {
    kop: "Твоя найдовша серія",
    zin: { een: "день у роботі. Гарний початок.", one: "день поспіль у роботі.", few: "дні поспіль у роботі.", meer: "днів поспіль у роботі." },
  },
  tarief: { kop: "Твоя середня погодинна ставка", zin: "Стільки в середньому коштувала година твоєї роботи." },
  betaling: { kop: "Швидко на рахунку", zin: "твоїх годин надійшло на рахунок протягом {dagen} днів після затвердження." },
  slot: {
    kop: "Попереду",
    zin: "Нові роботи вже чекають на тебе. Берися до справи.",
    deel: "Поділитися своїм роком",
    deelTitel: "Мій рік у ZekerFlex",
    deelTekst: {
      een: "Мій {jaar} рік у ZekerFlex: 1 виконана робота.",
      one: "Мій {jaar} рік у ZekerFlex: {n} виконана робота.",
      few: "Мій {jaar} рік у ZekerFlex: {n} виконані роботи.",
      meer: "Мій {jaar} рік у ZekerFlex: {n} виконаних робіт.",
    },
    gekopieerd: "Скопійовано. Встав куди завгодно.",
    klussen: "Переглянути роботи",
  },
  leeg: {
    kop: "У {jaar} році ще немає відпрацьованих годин",
    groot: "Твій рік тільки починається",
    zin: "Обери роботу, яка тобі підходить, і берися до справи.",
    uitleg: "Щойно твої перші години затвердять, тут з’являться твої роботи, години, найзавантаженіший місяць і не тільки.",
    knop: "Переглянути роботи",
  },
  kaart: {
    label: "Твій рік {jaar}",
    kop: "Таким був твій {jaar} рік",
    zin: "Твої роботи, години й найзавантаженіший місяць — за кілька дотиків.",
    knop: "Переглянути свій рік",
  },
};

export const JAAR_TEKSTEN: Record<Locale, JaarTeksten> = metServerVertaling<JaarTeksten>(
  { nl, en, pl, ro, uk },
  // ServerTeksten (lib/i18n/serverteksten.ts) heeft nog geen onderdeel `jaar`: tot het daar staat en de talen-motor het
  // vertaalde, leest een machinetaal Engels. Daarna komt de vertaling hier vanzelf mee.
  (d) => (d as DiepDeelsLijst<ServerTeksten> & { jaar?: DiepDeelsLijst<JaarTeksten> }).jaar,
);

/**
 * De taal voor maandnamen, weekdagen, getallen en bedragen (Intl): die van de teksten zelf. Een machinetaal zonder eigen
 * vertaling leest Engels, en krijgt dan ook Engelse maandnamen in plaats van een mengsel van twee talen.
 */
export function jaarTaal(locale: Locale): string {
  return basisLocale(locale) === locale || JAAR_TEKSTEN[locale] !== JAAR_TEKSTEN.en ? locale : "en";
}
