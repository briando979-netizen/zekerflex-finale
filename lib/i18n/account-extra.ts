// De nieuwe teksten van het werker-Account en de beoordelingen (9 dec 2026): twee extra cijfers, de pil "Zichtbaar voor
// bedrijven", de kopjes boven de groepen, de rijen "Vorige opdrachtgevers" en "Rekeningnummer", de schakelaar
// "Feestdagenthema", de pagina Vorige opdrachtgevers en het uitklapblok "Hoe werken beoordelingen?". Vijf talen, zoals de
// werker-app (nl, en, pl, ro, uk echt vertaald); een machinetaal valt terug op het Engels (zelfde terugval als
// lib/i18n/profielfoto.ts). Puur bestand: een invulling is een plaatshouder ({n}, {datum}, {zoek}) die de aanroeper met vulIn
// (lib/i18n/vul-in.ts) invult, nooit een functie (een servercomponent geeft geen functie aan een clientcomponent).

import { metMachineTalen, type Locale } from "@/lib/i18n/config";

export interface AccountExtraTeksten {
  // de twee extra cijfers onder de drie van de laatste 6 maanden
  opkomst: string;
  zelfGewerkt: string;
  // de pil onder de naam
  zichtbaar: string;
  nietZichtbaar: string;
  /** uitleg bij de link "Nog niet zichtbaar voor bedrijven" (title) */
  nietZichtbaarHint: string;
  // de kopjes boven de groepen
  kopProfiel: string;
  kopFinancien: string;
  kopOpdrachtgevers: string;
  kopSupport: string;
  kopVoorkeuren: string;
  kopMeer: string;
  kopAccount: string;
  // de nieuwe rijen
  /** "Vorige opdrachtgevers ({n})" */
  vorigeRij: string;
  rekeningnummer: string;
  // de schakelaar Feestdagenthema (alleen in de winterperiode)
  feestTitel: string;
  feestUitleg: string;
  feestAan: string;
  feestUit: string;
  // de keuze Tekstgrootte (24 dec 2026): normaal, groot of extra groot, voor de hele app op dit toestel
  tekstTitel: string;
  tekstUitleg: string;
  tekstNormaal: string;
  tekstGroot: string;
  tekstExtra: string;
  // de pagina Vorige opdrachtgevers
  vorigeTitel: string;
  vorigeUitleg: string;
  vorigeLeegTitel: string;
  vorigeLeegTekst: string;
  vorigeLeegKnop: string;
  zoekLabel: string;
  zoekPlaatshouder: string;
  geenResultaat: string;
  /** "Klussen: {n}" */
  klussen: string;
  /** "Laatst: {datum}" */
  laatst: string;
  /** "Toon er nog {n}" */
  toonMeer: string;
  // de beoordelingen
  hoeTitel: string;
  hoeRegels: string[];
  bekijkKlus: string;
}

/** Wat de schakelaar Feestdagenthema nodig heeft (clientcomponent: alleen deze vier). */
export type FeestThemaTeksten = Pick<AccountExtraTeksten, "feestTitel" | "feestUitleg" | "feestAan" | "feestUit">;

/** Wat de lijst met vorige opdrachtgevers nodig heeft (clientcomponent: alleen deze). */
export type VorigeOpdrachtgeversTeksten = Pick<AccountExtraTeksten, "zoekLabel" | "zoekPlaatshouder" | "geenResultaat" | "klussen" | "laatst" | "toonMeer">;

export const ACCOUNT_EXTRA_TEKSTEN: Record<Locale, AccountExtraTeksten> = metMachineTalen<AccountExtraTeksten>({
  nl: {
    opkomst: "Opkomstpercentage",
    zelfGewerkt: "Zelf gewerkt",
    zichtbaar: "Zichtbaar voor bedrijven",
    nietZichtbaar: "Nog niet zichtbaar voor bedrijven",
    nietZichtbaarHint: "Rond je aanmelding af, dan zien bedrijven je profiel.",
    kopProfiel: "Jouw profiel",
    kopFinancien: "Financiën",
    kopOpdrachtgevers: "Opdrachtgevers",
    kopSupport: "Support",
    kopVoorkeuren: "Voorkeuren",
    kopMeer: "Meer",
    kopAccount: "Account",
    vorigeRij: "Vorige opdrachtgevers ({n})",
    rekeningnummer: "Rekeningnummer",
    feestTitel: "Feestdagenthema",
    feestUitleg: "Zachte sneeuw in de kopbalk tijdens de winterperiode.",
    feestAan: "Aan",
    feestUit: "Uit",
    tekstTitel: "Tekstgrootte",
    tekstUitleg: "Maakt de letters en knoppen in de hele app groter, op dit toestel.",
    tekstNormaal: "Normaal",
    tekstGroot: "Groot",
    tekstExtra: "Extra groot",
    vorigeTitel: "Vorige opdrachtgevers",
    vorigeUitleg: "De bedrijven waar je via ZekerFlex hebt gewerkt, de meest recente bovenaan. Alleen klussen die je zelf hebt gewerkt tellen mee.",
    vorigeLeegTitel: "Nog geen vorige opdrachtgevers",
    vorigeLeegTekst: "Zodra je een klus hebt gewerkt, verschijnt het bedrijf hier.",
    vorigeLeegKnop: "Zoek klussen",
    zoekLabel: "Zoek een opdrachtgever",
    zoekPlaatshouder: "Zoek op naam",
    geenResultaat: "Geen opdrachtgevers gevonden.",
    klussen: "Klussen: {n}",
    laatst: "Laatst: {datum}",
    toonMeer: "Toon er nog {n}",
    hoeTitel: "Hoe werken beoordelingen?",
    hoeRegels: [
      "Een opdrachtgever kan je beoordelen zodra een klus waarvoor je was ingepland voorbij is. De opdrachtgever geeft 1 tot 5 sterren en kan er een tekst bij schrijven.",
      "Het cijfer bovenaan is het gemiddelde van al je beoordelingen, afgerond op één decimaal, met 5 sterren als maximum.",
      "Goede en minder goede beoordelingen tellen allebei mee.",
      "De nieuwste beoordeling staat bovenaan. Een opdrachtgever kan per klus één keer beoordelen.",
      "Opdrachtgevers zien je gemiddelde en je laatste beoordelingen als ze naar je profiel kijken.",
    ],
    bekijkKlus: "Bekijk deze klus",
  },
  en: {
    opkomst: "Attendance rate",
    zelfGewerkt: "Worked yourself",
    zichtbaar: "Visible to companies",
    nietZichtbaar: "Not visible to companies yet",
    nietZichtbaarHint: "Finish your sign-up and companies will see your profile.",
    kopProfiel: "Your profile",
    kopFinancien: "Finances",
    kopOpdrachtgevers: "Clients",
    kopSupport: "Support",
    kopVoorkeuren: "Preferences",
    kopMeer: "More",
    kopAccount: "Account",
    vorigeRij: "Previous clients ({n})",
    rekeningnummer: "Bank account number",
    feestTitel: "Holiday theme",
    feestUitleg: "Gentle snow in the top bar during the winter season.",
    feestAan: "On",
    feestUit: "Off",
    tekstTitel: "Text size",
    tekstUitleg: "Makes the text and buttons larger across the app, on this device.",
    tekstNormaal: "Normal",
    tekstGroot: "Large",
    tekstExtra: "Extra large",
    vorigeTitel: "Previous clients",
    vorigeUitleg: "The companies you have worked for through ZekerFlex, the most recent first. Only jobs you worked yourself are counted.",
    vorigeLeegTitel: "No previous clients yet",
    vorigeLeegTekst: "Once you have worked a job, the company appears here.",
    vorigeLeegKnop: "Find jobs",
    zoekLabel: "Search clients",
    zoekPlaatshouder: "Search by name",
    geenResultaat: "No clients found.",
    klussen: "Jobs: {n}",
    laatst: "Last: {datum}",
    toonMeer: "Show {n} more",
    hoeTitel: "How do reviews work?",
    hoeRegels: [
      "A client can review you once a job you were scheduled for has ended. The client gives 1 to 5 stars and can add a comment.",
      "The score at the top is the average of all your reviews, rounded to one decimal, with 5 stars as the maximum.",
      "Good and less good reviews both count.",
      "The newest review is at the top. A client can leave one review per job.",
      "Clients see your average and your latest reviews when they look at your profile.",
    ],
    bekijkKlus: "View this job",
  },
  pl: {
    opkomst: "Frekwencja",
    zelfGewerkt: "Wykonane osobiście",
    zichtbaar: "Widoczny dla firm",
    nietZichtbaar: "Jeszcze niewidoczny dla firm",
    nietZichtbaarHint: "Dokończ rejestrację, a firmy zobaczą Twój profil.",
    kopProfiel: "Twój profil",
    kopFinancien: "Finanse",
    kopOpdrachtgevers: "Zleceniodawcy",
    kopSupport: "Wsparcie",
    kopVoorkeuren: "Preferencje",
    kopMeer: "Więcej",
    kopAccount: "Konto",
    vorigeRij: "Poprzedni zleceniodawcy ({n})",
    rekeningnummer: "Numer rachunku",
    feestTitel: "Motyw świąteczny",
    feestUitleg: "Delikatny śnieg na górnym pasku w okresie zimowym.",
    feestAan: "Wł.",
    feestUit: "Wył.",
    tekstTitel: "Rozmiar tekstu",
    tekstUitleg: "Powiększa litery i przyciski w całej aplikacji, na tym urządzeniu.",
    tekstNormaal: "Normalny",
    tekstGroot: "Duży",
    tekstExtra: "Bardzo duży",
    vorigeTitel: "Poprzedni zleceniodawcy",
    vorigeUitleg: "Firmy, dla których wykonano Twoje zlecenia przez ZekerFlex, od najnowszych. Liczą się tylko zlecenia wykonane osobiście.",
    vorigeLeegTitel: "Brak poprzednich zleceniodawców",
    vorigeLeegTekst: "Gdy wykonasz zlecenie, firma pojawi się tutaj.",
    vorigeLeegKnop: "Szukaj zleceń",
    zoekLabel: "Szukaj zleceniodawcy",
    zoekPlaatshouder: "Szukaj po nazwie",
    geenResultaat: "Nie znaleziono zleceniodawców.",
    klussen: "Zlecenia: {n}",
    laatst: "Ostatnio: {datum}",
    toonMeer: "Pokaż jeszcze {n}",
    hoeTitel: "Jak działają opinie?",
    hoeRegels: [
      "Zleceniodawca może Cię ocenić po zakończeniu zlecenia, w którym masz zaplanowany udział. Wystawia od 1 do 5 gwiazdek i może dodać komentarz.",
      "Ocena na górze to średnia wszystkich Twoich opinii, zaokrąglona do jednego miejsca po przecinku, maksymalnie 5 gwiazdek.",
      "Do średniej wliczają się zarówno dobre, jak i słabsze opinie.",
      "Najnowsza opinia jest na górze. Zleceniodawca może wystawić jedną opinię za zlecenie.",
      "Zleceniodawcy widzą Twoją średnią i ostatnie opinie, gdy oglądają Twój profil.",
    ],
    bekijkKlus: "Zobacz to zlecenie",
  },
  ro: {
    opkomst: "Rata de prezență",
    zelfGewerkt: "Lucrate personal",
    zichtbaar: "Vizibil pentru companii",
    nietZichtbaar: "Încă nevizibil pentru companii",
    nietZichtbaarHint: "Termină înscrierea și companiile îți vor vedea profilul.",
    kopProfiel: "Profilul tău",
    kopFinancien: "Finanțe",
    kopOpdrachtgevers: "Clienți",
    kopSupport: "Asistență",
    kopVoorkeuren: "Preferințe",
    kopMeer: "Mai multe",
    kopAccount: "Cont",
    vorigeRij: "Clienți anteriori ({n})",
    rekeningnummer: "Număr de cont",
    feestTitel: "Tema sărbătorilor",
    feestUitleg: "Zăpadă ușoară în bara de sus în perioada de iarnă.",
    feestAan: "Pornit",
    feestUit: "Oprit",
    tekstTitel: "Mărimea textului",
    tekstUitleg: "Mărește literele și butoanele în toată aplicația, pe acest dispozitiv.",
    tekstNormaal: "Normal",
    tekstGroot: "Mare",
    tekstExtra: "Foarte mare",
    vorigeTitel: "Clienți anteriori",
    vorigeUitleg: "Companiile pentru care ai lucrat prin ZekerFlex, cele mai recente primele. Contează doar joburile pe care le-ai efectuat personal.",
    vorigeLeegTitel: "Încă niciun client anterior",
    vorigeLeegTekst: "După ce lucrezi un job, compania apare aici.",
    vorigeLeegKnop: "Caută joburi",
    zoekLabel: "Caută un client",
    zoekPlaatshouder: "Caută după nume",
    geenResultaat: "Nu am găsit clienți.",
    klussen: "Joburi: {n}",
    laatst: "Ultima dată: {datum}",
    toonMeer: "Arată încă {n}",
    hoeTitel: "Cum funcționează recenziile?",
    hoeRegels: [
      "Un client te poate evalua după ce se încheie un job la care erai programat. Clientul acordă între 1 și 5 stele și poate adăuga un comentariu.",
      "Nota de sus este media tuturor recenziilor tale, rotunjită la o zecimală, cu maximum 5 stele.",
      "Recenziile bune și cele mai puțin bune contează deopotrivă.",
      "Cea mai nouă recenzie este prima. Un client poate lăsa o singură recenzie pentru fiecare job.",
      "Clienții îți văd media și ultimele recenzii când se uită la profilul tău.",
    ],
    bekijkKlus: "Vezi acest job",
  },
  uk: {
    opkomst: "Відсоток явки",
    zelfGewerkt: "Відпрацьовано особисто",
    zichtbaar: "Видимий для компаній",
    nietZichtbaar: "Ще не видимий для компаній",
    nietZichtbaarHint: "Завершіть реєстрацію, і компанії побачать ваш профіль.",
    kopProfiel: "Ваш профіль",
    kopFinancien: "Фінанси",
    kopOpdrachtgevers: "Замовники",
    kopSupport: "Підтримка",
    kopVoorkeuren: "Налаштування",
    kopMeer: "Більше",
    kopAccount: "Обліковий запис",
    vorigeRij: "Попередні замовники ({n})",
    rekeningnummer: "Номер рахунку",
    feestTitel: "Святкова тема",
    feestUitleg: "М'який сніг у верхній панелі взимку.",
    feestAan: "Увімк.",
    feestUit: "Вимк.",
    tekstTitel: "Розмір тексту",
    tekstUitleg: "Збільшує літери та кнопки в усьому застосунку на цьому пристрої.",
    tekstNormaal: "Звичайний",
    tekstGroot: "Великий",
    tekstExtra: "Дуже великий",
    vorigeTitel: "Попередні замовники",
    vorigeUitleg: "Компанії, для яких ви працювали через ZekerFlex, найновіші зверху. Враховуються лише роботи, які ви виконали особисто.",
    vorigeLeegTitel: "Попередніх замовників ще немає",
    vorigeLeegTekst: "Щойно ви відпрацюєте роботу, компанія з'явиться тут.",
    vorigeLeegKnop: "Шукати роботи",
    zoekLabel: "Пошук замовника",
    zoekPlaatshouder: "Пошук за назвою",
    geenResultaat: "Замовників не знайдено.",
    klussen: "Роботи: {n}",
    laatst: "Востаннє: {datum}",
    toonMeer: "Показати ще {n}",
    hoeTitel: "Як працюють відгуки?",
    hoeRegels: [
      "Замовник може оцінити вас, щойно завершиться робота, на яку вас було заплановано. Він ставить від 1 до 5 зірок і може додати коментар.",
      "Оцінка вгорі — це середнє всіх ваших відгуків, округлене до одного знака після коми, максимум 5 зірок.",
      "Хороші й гірші відгуки враховуються однаково.",
      "Найновіший відгук — угорі. Замовник може залишити один відгук за роботу.",
      "Замовники бачать ваше середнє й останні відгуки, коли переглядають ваш профіль.",
    ],
    bekijkKlus: "Переглянути цю роботу",
  },
});
