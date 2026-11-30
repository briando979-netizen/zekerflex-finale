// ---------------------------------------------------------------------------
// "Werken in Nederland" in vijf talen (28 nov 2026, eigenaar: "zichtbaarheid voor elk land en elke regio"). De openbare site
// was alleen Nederlands, terwijl de werkersapp ook Engels, Pools, Roemeens en Oekraïens spreekt: wie in Polen "praca w
// Holandii" zocht, vond ons nergens. Gemeten in het Caddy-log (21–28 nov, alleen bezoekers die het meetbaken van de pagina
// stuurden, zonder eigen adressen): 48% heeft de browser in het Engels, daarnaast Pools, Spaans, Arabisch, Russisch.
//
// Eén pagina per taal, met hreflang naar elkaar (x-default = Engels), elk met een eigen adres in die taal. Alleen wat echt zo
// werkt: de diensten zijn in Nederland (België of een ander land alleen met de vlag werk-in-belgie of werk-in-buitenland), ZekerFlex regelt geen woonruimte of reis en is geen uitzendbureau (lib/uitzend/
// model.ts), freelance met een KVK- of EU-btw-nummer (lib/matching/onderneming.ts), woonplaats buiten NL kan (lib/geo/
// thuisbasis.ts), vanaf 18. Puur bestand: de root-layout leest hier de taal van het adres voor <html lang>.
//
// 30 nov 2026 (eigenaar: "maak ZekerFlex nog zichtbaarder, wereldwijd"): plus de dertien EU-talen die de app automatisch
// vertaalt (Duits t/m Kroatisch), zodat iemand in Spanje, Bulgarije of Litouwen ons in zijn eigen taal vindt. Turks en Russisch
// bewust niet: daar heeft bijna niemand vrij werkrecht in Nederland, en de pagina belooft alleen wat klopt. De tekst zegt eerlijk
// dat de app die taal automatisch vertaalt.
// ---------------------------------------------------------------------------

export const WIN_TALEN = ["nl", "en", "pl", "ro", "uk", "de", "fr", "es", "pt", "it", "bg", "hu", "lt", "lv", "sk", "cs", "el", "hr"] as const;
export type WinTaal = (typeof WIN_TALEN)[number];

/** Het adres per taal, in die taal (zoekwoord in het adres). */
export const WIN_PADEN: Record<WinTaal, string> = {
  nl: "/werken-in-nederland",
  en: "/en/work-in-the-netherlands",
  pl: "/pl/praca-w-holandii",
  ro: "/ro/munca-in-olanda",
  uk: "/uk/robota-v-niderlandakh",
  de: "/de/arbeiten-in-den-niederlanden",
  fr: "/fr/travailler-aux-pays-bas",
  es: "/es/trabajar-en-holanda",
  pt: "/pt/trabalhar-na-holanda",
  it: "/it/lavorare-in-olanda",
  bg: "/bg/rabota-v-holandiya",
  hu: "/hu/munka-hollandiaban",
  lt: "/lt/darbas-olandijoje",
  lv: "/lv/darbs-niderlande",
  sk: "/sk/praca-v-holandsku",
  cs: "/cs/prace-v-nizozemsku",
  el: "/el/ergasia-stin-ollandia",
  hr: "/hr/posao-u-nizozemskoj",
};

/** De taal die een zoekmachine krijgt als geen van de andere past. */
export const WIN_STANDAARD: WinTaal = "en";

/** Open Graph-locale per taal. */
export const WIN_OG_LOCALE: Record<WinTaal, string> = {
  nl: "nl_NL",
  en: "en_GB",
  pl: "pl_PL",
  ro: "ro_RO",
  uk: "uk_UA",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  pt: "pt_PT",
  it: "it_IT",
  bg: "bg_BG",
  hu: "hu_HU",
  lt: "lt_LT",
  lv: "lv_LV",
  sk: "sk_SK",
  cs: "cs_CZ",
  el: "el_GR",
  hr: "hr_HR",
};

/** De taal van een van deze pagina's, of null voor elk ander adres. */
export function winTaalVanPad(pad: string | null | undefined): WinTaal | null {
  if (!pad) return null;
  const schoon = pad.length > 1 ? pad.replace(/\/+$/, "") : pad;
  return WIN_TALEN.find((t) => WIN_PADEN[t] === schoon) ?? null;
}

/** hreflang-tabel: elke taal plus x-default, met het volledige adres. */
export function winHreflang(basis: string): Record<string, string> {
  const uit: Record<string, string> = {};
  for (const t of WIN_TALEN) uit[t] = `${basis}${WIN_PADEN[t]}`;
  uit["x-default"] = `${basis}${WIN_PADEN[WIN_STANDAARD]}`;
  return uit;
}

export interface WinTekst {
  /** de naam van de taal in die taal, voor de taalkeuze */
  taalNaam: string;
  title: string;
  description: string;
  kruimel: string;
  eyebrow: string;
  kop: string;
  intro: string;
  knopStart: string;
  knopApp: string;
  fotoAlt: string;
  kenmerken: { kop: string; tekst: string }[];
  stappenKop: string;
  stappen: { titel: string; tekst: string }[];
  nodigKop: string;
  nodig: string[];
  eerlijkKop: string;
  /** het eerste punt is waar de diensten zijn: alleen Nederland (vlag werk-in-belgie uit) */
  eerlijk: string[];
  /** dat eerste punt als de vlag werk-in-belgie aan staat (lib/geo/vestiging-land.ts) */
  plaatsMetBelgie: string;
  /** dat eerste punt als de vlag werk-in-buitenland aan staat (elk land, gaat voor België) */
  plaatsMetBuitenland: string;
  /** achter het antwoord op "Wie is mijn werkgever?" (faq[3]) zodra een klus in België kan: daar is het bedrijf de werkgever (lib/belgie/) */
  werkgeverBelgie: string;
  faqKop: string;
  faq: { q: string; a: string }[];
  slotKop: string;
  slotTekst: string;
  andereTalen: string;
}

export const WIN_TEKST: Record<WinTaal, WinTekst> = {
  nl: {
    taalNaam: "Nederlands",
    title: "Werken in Nederland: flexwerk en bijbaan",
    description:
      "Woon je in België of elders en wil je in Nederland werken? Vind freelance en uitzendklussen in horeca, schoonmaak en logistiek. Gratis voor werkers.",
    kruimel: "Werken in Nederland",
    eyebrow: "Werken in Nederland",
    kop: "Werken in Nederland, ook als je over de grens woont",
    intro:
      "ZekerFlex is een Nederlandse app voor flexwerk: diensten in de horeca, schoonmaak, logistiek, retail en evenementen. Je kiest zelf welke diensten je doet. De app werkt in het Nederlands, Engels, Pools, Roemeens en Oekraïens.",
    knopStart: "Maak een account",
    knopApp: "Download de app",
    fotoAlt: "Een medewerker duwt een steekkar met dozen door een magazijn",
    kenmerken: [
      { kop: "€ 0", tekst: "Gratis voor werkers. De opdrachtgever betaalt de platformkosten." },
      { kop: "20 talen", tekst: "Nederlands, Engels, Pools, Roemeens en Oekraïens, en 15 talen automatisch vertaald, zoals Duits, Frans, Spaans en Turks. Je wisselt wanneer je wilt in de app." },
      { kop: "1 app", tekst: "Diensten, chat, uren en uitbetalingen op één plek." },
    ],
    stappenKop: "Zo werkt het",
    stappen: [
      { titel: "Maak je account", tekst: "Meld je aan met je e-mailadres en kies je taal. De app werkt ook op Android en iPhone." },
      { titel: "Check je ID", tekst: "Scan je paspoort of ID-kaart in de app. Zo weet de opdrachtgever wie er komt." },
      {
        titel: "Kies je soort werk",
        tekst:
          "Freelance klussen als je een eigen bedrijf hebt (een Nederlands KVK-nummer of een EU-btw-nummer). Uitzendklussen als je op contract werkt bij een uitzendbureau; dan heb je geen eigen bedrijf nodig.",
      },
      { titel: "Reageer en krijg je geld", tekst: "Reageer op een dienst bij jou in de buurt. Na afloop zet je je uren in de app. Je geld komt op je eigen bankrekening." },
    ],
    nodigKop: "Wat heb je nodig",
    nodig: [
      "Je bent 18 jaar of ouder.",
      "Je mag in Nederland werken: je hebt de nationaliteit van een EU/EER-land of Zwitserland, of een verblijfsvergunning waarmee je mag werken.",
      "Een paspoort of ID-kaart voor de ID-check.",
      "Een bankrekening met een IBAN voor je uitbetalingen.",
      "Voor freelance klussen: een eigen bedrijf met een Nederlands KVK-nummer of een EU-btw-nummer.",
      "Voor uitzendklussen: een BSN. Het uitzendbureau heeft dat nodig voor je loon. Woon je niet in Nederland? Dan krijg je een BSN als je je inschrijft als niet-ingezetene (RNI) bij een van de RNI-gemeenten.",
    ],
    plaatsMetBelgie: "De diensten zijn in Nederland, en bij sommige bedrijven in België.",
    plaatsMetBuitenland: "De diensten zijn in Nederland, en bij sommige bedrijven in een ander land.",
    werkgeverBelgie: "Bij een klus in België is het bedrijf zelf je werkgever, als student of flexi-jobber.",
    eerlijkKop: "Goed om te weten",
    eerlijk: [
      "Alle diensten zijn in Nederland.",
      "ZekerFlex regelt geen woonruimte en geen vervoer. Je hebt zelf een plek nodig om te verblijven.",
      "ZekerFlex is geen uitzendbureau. Bij een uitzendklus is het uitzendbureau je werkgever; bij een freelance klus werk je voor jezelf.",
      "Nieuwe diensten komen erbij als opdrachtgevers ze plaatsen. De app laat het je weten als er een dienst voor je is.",
    ],
    faqKop: "Veelgestelde vragen",
    faq: [
      {
        q: "Moet ik Nederlands spreken?",
        a: "Niet om de app te gebruiken: die werkt ook in het Engels, Pools, Roemeens en Oekraïens. Sommige diensten vragen wel Nederlands of Engels; lees de beschrijving van de dienst voordat je reageert.",
      },
      { q: "Kost het mij iets?", a: "Nee. ZekerFlex is gratis voor werkers. De opdrachtgever betaalt de platformkosten." },
      {
        q: "Kan ik me aanmelden vanuit België of een ander land?",
        a: "Ja. Bij het aanmelden kies je je land en vul je je woonplaats in; die hoeft niet in Nederland te liggen. Waar het werk is, staat bij elke dienst.",
      },
      {
        q: "Wie is mijn werkgever?",
        a: "Bij een uitzendklus het uitzendbureau: daar teken je je contract en dat bureau betaalt je loon, met een loonstrook. Bij een freelance klus werk je voor jezelf en maakt ZekerFlex je factuur.",
      },
      {
        q: "Wanneer krijg ik mijn geld?",
        a: "Bij een freelance klus: als de opdrachtgever betaalt, binnen 30 dagen. Bij een uitzendklus betaalt het uitzendbureau je loon op vaste momenten.",
      },
      { q: "Vanaf welke leeftijd kan ik werken?", a: "Vanaf 18 jaar." },
    ],
    slotKop: "Klaar om te beginnen?",
    slotTekst: "Maak je account in een paar minuten. Kies je taal, check je ID en kijk welke diensten er zijn.",
    andereTalen: "Deze pagina in een andere taal",
  },
  en: {
    taalNaam: "English",
    title: "Work in the Netherlands: shifts and side jobs",
    description:
      "Find freelance and agency shifts in the Netherlands in hospitality, cleaning and logistics. The ZekerFlex app works in English. Free for workers.",
    kruimel: "Work in the Netherlands",
    eyebrow: "Work in the Netherlands",
    kop: "Work in the Netherlands, in an app in your language",
    intro:
      "ZekerFlex is a Dutch app for flexible work: shifts in hospitality, cleaning, logistics, retail and events. You choose which shifts you take. The app works in English, Polish, Romanian, Ukrainian and Dutch.",
    knopStart: "Create an account",
    knopApp: "Download the app",
    fotoAlt: "A worker pushes a hand truck with boxes through a warehouse",
    kenmerken: [
      { kop: "€ 0", tekst: "Free for workers. The company pays the platform fee." },
      { kop: "20 languages", tekst: "English, Polish, Romanian, Ukrainian and Dutch, plus 15 languages translated automatically, such as German, French, Spanish and Turkish. Switch any time in the app." },
      { kop: "1 app", tekst: "Shifts, chat, hours and payments in one place." },
    ],
    stappenKop: "How it works",
    stappen: [
      { titel: "Create your account", tekst: "Sign up with your email address and choose your language. The app also works on Android and iPhone." },
      { titel: "Check your ID", tekst: "Scan your passport or ID card in the app. That way the company knows who is coming." },
      {
        titel: "Choose your type of work",
        tekst:
          "Freelance shifts if you have your own business (a Dutch KVK number or an EU VAT number). Agency shifts if you work on a contract with an employment agency; then you don't need your own business.",
      },
      { titel: "Respond and get paid", tekst: "Respond to a shift near you. After the shift you enter your hours in the app. The money goes to your own bank account." },
    ],
    nodigKop: "What you need",
    nodig: [
      "You are 18 or older.",
      "You are allowed to work in the Netherlands: you are a citizen of an EU/EEA country or Switzerland, or you have a residence permit that allows work.",
      "A passport or ID card for the ID check.",
      "A bank account with an IBAN for your payments.",
      "For freelance shifts: your own business with a Dutch KVK number or an EU VAT number.",
      "For agency shifts: a BSN (Dutch citizen service number). The agency needs it for your wages. Don't live in the Netherlands? You get a BSN when you register as a non-resident (RNI) at one of the RNI municipalities.",
    ],
    plaatsMetBelgie: "Shifts are in the Netherlands, and with some companies in Belgium.",
    plaatsMetBuitenland: "Shifts are in the Netherlands, and with some companies in another country.",
    werkgeverBelgie: "For a shift in Belgium, the company itself is your employer, as a student or flexi-jobber.",
    eerlijkKop: "Good to know before you come",
    eerlijk: [
      "All shifts are in the Netherlands.",
      "ZekerFlex does not arrange housing or travel. You need your own place to stay.",
      "ZekerFlex is not an employment agency. For an agency shift the agency is your employer; for a freelance shift you work for yourself.",
      "New shifts appear when companies post them. The app lets you know when there is a shift for you.",
    ],
    faqKop: "Frequently asked questions",
    faq: [
      {
        q: "Do I need to speak Dutch?",
        a: "Not to use the app: it also works in English, Polish, Romanian and Ukrainian. Some shifts do ask for Dutch or English; read the shift description before you respond.",
      },
      { q: "Does it cost me anything?", a: "No. ZekerFlex is free for workers. The company pays the platform fee." },
      {
        q: "Can I sign up from another country?",
        a: "Yes. When you sign up you choose your country and enter your home town; it does not have to be in the Netherlands. Each shift shows where the work is.",
      },
      {
        q: "Who is my employer?",
        a: "For an agency shift, the employment agency: you sign your contract with them and they pay your wages, with a payslip. For a freelance shift you work for yourself and ZekerFlex makes your invoice.",
      },
      {
        q: "When do I get paid?",
        a: "For a freelance shift: when the company pays, within 30 days. For an agency shift the agency pays your wages on fixed days.",
      },
      { q: "From what age can I work?", a: "From 18." },
    ],
    slotKop: "Ready to start?",
    slotTekst: "Create your account in a few minutes. Choose your language, check your ID and see which shifts there are.",
    andereTalen: "This page in another language",
  },
  pl: {
    taalNaam: "Polski",
    title: "Praca w Holandii: zmiany i praca dorywcza",
    description:
      "Znajdź zlecenia freelance i pracę przez agencję w Holandii: gastronomia, sprzątanie, logistyka. Aplikacja ZekerFlex po polsku. Za darmo dla pracowników.",
    kruimel: "Praca w Holandii",
    eyebrow: "Praca w Holandii",
    kop: "Praca w Holandii w aplikacji po polsku",
    intro:
      "ZekerFlex to holenderska aplikacja do pracy elastycznej: zmiany w gastronomii, sprzątaniu, logistyce, handlu i na eventach. Sam wybierasz, które zmiany bierzesz. Aplikacja działa po polsku, angielsku, rumuńsku, ukraińsku i niderlandzku.",
    knopStart: "Załóż konto",
    knopApp: "Pobierz aplikację",
    fotoAlt: "Pracownik pcha wózek z kartonami przez magazyn",
    kenmerken: [
      { kop: "0 €", tekst: "Za darmo dla pracowników. Opłatę za platformę płaci firma." },
      { kop: "20 języków", tekst: "Polski, angielski, rumuński, ukraiński i niderlandzki oraz 15 języków tłumaczonych automatycznie, np. niemiecki, francuski, hiszpański i turecki. Język zmienisz w każdej chwili w aplikacji." },
      { kop: "1 aplikacja", tekst: "Zmiany, czat, godziny i wypłaty w jednym miejscu." },
    ],
    stappenKop: "Jak to działa",
    stappen: [
      { titel: "Załóż konto", tekst: "Zarejestruj się adresem e-mail i wybierz język. Aplikacja działa też na Androidzie i iPhonie." },
      { titel: "Potwierdź tożsamość", tekst: "Zeskanuj w aplikacji paszport lub dowód osobisty. Dzięki temu firma wie, kto przyjdzie." },
      {
        titel: "Wybierz rodzaj pracy",
        tekst:
          "Zlecenia freelance, jeśli masz własną firmę (holenderski numer KVK lub unijny numer VAT). Zmiany przez agencję pracy, jeśli pracujesz na umowie z agencją; wtedy nie potrzebujesz własnej firmy.",
      },
      { titel: "Zgłoś się i odbierz pieniądze", tekst: "Zgłoś się na zmianę w pobliżu. Po pracy wpisujesz godziny w aplikacji. Pieniądze trafiają na Twoje własne konto bankowe." },
    ],
    nodigKop: "Czego potrzebujesz",
    nodig: [
      "Masz co najmniej 18 lat.",
      "Możesz legalnie pracować w Holandii: masz obywatelstwo kraju UE/EOG lub Szwajcarii albo dokument pobytowy, który pozwala na pracę.",
      "Paszport lub dowód osobisty do weryfikacji tożsamości.",
      "Konto bankowe z numerem IBAN do wypłat.",
      "Do zleceń freelance: własna firma z holenderskim numerem KVK lub unijnym numerem VAT.",
      "Do zmian przez agencję: numer BSN (holenderski numer identyfikacyjny). Agencja potrzebuje go do wypłaty wynagrodzenia. Nie mieszkasz w Holandii? BSN dostaniesz po rejestracji jako nierezydent (RNI) w jednej z gmin RNI.",
    ],
    plaatsMetBelgie: "Zmiany są w Holandii, a w niektórych firmach także w Belgii.",
    plaatsMetBuitenland: "Zmiany są w Holandii, a w niektórych firmach także w innym kraju.",
    werkgeverBelgie: "Przy zmianie w Belgii pracodawcą jest sama firma: pracujesz jako student lub w ramach flexi-job.",
    eerlijkKop: "Dobrze wiedzieć przed przyjazdem",
    eerlijk: [
      "Wszystkie zmiany są w Holandii.",
      "ZekerFlex nie zapewnia mieszkania ani dojazdu. Potrzebujesz własnego miejsca do spania.",
      "ZekerFlex nie jest agencją pracy. Przy zmianie przez agencję Twoim pracodawcą jest agencja; przy zleceniu freelance pracujesz na własny rachunek.",
      "Nowe zmiany pojawiają się, gdy firmy je dodają. Aplikacja da Ci znać, gdy pojawi się zmiana dla Ciebie.",
    ],
    faqKop: "Najczęstsze pytania",
    faq: [
      {
        q: "Czy muszę mówić po niderlandzku?",
        a: "Nie, żeby korzystać z aplikacji: działa też po polsku, angielsku, rumuńsku i ukraińsku. Niektóre zmiany wymagają niderlandzkiego lub angielskiego; przeczytaj opis zmiany, zanim się zgłosisz.",
      },
      { q: "Czy to coś kosztuje?", a: "Nie. ZekerFlex jest za darmo dla pracowników. Opłatę za platformę płaci firma." },
      {
        q: "Czy mogę się zarejestrować z Polski?",
        a: "Tak. Przy rejestracji wybierasz kraj i podajesz swoją miejscowość; nie musi być w Holandii. Przy każdej zmianie widać, gdzie jest praca.",
      },
      {
        q: "Kto jest moim pracodawcą?",
        a: "Przy zmianie przez agencję: agencja pracy. Z nią podpisujesz umowę i ona wypłaca wynagrodzenie z odcinkiem płacowym. Przy zleceniu freelance pracujesz na własny rachunek, a ZekerFlex przygotowuje Twoją fakturę.",
      },
      {
        q: "Kiedy dostanę pieniądze?",
        a: "Przy zleceniu freelance: gdy firma zapłaci, w ciągu 30 dni. Przy zmianie przez agencję agencja wypłaca wynagrodzenie w stałych terminach.",
      },
      { q: "Od ilu lat mogę pracować?", a: "Od 18 lat." },
    ],
    slotKop: "Zaczynamy?",
    slotTekst: "Załóż konto w kilka minut. Wybierz język, potwierdź tożsamość i zobacz, jakie są zmiany.",
    andereTalen: "Ta strona w innym języku",
  },
  ro: {
    taalNaam: "Română",
    title: "Muncă în Olanda: ture și joburi flexibile",
    description:
      "Găsește ture freelance și prin agenție în Olanda: horeca, curățenie, logistică. Aplicația ZekerFlex în limba română. Gratuit pentru lucrători.",
    kruimel: "Muncă în Olanda",
    eyebrow: "Muncă în Olanda",
    kop: "Muncă în Olanda, într-o aplicație în limba română",
    intro:
      "ZekerFlex este o aplicație olandeză pentru muncă flexibilă: ture în horeca, curățenie, logistică, comerț și evenimente. Tu alegi ce ture iei. Aplicația funcționează în română, engleză, poloneză, ucraineană și neerlandeză.",
    knopStart: "Creează un cont",
    knopApp: "Descarcă aplicația",
    fotoAlt: "Un lucrător împinge un cărucior cu cutii printr-un depozit",
    kenmerken: [
      { kop: "0 €", tekst: "Gratuit pentru lucrători. Firma plătește taxa platformei." },
      { kop: "20 de limbi", tekst: "Română, engleză, poloneză, ucraineană și neerlandeză, plus 15 limbi traduse automat, de exemplu germană, franceză, spaniolă și turcă. Schimbi limba oricând în aplicație." },
      { kop: "1 aplicație", tekst: "Ture, chat, ore și plăți într-un singur loc." },
    ],
    stappenKop: "Cum funcționează",
    stappen: [
      { titel: "Creează-ți contul", tekst: "Înregistrează-te cu adresa de e-mail și alege limba. Aplicația merge și pe Android și iPhone." },
      { titel: "Verifică-ți identitatea", tekst: "Scanează pașaportul sau cartea de identitate în aplicație. Așa firma știe cine vine." },
      {
        titel: "Alege tipul de muncă",
        tekst:
          "Ture freelance, dacă ai propria firmă (număr KVK olandez sau cod de TVA din UE). Ture prin agenție, dacă lucrezi cu contract la o agenție de muncă; atunci nu ai nevoie de firmă proprie.",
      },
      { titel: "Aplică și primește banii", tekst: "Aplică la o tură din apropiere. După tură îți introduci orele în aplicație. Banii ajung în contul tău bancar." },
    ],
    nodigKop: "Ce îți trebuie",
    nodig: [
      "Ai cel puțin 18 ani.",
      "Ai dreptul să lucrezi în Olanda: ești cetățean al unei țări din UE/SEE sau al Elveției, ori ai un permis de ședere care îți permite să lucrezi.",
      "Un pașaport sau o carte de identitate pentru verificare.",
      "Un cont bancar cu IBAN pentru plăți.",
      "Pentru ture freelance: firmă proprie cu număr KVK olandez sau cod de TVA din UE.",
      "Pentru ture prin agenție: un BSN (numărul de identificare olandez). Agenția are nevoie de el pentru salariu. Nu locuiești în Olanda? Primești un BSN când te înregistrezi ca nerezident (RNI) la una dintre primăriile RNI.",
    ],
    plaatsMetBelgie: "Turele sunt în Olanda, iar la unele firme și în Belgia.",
    plaatsMetBuitenland: "Turele sunt în Olanda, iar la unele firme și în altă țară.",
    werkgeverBelgie: "La o tură în Belgia, angajatorul tău este chiar firma, ca student sau cu flexi-job.",
    eerlijkKop: "Bine de știut înainte să vii",
    eerlijk: [
      "Toate turele sunt în Olanda.",
      "ZekerFlex nu oferă cazare și nici transport. Ai nevoie de propria locuință.",
      "ZekerFlex nu este o agenție de muncă. La o tură prin agenție, angajatorul tău este agenția; la o tură freelance lucrezi pe cont propriu.",
      "Ture noi apar când firmele le publică. Aplicația te anunță când apare o tură potrivită pentru tine.",
    ],
    faqKop: "Întrebări frecvente",
    faq: [
      {
        q: "Trebuie să vorbesc neerlandeză?",
        a: "Nu ca să folosești aplicația: merge și în română, engleză, poloneză și ucraineană. Unele ture cer neerlandeză sau engleză; citește descrierea turei înainte să aplici.",
      },
      { q: "Mă costă ceva?", a: "Nu. ZekerFlex este gratuit pentru lucrători. Firma plătește taxa platformei." },
      {
        q: "Mă pot înregistra din România?",
        a: "Da. La înregistrare alegi țara și localitatea ta; nu trebuie să fie în Olanda. La fiecare tură vezi unde este munca.",
      },
      {
        q: "Cine este angajatorul meu?",
        a: "La o tură prin agenție: agenția de muncă. Cu ea semnezi contractul și ea îți plătește salariul, cu fluturaș de salariu. La o tură freelance lucrezi pe cont propriu, iar ZekerFlex îți face factura.",
      },
      {
        q: "Când primesc banii?",
        a: "La o tură freelance: când plătește firma, în cel mult 30 de zile. La o tură prin agenție, agenția îți plătește salariul la date fixe.",
      },
      { q: "De la ce vârstă pot lucra?", a: "De la 18 ani." },
    ],
    slotKop: "Gata să începi?",
    slotTekst: "Creează-ți contul în câteva minute. Alege limba, verifică-ți identitatea și vezi ce ture sunt.",
    andereTalen: "Această pagină în altă limbă",
  },
  uk: {
    taalNaam: "Українська",
    title: "Робота в Нідерландах: зміни та підробіток",
    description:
      "Знайдіть зміни як фрилансер або через агентство в Нідерландах: ресторани, прибирання, логістика. Застосунок ZekerFlex українською. Безкоштовно для працівників.",
    kruimel: "Робота в Нідерландах",
    eyebrow: "Робота в Нідерландах",
    kop: "Робота в Нідерландах у застосунку українською",
    intro:
      "ZekerFlex — нідерландський застосунок для гнучкої роботи: зміни в ресторанах і готелях, прибиранні, логістиці, торгівлі та на заходах. Ви самі обираєте, які зміни брати. Застосунок працює українською, англійською, польською, румунською та нідерландською.",
    knopStart: "Створити акаунт",
    knopApp: "Завантажити застосунок",
    fotoAlt: "Працівник везе візок із коробками складом",
    kenmerken: [
      { kop: "0 €", tekst: "Безкоштовно для працівників. Плату за платформу сплачує компанія." },
      { kop: "20 мов", tekst: "Українська, англійська, польська, румунська та нідерландська, а також 15 мов з автоматичним перекладом, як-от німецька, французька, іспанська й турецька. Мову можна змінити будь-коли в застосунку." },
      { kop: "1 застосунок", tekst: "Зміни, чат, години та виплати в одному місці." },
    ],
    stappenKop: "Як це працює",
    stappen: [
      { titel: "Створіть акаунт", tekst: "Зареєструйтеся за адресою електронної пошти й оберіть мову. Застосунок працює також на Android та iPhone." },
      { titel: "Підтвердіть особу", tekst: "Відскануйте паспорт або ID-картку в застосунку. Так компанія знає, хто прийде." },
      {
        titel: "Оберіть тип роботи",
        tekst:
          "Зміни як фрилансер, якщо у вас є власна компанія (нідерландський номер KVK або номер платника ПДВ у ЄС). Зміни через агентство, якщо ви працюєте за договором з агентством праці; тоді власна компанія не потрібна.",
      },
      { titel: "Відгукніться й отримайте гроші", tekst: "Відгукніться на зміну поруч із вами. Після зміни внесіть години в застосунку. Гроші надходять на ваш власний банківський рахунок." },
    ],
    nodigKop: "Що вам потрібно",
    nodig: [
      "Вам щонайменше 18 років.",
      "Ви маєте право працювати в Нідерландах: громадянство країни ЄС/ЄЕЗ чи Швейцарії, дозвіл на проживання, який дозволяє працювати, або тимчасовий захист у Нідерландах.",
      "Паспорт або ID-картка для перевірки особи.",
      "Банківський рахунок з IBAN для виплат.",
      "Для змін як фрилансер: власна компанія з нідерландським номером KVK або номером платника ПДВ у ЄС.",
      "Для змін через агентство: BSN (нідерландський персональний номер). Агентству він потрібен для зарплати. Живете в Нідерландах — BSN ви отримуєте під час реєстрації в муніципалітеті; не живете — після реєстрації як нерезидент (RNI).",
    ],
    plaatsMetBelgie: "Зміни — у Нідерландах, а в деяких компаній також у Бельгії.",
    plaatsMetBuitenland: "Зміни — у Нідерландах, а в деяких компаній також в іншій країні.",
    werkgeverBelgie: "На зміні в Бельгії ваш роботодавець — сама компанія: ви працюєте як студент або за flexi-job.",
    eerlijkKop: "Варто знати заздалегідь",
    eerlijk: [
      "Усі зміни — у Нідерландах.",
      "ZekerFlex не надає житло й не організовує дорогу. Вам потрібне власне місце, де жити.",
      "ZekerFlex не є агентством праці. На зміні через агентство ваш роботодавець — агентство; як фрилансер ви працюєте на себе.",
      "Нові зміни з'являються, коли компанії їх публікують. Застосунок повідомить вас, коли з'явиться зміна для вас.",
    ],
    faqKop: "Часті запитання",
    faq: [
      {
        q: "Чи потрібно знати нідерландську?",
        a: "Для користування застосунком — ні: він працює також українською, англійською, польською та румунською. Деякі зміни вимагають нідерландської або англійської; прочитайте опис зміни, перш ніж відгукнутися.",
      },
      { q: "Чи це щось коштує?", a: "Ні. ZekerFlex безкоштовний для працівників. Плату за платформу сплачує компанія." },
      {
        q: "Я з України. Чи можу я працювати?",
        a: "Так, якщо у вас є тимчасовий захист у Нідерландах або інший дозвіл на проживання, який дозволяє працювати. Для перевірки особи в застосунку підійде ваш паспорт.",
      },
      {
        q: "Хто мій роботодавець?",
        a: "На зміні через агентство — агентство праці: з ним ви підписуєте договір, і воно виплачує зарплату з розрахунковим листком. На зміні як фрилансер ви працюєте на себе, а ZekerFlex складає ваш рахунок.",
      },
      {
        q: "Коли я отримаю гроші?",
        a: "На зміні як фрилансер — коли компанія заплатить, протягом 30 днів. На зміні через агентство агентство виплачує зарплату у визначені дні.",
      },
      { q: "З якого віку можна працювати?", a: "З 18 років." },
    ],
    slotKop: "Готові почати?",
    slotTekst: "Створіть акаунт за кілька хвилин. Оберіть мову, підтвердьте особу й подивіться, які є зміни.",
    andereTalen: "Ця сторінка іншою мовою",
  },
  de: {
    taalNaam: "Deutsch",
    title: "Arbeit in den Niederlanden: Schichten, Nebenjobs",
    description:
      "Finde Freelance- und Zeitarbeitsschichten in den Niederlanden in Gastronomie, Reinigung und Logistik. Die ZekerFlex-App gibt es auch auf Deutsch. Kostenlos.",
    kruimel: "Arbeiten in den Niederlanden",
    eyebrow: "Arbeiten in den Niederlanden",
    kop: "Arbeiten in den Niederlanden, mit einer App auf Deutsch",
    intro:
      "ZekerFlex ist eine niederländische App für flexibles Arbeiten: Schichten in Gastronomie, Reinigung, Logistik, Einzelhandel und bei Events. Du entscheidest selbst, welche Schichten du übernimmst. Die App funktioniert auch auf Deutsch (automatisch übersetzt), außerdem auf Englisch, Polnisch, Rumänisch, Ukrainisch und Niederländisch.",
    knopStart: "Konto erstellen",
    knopApp: "App herunterladen",
    fotoAlt: "Ein Arbeiter schiebt eine Sackkarre mit Kartons durch ein Lager",
    kenmerken: [
      { kop: "0 €", tekst: "Kostenlos für Arbeitskräfte. Das Unternehmen zahlt die Plattformgebühr." },
      { kop: "20 Sprachen", tekst: "Englisch, Polnisch, Rumänisch, Ukrainisch und Niederländisch sind von Hand übersetzt, dazu kommen 15 automatisch übersetzte Sprachen, darunter Deutsch, Französisch, Spanisch und Türkisch. In der App ist Deutsch automatisch übersetzt. Du kannst jederzeit wechseln." },
      { kop: "1 App", tekst: "Schichten, Chat, Stunden und Auszahlungen an einem Ort." },
    ],
    stappenKop: "So funktioniert es",
    stappen: [
      { titel: "Konto erstellen", tekst: "Melde dich mit deiner E-Mail-Adresse an und wähle deine Sprache. Die App funktioniert auch auf Android und iPhone." },
      { titel: "Ausweis prüfen", tekst: "Scanne deinen Reisepass oder Personalausweis in der App. So weiß das Unternehmen, wer kommt." },
      {
        titel: "Art der Arbeit wählen",
        tekst:
          "Freelance-Aufträge, wenn du ein eigenes Unternehmen hast (eine niederländische KVK-Nummer oder eine EU-Umsatzsteuer-ID). Zeitarbeitsschichten, wenn du mit einem Vertrag bei einer Zeitarbeitsfirma arbeitest; dann brauchst du kein eigenes Unternehmen.",
      },
      { titel: "Bewerben und bezahlt werden", tekst: "Bewirb dich auf eine Schicht in deiner Nähe. Nach der Schicht trägst du deine Stunden in der App ein. Das Geld geht auf dein eigenes Bankkonto." },
    ],
    nodigKop: "Was du brauchst",
    nodig: [
      "Du bist mindestens 18 Jahre alt.",
      "Du darfst in den Niederlanden arbeiten: Du hast die Staatsangehörigkeit eines EU-/EWR-Landes oder der Schweiz oder einen Aufenthaltstitel, der Arbeit erlaubt.",
      "Ein Reisepass oder Personalausweis für die Ausweisprüfung.",
      "Ein Bankkonto mit IBAN für deine Auszahlungen.",
      "Für Freelance-Aufträge: ein eigenes Unternehmen mit niederländischer KVK-Nummer oder EU-Umsatzsteuer-ID.",
      "Für Zeitarbeitsschichten: eine BSN (niederländische Bürgerservicenummer). Die Zeitarbeitsfirma braucht sie für deinen Lohn. Du wohnst nicht in den Niederlanden? Dann bekommst du eine BSN, wenn du dich als Nichtansässiger (RNI) bei einer der RNI-Gemeinden registrierst.",
    ],
    plaatsMetBelgie: "Die Schichten sind in den Niederlanden, bei einigen Unternehmen auch in Belgien.",
    plaatsMetBuitenland: "Die Schichten sind in den Niederlanden, bei einigen Unternehmen auch in einem anderen Land.",
    werkgeverBelgie: "Bei einer Schicht in Belgien ist das Unternehmen selbst dein Arbeitgeber, als Student oder Flexi-Jobber.",
    eerlijkKop: "Gut zu wissen vor der Anreise",
    eerlijk: [
      "Alle Schichten sind in den Niederlanden.",
      "ZekerFlex organisiert weder Unterkunft noch Anreise. Du brauchst eine eigene Unterkunft.",
      "ZekerFlex ist keine Zeitarbeitsfirma. Bei einer Zeitarbeitsschicht ist die Zeitarbeitsfirma dein Arbeitgeber; bei einem Freelance-Auftrag arbeitest du für dich selbst.",
      "Neue Schichten erscheinen, sobald Unternehmen sie einstellen. Die App sagt dir Bescheid, wenn es eine Schicht für dich gibt.",
    ],
    faqKop: "Häufige Fragen",
    faq: [
      {
        q: "Muss ich Niederländisch sprechen?",
        a: "Nicht, um die App zu nutzen: Sie funktioniert auch auf Deutsch (automatisch übersetzt), außerdem auf Englisch, Polnisch, Rumänisch und Ukrainisch. Manche Schichten verlangen Niederländisch oder Englisch; lies die Beschreibung der Schicht, bevor du dich bewirbst.",
      },
      { q: "Kostet es mich etwas?", a: "Nein. ZekerFlex ist für Arbeitskräfte kostenlos. Das Unternehmen zahlt die Plattformgebühr." },
      {
        q: "Kann ich mich aus einem anderen Land anmelden?",
        a: "Ja. Bei der Anmeldung wählst du dein Land und gibst deinen Wohnort ein; er muss nicht in den Niederlanden liegen. Bei jeder Schicht steht, wo die Arbeit stattfindet.",
      },
      {
        q: "Wer ist mein Arbeitgeber?",
        a: "Bei einer Zeitarbeitsschicht die Zeitarbeitsfirma: Mit ihr schließt du deinen Vertrag ab, und sie zahlt deinen Lohn, mit Lohnabrechnung. Bei einem Freelance-Auftrag arbeitest du für dich selbst, und ZekerFlex erstellt deine Rechnung.",
      },
      {
        q: "Wann bekomme ich mein Geld?",
        a: "Bei einem Freelance-Auftrag: wenn das Unternehmen zahlt, innerhalb von 30 Tagen. Bei einer Zeitarbeitsschicht zahlt die Zeitarbeitsfirma deinen Lohn zu festen Terminen.",
      },
      { q: "Ab welchem Alter kann ich arbeiten?", a: "Ab 18." },
    ],
    slotKop: "Bereit loszulegen?",
    slotTekst: "Erstelle dein Konto in wenigen Minuten. Wähle deine Sprache, prüfe deinen Ausweis und sieh, welche Schichten es gibt.",
    andereTalen: "Diese Seite in einer anderen Sprache",
  },
  fr: {
    taalNaam: "Français",
    title: "Travailler aux Pays-Bas : missions, petits jobs",
    description:
      "Trouvez des missions freelance et d'intérim aux Pays-Bas : restauration, nettoyage, logistique. L'app ZekerFlex fonctionne aussi en français. Gratuit.",
    kruimel: "Travailler aux Pays-Bas",
    eyebrow: "Travailler aux Pays-Bas",
    kop: "Travailler aux Pays-Bas, avec une app en français",
    intro:
      "ZekerFlex est une app néerlandaise pour le travail flexible : missions dans l'hôtellerie-restauration, le nettoyage, la logistique, le commerce et l'événementiel. Vous choisissez vous-même les missions que vous acceptez. L'app fonctionne aussi en français (traduction automatique), ainsi qu'en anglais, polonais, roumain, ukrainien et néerlandais.",
    knopStart: "Créer un compte",
    knopApp: "Télécharger l'app",
    fotoAlt: "Un employé pousse un diable chargé de cartons dans un entrepôt",
    kenmerken: [
      { kop: "0 €", tekst: "Gratuit pour les travailleurs. L'entreprise paie les frais de plateforme." },
      { kop: "20 langues", tekst: "L'anglais, le polonais, le roumain, l'ukrainien et le néerlandais sont traduits à la main, auxquels s'ajoutent 15 langues traduites automatiquement, dont l'allemand, le français, l'espagnol et le turc. Dans l'app, le français est traduit automatiquement. Vous pouvez changer de langue à tout moment." },
      { kop: "1 app", tekst: "Missions, messagerie, heures et paiements au même endroit." },
    ],
    stappenKop: "Comment ça marche",
    stappen: [
      { titel: "Créez votre compte", tekst: "Inscrivez-vous avec votre adresse e-mail et choisissez votre langue. L'app fonctionne aussi sur Android et iPhone." },
      { titel: "Vérifiez votre identité", tekst: "Scannez votre passeport ou votre carte d'identité dans l'app. Ainsi, l'entreprise sait qui vient." },
      {
        titel: "Choisissez votre type de travail",
        tekst:
          "Des missions freelance si vous avez votre propre entreprise (un numéro KVK néerlandais ou un numéro de TVA européen). Des missions d'intérim si vous travaillez sous contrat avec une agence d'intérim ; vous n'avez alors pas besoin de votre propre entreprise.",
      },
      { titel: "Postulez et soyez payé", tekst: "Postulez à une mission près de chez vous. Après la mission, vous saisissez vos heures dans l'app. L'argent est versé sur votre propre compte bancaire." },
    ],
    nodigKop: "Ce dont vous avez besoin",
    nodig: [
      "Vous avez 18 ans ou plus.",
      "Vous avez le droit de travailler aux Pays-Bas : vous avez la nationalité d'un pays de l'UE/EEE ou de la Suisse, ou un titre de séjour qui autorise le travail.",
      "Un passeport ou une carte d'identité pour la vérification d'identité.",
      "Un compte bancaire avec un IBAN pour vos paiements.",
      "Pour les missions freelance : une entreprise avec un numéro KVK néerlandais ou un numéro de TVA européen.",
      "Pour les missions d'intérim : un BSN (numéro de service citoyen néerlandais). L'agence d'intérim en a besoin pour votre salaire. Vous n'habitez pas aux Pays-Bas ? Vous obtenez un BSN en vous inscrivant comme non-résident (RNI) auprès d'une des communes RNI.",
    ],
    plaatsMetBelgie: "Les missions ont lieu aux Pays-Bas, et chez certaines entreprises en Belgique.",
    plaatsMetBuitenland: "Les missions ont lieu aux Pays-Bas, et chez certaines entreprises dans un autre pays.",
    werkgeverBelgie: "Pour une mission en Belgique, c'est l'entreprise elle-même qui est votre employeur, en tant qu'étudiant ou flexi-jobber.",
    eerlijkKop: "Bon à savoir avant de venir",
    eerlijk: [
      "Toutes les missions ont lieu aux Pays-Bas.",
      "ZekerFlex ne s'occupe ni du logement ni du transport. Vous devez avoir votre propre endroit où loger.",
      "ZekerFlex n'est pas une agence d'intérim. Pour une mission d'intérim, l'agence est votre employeur ; pour une mission freelance, vous travaillez pour vous-même.",
      "De nouvelles missions apparaissent quand des entreprises les publient. L'app vous prévient lorsqu'il y a une mission pour vous.",
    ],
    faqKop: "Questions fréquentes",
    faq: [
      {
        q: "Dois-je parler néerlandais ?",
        a: "Pas pour utiliser l'app : elle fonctionne aussi en français (traduction automatique), ainsi qu'en anglais, polonais, roumain et ukrainien. Certaines missions demandent du néerlandais ou de l'anglais ; lisez la description de la mission avant de postuler.",
      },
      { q: "Est-ce que cela me coûte quelque chose ?", a: "Non. ZekerFlex est gratuit pour les travailleurs. L'entreprise paie les frais de plateforme." },
      {
        q: "Puis-je m'inscrire depuis un autre pays ?",
        a: "Oui. À l'inscription, vous choisissez votre pays et indiquez votre ville de résidence ; elle n'a pas besoin d'être aux Pays-Bas. Chaque mission indique où se déroule le travail.",
      },
      {
        q: "Qui est mon employeur ?",
        a: "Pour une mission d'intérim, c'est l'agence d'intérim : vous signez votre contrat avec elle et elle verse votre salaire, avec une fiche de paie. Pour une mission freelance, vous travaillez pour vous-même et ZekerFlex établit votre facture.",
      },
      {
        q: "Quand suis-je payé ?",
        a: "Pour une mission freelance : quand l'entreprise paie, dans un délai de 30 jours. Pour une mission d'intérim, l'agence verse votre salaire à des dates fixes.",
      },
      { q: "À partir de quel âge puis-je travailler ?", a: "À partir de 18 ans." },
    ],
    slotKop: "Prêt à commencer ?",
    slotTekst: "Créez votre compte en quelques minutes. Choisissez votre langue, vérifiez votre identité et découvrez les missions disponibles.",
    andereTalen: "Cette page dans une autre langue",
  },
  es: {
    taalNaam: "Español",
    title: "Trabajar en Países Bajos: turnos y empleos extra",
    description:
      "Encuentra turnos freelance y de agencia en Países Bajos: hostelería, limpieza y logística. ZekerFlex funciona también en español. Gratis para trabajadores.",
    kruimel: "Trabajar en Países Bajos",
    eyebrow: "Trabajar en Países Bajos",
    kop: "Trabajar en Países Bajos, con una app en español",
    intro:
      "ZekerFlex es una app neerlandesa para el trabajo flexible: turnos en hostelería, limpieza, logística, comercio y eventos. Tú eliges qué turnos haces. La app funciona también en español (traducido automáticamente), además de en inglés, polaco, rumano, ucraniano y neerlandés.",
    knopStart: "Crear una cuenta",
    knopApp: "Descargar la app",
    fotoAlt: "Un trabajador empuja una carretilla con cajas por un almacén",
    kenmerken: [
      { kop: "0 €", tekst: "Gratis para los trabajadores. La empresa paga la tarifa de la plataforma." },
      { kop: "20 idiomas", tekst: "Inglés, polaco, rumano, ucraniano y neerlandés están traducidos a mano, y además hay 15 idiomas traducidos automáticamente, como alemán, francés, español y turco. En la app, el español está traducido automáticamente. Puedes cambiar de idioma cuando quieras." },
      { kop: "1 app", tekst: "Turnos, chat, horas y pagos en un solo lugar." },
    ],
    stappenKop: "Cómo funciona",
    stappen: [
      { titel: "Crea tu cuenta", tekst: "Regístrate con tu correo electrónico y elige tu idioma. La app también funciona en Android y iPhone." },
      { titel: "Verifica tu identidad", tekst: "Escanea tu pasaporte o tu documento de identidad en la app. Así la empresa sabe quién va a ir." },
      {
        titel: "Elige tu tipo de trabajo",
        tekst:
          "Turnos freelance si tienes tu propio negocio (un número KVK neerlandés o un número de IVA de la UE). Turnos de agencia si trabajas con contrato en una agencia de trabajo temporal; entonces no necesitas un negocio propio.",
      },
      { titel: "Responde y cobra", tekst: "Responde a un turno cerca de ti. Después del turno, introduces tus horas en la app. El dinero va a tu propia cuenta bancaria." },
    ],
    nodigKop: "Qué necesitas",
    nodig: [
      "Tienes 18 años o más.",
      "Puedes trabajar en Países Bajos: tienes la nacionalidad de un país de la UE/EEE o de Suiza, o un permiso de residencia que permite trabajar.",
      "Un pasaporte o documento de identidad para la verificación de identidad.",
      "Una cuenta bancaria con IBAN para tus pagos.",
      "Para turnos freelance: tu propio negocio con un número KVK neerlandés o un número de IVA de la UE.",
      "Para turnos de agencia: un BSN (número de servicio ciudadano neerlandés). La agencia lo necesita para tu salario. ¿No vives en Países Bajos? Recibes un BSN al inscribirte como no residente (RNI) en uno de los municipios RNI.",
    ],
    plaatsMetBelgie: "Los turnos son en Países Bajos y, con algunas empresas, en Bélgica.",
    plaatsMetBuitenland: "Los turnos son en Países Bajos y, con algunas empresas, en otro país.",
    werkgeverBelgie: "En un turno en Bélgica, la propia empresa es tu empleador, como estudiante o flexi-jobber.",
    eerlijkKop: "Conviene saber antes de venir",
    eerlijk: [
      "Todos los turnos son en Países Bajos.",
      "ZekerFlex no gestiona alojamiento ni transporte. Necesitas tu propio lugar donde alojarte.",
      "ZekerFlex no es una agencia de trabajo temporal. En un turno de agencia, la agencia es tu empleador; en un turno freelance trabajas por cuenta propia.",
      "Aparecen nuevos turnos cuando las empresas los publican. La app te avisa cuando hay un turno para ti.",
    ],
    faqKop: "Preguntas frecuentes",
    faq: [
      {
        q: "¿Tengo que hablar neerlandés?",
        a: "No para usar la app: funciona también en español (traducido automáticamente), además de en inglés, polaco, rumano y ucraniano. Algunos turnos piden neerlandés o inglés; lee la descripción del turno antes de responder.",
      },
      { q: "¿Me cuesta algo?", a: "No. ZekerFlex es gratis para los trabajadores. La empresa paga la tarifa de la plataforma." },
      {
        q: "¿Puedo registrarme desde otro país?",
        a: "Sí. Al registrarte eliges tu país e indicas tu localidad de residencia; no tiene que estar en Países Bajos. Cada turno indica dónde es el trabajo.",
      },
      {
        q: "¿Quién es mi empleador?",
        a: "En un turno de agencia, la agencia de trabajo temporal: firmas tu contrato con ella y ella paga tu salario, con nómina. En un turno freelance trabajas por cuenta propia y ZekerFlex genera tu factura.",
      },
      {
        q: "¿Cuándo cobro?",
        a: "En un turno freelance: cuando la empresa paga, en un plazo de 30 días. En un turno de agencia, la agencia paga tu salario en fechas fijas.",
      },
      { q: "¿Desde qué edad puedo trabajar?", a: "Desde los 18 años." },
    ],
    slotKop: "¿Listo para empezar?",
    slotTekst: "Crea tu cuenta en unos minutos. Elige tu idioma, verifica tu identidad y mira qué turnos hay.",
    andereTalen: "Esta página en otro idioma",
  },
  pt: {
    taalNaam: "Português",
    title: "Trabalhar nos Países Baixos: turnos e biscates",
    description:
      "Encontre turnos freelance e de trabalho temporário nos Países Baixos: hotelaria, limpeza e logística. A app ZekerFlex funciona também em português. Gratuita.",
    kruimel: "Trabalhar nos Países Baixos",
    eyebrow: "Trabalhar nos Países Baixos",
    kop: "Trabalhar nos Países Baixos, com uma app em português",
    intro:
      "A ZekerFlex é uma app neerlandesa para trabalho flexível: turnos na hotelaria, limpeza, logística, retalho e eventos. Os turnos que faz são escolha sua. A app funciona também em português (traduzido automaticamente), além de inglês, polaco, romeno, ucraniano e neerlandês.",
    knopStart: "Criar conta",
    knopApp: "Descarregar a app",
    fotoAlt: "Um trabalhador empurra um carrinho de transporte com caixas por um armazém",
    kenmerken: [
      { kop: "0 €", tekst: "Gratuito para trabalhadores. A empresa paga a taxa da plataforma." },
      { kop: "20 idiomas", tekst: "Inglês, polaco, romeno, ucraniano e neerlandês são traduzidos à mão, e há ainda 15 idiomas traduzidos automaticamente, incluindo português, alemão, francês e espanhol. Na app, o português é traduzido automaticamente. Pode mudar de idioma quando quiser." },
      { kop: "1 app", tekst: "Turnos, chat, horas e pagamentos num só lugar." },
    ],
    stappenKop: "Como funciona",
    stappen: [
      { titel: "Crie a sua conta", tekst: "Registe-se com o seu e-mail e escolha o idioma. A app funciona também em Android e iPhone." },
      { titel: "Verifique a sua identidade", tekst: "Digitalize o passaporte ou o documento de identificação na app. Assim, a empresa sabe quem vai." },
      {
        titel: "Escolha o tipo de trabalho",
        tekst:
          "Turnos freelance, se tiver uma empresa própria (um número KVK neerlandês ou um número de IVA da UE). Turnos de agência, se trabalhar com contrato numa agência de trabalho temporário; nesse caso não precisa de empresa própria.",
      },
      { titel: "Candidate-se e receba", tekst: "Candidate-se a um turno perto de si. Depois do turno, registe as suas horas na app. O dinheiro vai para a sua própria conta bancária." },
    ],
    nodigKop: "O que precisa",
    nodig: [
      "Tem 18 anos ou mais.",
      "Pode trabalhar nos Países Baixos: tem a nacionalidade de um país da UE/EEE ou da Suíça, ou uma autorização de residência que permite trabalhar.",
      "Um passaporte ou documento de identificação para a verificação de identidade.",
      "Uma conta bancária com IBAN para os seus pagamentos.",
      "Para turnos freelance: uma empresa própria com número KVK neerlandês ou número de IVA da UE.",
      "Para turnos de agência: um BSN (número de serviço ao cidadão neerlandês). A agência precisa dele para o seu salário. Não vive nos Países Baixos? Recebe um BSN ao inscrever-se como não residente (RNI) num dos municípios RNI.",
    ],
    plaatsMetBelgie: "Os turnos são nos Países Baixos e, em algumas empresas, na Bélgica.",
    plaatsMetBuitenland: "Os turnos são nos Países Baixos e, em algumas empresas, noutro país.",
    werkgeverBelgie: "Num turno na Bélgica, a própria empresa é o seu empregador, como estudante ou flexi-jobber.",
    eerlijkKop: "Bom saber antes de vir",
    eerlijk: [
      "Todos os turnos são nos Países Baixos.",
      "A ZekerFlex não trata de alojamento nem de transporte. Precisa de um lugar próprio onde ficar.",
      "A ZekerFlex não é uma agência de trabalho temporário. Num turno de agência, a agência é o seu empregador; num turno freelance, trabalha por conta própria.",
      "Surgem novos turnos quando as empresas os publicam. A app avisa quando houver um turno para si.",
    ],
    faqKop: "Perguntas frequentes",
    faq: [
      {
        q: "Tenho de falar neerlandês?",
        a: "Não para usar a app: funciona também em português (traduzido automaticamente), além de inglês, polaco, romeno e ucraniano. Alguns turnos pedem neerlandês ou inglês; leia a descrição do turno antes de se candidatar.",
      },
      { q: "Tenho de pagar alguma coisa?", a: "Não. A ZekerFlex é gratuita para trabalhadores. A empresa paga a taxa da plataforma." },
      {
        q: "Posso registar-me a partir de outro país?",
        a: "Sim. Ao registar-se, escolhe o país e indica a localidade onde vive; não tem de ser nos Países Baixos. Cada turno indica onde é o trabalho.",
      },
      {
        q: "Quem é o meu empregador?",
        a: "Num turno de agência, a agência de trabalho temporário: assina o contrato com ela e é ela que paga o salário, com recibo de vencimento. Num turno freelance trabalha por conta própria e a ZekerFlex emite a sua fatura.",
      },
      {
        q: "Quando recebo o dinheiro?",
        a: "Num turno freelance: quando a empresa paga, no prazo de 30 dias. Num turno de agência, a agência paga o salário em datas fixas.",
      },
      { q: "A partir de que idade posso trabalhar?", a: "A partir dos 18 anos." },
    ],
    slotKop: "Pronto para começar?",
    slotTekst: "Crie a sua conta em poucos minutos. Escolha o idioma, verifique a identidade e veja que turnos há.",
    andereTalen: "Esta página noutro idioma",
  },
  it: {
    taalNaam: "Italiano",
    title: "Lavoro in Olanda: turni e lavoretti",
    description:
      "Trova turni freelance e tramite agenzia in Olanda: ristorazione, pulizie e logistica. L'app ZekerFlex funziona anche in italiano. Gratis per chi lavora.",
    kruimel: "Lavoro in Olanda",
    eyebrow: "Lavoro in Olanda",
    kop: "Lavoro in Olanda, in un'app nella tua lingua",
    intro:
      "ZekerFlex è un'app olandese per il lavoro flessibile: turni nella ristorazione, nelle pulizie, nella logistica, nel commercio e negli eventi. Scegli tu quali turni fare. L'app funziona anche in italiano (tradotto automaticamente), oltre che in inglese, polacco, rumeno, ucraino e olandese.",
    knopStart: "Crea un account",
    knopApp: "Scarica l'app",
    fotoAlt: "Un lavoratore spinge un carrello con degli scatoloni in un magazzino",
    kenmerken: [
      { kop: "€ 0", tekst: "Gratis per chi lavora. L'azienda paga la commissione della piattaforma." },
      { kop: "20 lingue", tekst: "Inglese, polacco, rumeno, ucraino e olandese, più 15 lingue tradotte automaticamente, tra cui l'italiano, il tedesco, il francese, lo spagnolo e il turco. Cambi lingua quando vuoi nell'app." },
      { kop: "1 app", tekst: "Turni, chat, ore e pagamenti in un unico posto." },
    ],
    stappenKop: "Come funziona",
    stappen: [
      { titel: "Crea il tuo account", tekst: "Registrati con il tuo indirizzo e-mail e scegli la lingua. L'app funziona anche su Android e iPhone." },
      { titel: "Verifica il tuo documento", tekst: "Scansiona il passaporto o la carta d'identità nell'app. Così l'azienda sa chi arriva." },
      {
        titel: "Scegli il tipo di lavoro",
        tekst:
          "Turni freelance se hai un'attività tua (un numero KVK olandese o una partita IVA UE). Turni tramite agenzia se lavori con un contratto di un'agenzia interinale; in quel caso non ti serve un'attività tua.",
      },
      { titel: "Candidati e ricevi il pagamento", tekst: "Candidati a un turno vicino a te. Dopo il turno inserisci le tue ore nell'app. Il denaro arriva sul tuo conto bancario." },
    ],
    nodigKop: "Cosa ti serve",
    nodig: [
      "Hai 18 anni o più.",
      "Puoi lavorare in Olanda: sei cittadino di un Paese UE/SEE o della Svizzera, oppure hai un permesso di soggiorno che consente di lavorare.",
      "Un passaporto o una carta d'identità per la verifica del documento.",
      "Un conto bancario con IBAN per i tuoi pagamenti.",
      "Per i turni freelance: un'attività tua con un numero KVK olandese o una partita IVA UE.",
      "Per i turni tramite agenzia: un BSN (il numero di servizio del cittadino olandese). L'agenzia ne ha bisogno per il tuo stipendio. Non vivi in Olanda? Ottieni un BSN iscrivendoti come non residente (RNI) in uno dei comuni RNI.",
    ],
    plaatsMetBelgie: "I turni sono in Olanda e, presso alcune aziende, in Belgio.",
    plaatsMetBuitenland: "I turni sono in Olanda e, presso alcune aziende, in un altro Paese.",
    werkgeverBelgie: "Per un turno in Belgio il datore di lavoro è l'azienda stessa, come studente o flexi-jobber.",
    eerlijkKop: "Da sapere prima di venire",
    eerlijk: [
      "Tutti i turni sono in Olanda.",
      "ZekerFlex non si occupa di alloggio né di viaggio. Devi avere un posto dove stare.",
      "ZekerFlex non è un'agenzia interinale. Per un turno tramite agenzia il datore di lavoro è l'agenzia; per un turno freelance lavori per conto tuo.",
      "I nuovi turni compaiono quando le aziende li pubblicano. L'app ti avvisa quando c'è un turno per te.",
    ],
    faqKop: "Domande frequenti",
    faq: [
      {
        q: "Devo parlare olandese?",
        a: "Non per usare l'app: funziona anche in italiano (tradotto automaticamente), oltre che in inglese, polacco, rumeno e ucraino. Alcuni turni richiedono l'olandese o l'inglese; leggi la descrizione del turno prima di candidarti.",
      },
      { q: "Mi costa qualcosa?", a: "No. ZekerFlex è gratis per chi lavora. L'azienda paga la commissione della piattaforma." },
      {
        q: "Posso registrarmi da un altro Paese?",
        a: "Sì. Quando ti registri scegli il tuo Paese e inserisci la tua città di residenza; non deve essere in Olanda. Ogni turno mostra dove si svolge il lavoro.",
      },
      {
        q: "Chi è il mio datore di lavoro?",
        a: "Per un turno tramite agenzia, l'agenzia interinale: con lei firmi il contratto e lei ti paga lo stipendio, con una busta paga. Per un turno freelance lavori per conto tuo e ZekerFlex prepara la tua fattura.",
      },
      {
        q: "Quando ricevo il pagamento?",
        a: "Per un turno freelance: quando l'azienda paga, entro 30 giorni. Per un turno tramite agenzia l'agenzia paga lo stipendio in date fisse.",
      },
      { q: "Da che età posso lavorare?", a: "Dai 18 anni." },
    ],
    slotKop: "Pronto a iniziare?",
    slotTekst: "Crea il tuo account in pochi minuti. Scegli la lingua, verifica il documento e guarda quali turni ci sono.",
    andereTalen: "Questa pagina in un'altra lingua",
  },
  bg: {
    taalNaam: "Български",
    title: "Работа в Холандия: смени и странична работа",
    description:
      "Намери смени като фрийлансър или през агенция в Холандия: заведения, почистване и логистика. Приложението ZekerFlex е и на български. Безплатно за работещите.",
    kruimel: "Работа в Холандия",
    eyebrow: "Работа в Холандия",
    kop: "Работа в Холандия, в приложение на твоя език",
    intro:
      "ZekerFlex е холандско приложение за гъвкава работа: смени в заведенията, почистването, логистиката, търговията на дребно и събитията. Ти избираш кои смени да поемеш. Приложението работи и на български (с автоматичен превод), както и на английски, полски, румънски, украински и холандски.",
    knopStart: "Създай акаунт",
    knopApp: "Изтегли приложението",
    fotoAlt: "Работник бута количка с кашони през склад",
    kenmerken: [
      { kop: "€ 0", tekst: "Безплатно за работещите. Таксата за платформата се плаща от фирмата." },
      { kop: "20 езика", tekst: "Английски, полски, румънски, украински и холандски, плюс 15 езика с автоматичен превод, сред които български, немски, френски, испански и турски. Сменяш езика когато поискаш в приложението." },
      { kop: "1 приложение", tekst: "Смени, чат, часове и плащания на едно място." },
    ],
    stappenKop: "Как работи",
    stappen: [
      { titel: "Създай акаунт", tekst: "Регистрирай се с имейл адреса си и избери езика си. Приложението работи и на Android, и на iPhone." },
      { titel: "Провери документа си", tekst: "Сканирай паспорта или личната си карта в приложението. Така фирмата знае кой идва." },
      {
        titel: "Избери вида работа",
        tekst:
          "Фрийланс смени, ако имаш собствен бизнес (холандски номер KVK или ЕС номер по ДДС). Смени през агенция, ако работиш по договор с агенция за временна работа; тогава не ти трябва собствен бизнес.",
      },
      { titel: "Кандидатствай и получи плащане", tekst: "Кандидатствай за смяна близо до теб. След смяната въвеждаш часовете си в приложението. Парите отиват по твоята собствена банкова сметка." },
    ],
    nodigKop: "Какво ти трябва",
    nodig: [
      "Навършил/а си 18 години.",
      "Имаш право да работиш в Холандия: гражданин си на държава от ЕС/ЕИП или на Швейцария, или имаш разрешение за пребиваване, което позволява работа.",
      "Паспорт или лична карта за проверката на документа.",
      "Банкова сметка с IBAN за плащанията ти.",
      "За фрийланс смени: собствен бизнес с холандски номер KVK или ЕС номер по ДДС.",
      "За смени през агенция: BSN (холандският личен номер на гражданина). Агенцията има нужда от него за заплатата ти. Не живееш в Холандия? Получаваш BSN, когато се регистрираш като нерезидент (RNI) в една от общините за RNI.",
    ],
    plaatsMetBelgie: "Смените са в Холандия, а при някои фирми и в Белгия.",
    plaatsMetBuitenland: "Смените са в Холандия, а при някои фирми и в друга държава.",
    werkgeverBelgie: "При смяна в Белгия работодател е самата фирма, като студент или флекси-джобър.",
    eerlijkKop: "Добре е да знаеш, преди да дойдеш",
    eerlijk: [
      "Всички смени са в Холандия.",
      "ZekerFlex не урежда жилище и пътуване. Трябва да си осигуриш къде да живееш.",
      "ZekerFlex не е агенция за временна работа. При смяна през агенция работодател е агенцията; при фрийланс смяна работиш за себе си.",
      "Новите смени се появяват, когато фирмите ги публикуват. Приложението ти съобщава, когато има смяна за теб.",
    ],
    faqKop: "Често задавани въпроси",
    faq: [
      {
        q: "Трябва ли да говоря холандски?",
        a: "Не, за да ползваш приложението: то работи и на български (с автоматичен превод), както и на английски, полски, румънски и украински. Някои смени изискват холандски или английски; прочети описанието на смяната, преди да кандидатстваш.",
      },
      { q: "Струва ли ми нещо?", a: "Не. ZekerFlex е безплатен за работещите. Таксата за платформата се плаща от фирмата." },
      {
        q: "Мога ли да се регистрирам от друга държава?",
        a: "Да. При регистрацията избираш държавата си и въвеждаш населеното си място; не е нужно да е в Холандия. Всяка смяна показва къде е работата.",
      },
      {
        q: "Кой е моят работодател?",
        a: "При смяна през агенция това е агенцията за временна работа: с нея подписваш договора и тя ти плаща заплатата, с фиш за заплата. При фрийланс смяна работиш за себе си, а ZekerFlex изготвя фактурата ти.",
      },
      {
        q: "Кога получавам плащането си?",
        a: "При фрийланс смяна: когато фирмата плати, в рамките на 30 дни. При смяна през агенция агенцията плаща заплатата в определени дни.",
      },
      { q: "От каква възраст мога да работя?", a: "От 18 години." },
    ],
    slotKop: "Готов/а ли си да започнеш?",
    slotTekst: "Създай акаунта си за няколко минути. Избери езика си, провери документа си и виж какви смени има.",
    andereTalen: "Тази страница на друг език",
  },
  hu: {
    taalNaam: "Magyar",
    title: "Munka Hollandiában: műszakok és mellékállás",
    description:
      "Találj szabadúszó és ügynökségi műszakokat Hollandiában: vendéglátás, takarítás, logisztika. A ZekerFlex app magyarul is működik. Ingyenes a dolgozóknak.",
    kruimel: "Munka Hollandiában",
    eyebrow: "Munka Hollandiában",
    kop: "Munka Hollandiában, a saját nyelveden elérhető appban",
    intro:
      "A ZekerFlex egy holland app rugalmas munkához: műszakok a vendéglátásban, takarításban, logisztikában, kiskereskedelemben és rendezvényeken. Te döntöd el, melyik műszakot vállalod. Az app magyarul is működik (automatikus fordítással), az angol, lengyel, román, ukrán és holland mellett.",
    knopStart: "Fiók létrehozása",
    knopApp: "Az app letöltése",
    fotoAlt: "Egy dolgozó dobozokkal megrakott kézikocsit tol egy raktárban",
    kenmerken: [
      { kop: "€ 0", tekst: "Ingyenes a dolgozóknak. A platformdíjat a cég fizeti." },
      { kop: "20 nyelv", tekst: "Angol, lengyel, román, ukrán és holland, valamint 15 automatikusan fordított nyelv, köztük a magyar, a német, a francia, a spanyol és a török. Az appban bármikor válthatsz nyelvet." },
      { kop: "1 app", tekst: "Műszakok, chat, munkaórák és kifizetések egy helyen." },
    ],
    stappenKop: "Így működik",
    stappen: [
      { titel: "Hozd létre a fiókodat", tekst: "Regisztrálj az e-mail-címeddel, és válaszd ki a nyelvedet. Az app Androidon és iPhone-on is működik." },
      { titel: "Ellenőrizd az iratodat", tekst: "Szkenneld be az útleveledet vagy személyi igazolványodat az appban. Így a cég tudja, ki érkezik." },
      {
        titel: "Válaszd ki a munka fajtáját",
        tekst:
          "Szabadúszó műszakok, ha saját vállalkozásod van (holland KVK-szám vagy uniós adószám). Ügynökségi műszakok, ha munkaerő-kölcsönző ügynökséggel kötött szerződéssel dolgozol; ekkor nincs szükséged saját vállalkozásra.",
      },
      { titel: "Jelentkezz, és kapd meg a pénzed", tekst: "Jelentkezz egy hozzád közeli műszakra. A műszak után beírod az óráidat az appba. A pénz a saját bankszámládra érkezik." },
    ],
    nodigKop: "Mire van szükséged",
    nodig: [
      "Elmúltál 18 éves.",
      "Dolgozhatsz Hollandiában: uniós/EGT-ország vagy Svájc állampolgára vagy, vagy olyan tartózkodási engedélyed van, amely munkavégzésre jogosít.",
      "Útlevél vagy személyi igazolvány az irat ellenőrzéséhez.",
      "IBAN-nal rendelkező bankszámla a kifizetésekhez.",
      "Szabadúszó műszakokhoz: saját vállalkozás holland KVK-számmal vagy uniós adószámmal.",
      "Ügynökségi műszakokhoz: BSN (holland állampolgári szolgáltatási szám). Az ügynökségnek szüksége van rá a béredhez. Nem Hollandiában élsz? BSN-t akkor kapsz, ha nem hollandiai lakosként (RNI) regisztrálsz az egyik RNI-önkormányzatnál.",
    ],
    plaatsMetBelgie: "A műszakok Hollandiában vannak, egyes cégeknél pedig Belgiumban is.",
    plaatsMetBuitenland: "A műszakok Hollandiában vannak, egyes cégeknél pedig egy másik országban is.",
    werkgeverBelgie: "Belgiumban végzett műszaknál maga a cég a munkáltatód, diákként vagy flexi-jobberként.",
    eerlijkKop: "Jó tudni, mielőtt jössz",
    eerlijk: [
      "Minden műszak Hollandiában van.",
      "A ZekerFlex nem intézi a lakhatást és az utazást. Neked kell gondoskodnod arról, hol laksz.",
      "A ZekerFlex nem munkaerő-kölcsönző ügynökség. Ügynökségi műszaknál az ügynökség a munkáltatód; szabadúszó műszaknál magadnak dolgozol.",
      "Új műszakok akkor jelennek meg, amikor a cégek közzéteszik őket. Az app szól, ha van számodra műszak.",
    ],
    faqKop: "Gyakori kérdések",
    faq: [
      {
        q: "Tudnom kell hollandul?",
        a: "Az app használatához nem: az magyarul is működik (automatikus fordítással), az angol, lengyel, román és ukrán mellett. Néhány műszakhoz hollandul vagy angolul kell tudni; jelentkezés előtt olvasd el a műszak leírását.",
      },
      { q: "Kerül nekem valamibe?", a: "Nem. A ZekerFlex ingyenes a dolgozóknak. A platformdíjat a cég fizeti." },
      {
        q: "Regisztrálhatok másik országból?",
        a: "Igen. Regisztrációkor kiválasztod az országodat, és megadod a lakóhelyedet; ennek nem kell Hollandiában lennie. Minden műszaknál látszik, hol van a munka.",
      },
      {
        q: "Ki a munkáltatóm?",
        a: "Ügynökségi műszaknál a munkaerő-kölcsönző ügynökség: vele írod alá a szerződést, és ő fizeti a béredet, bérjegyzékkel. Szabadúszó műszaknál magadnak dolgozol, és a ZekerFlex elkészíti a számládat.",
      },
      {
        q: "Mikor kapom meg a pénzem?",
        a: "Szabadúszó műszaknál: amikor a cég fizet, 30 napon belül. Ügynökségi műszaknál az ügynökség rögzített napokon fizeti a béredet.",
      },
      { q: "Hány éves kortól dolgozhatok?", a: "18 éves kortól." },
    ],
    slotKop: "Készen állsz a kezdésre?",
    slotTekst: "Hozd létre a fiókodat néhány perc alatt. Válaszd ki a nyelvedet, ellenőrizd az iratodat, és nézd meg, milyen műszakok vannak.",
    andereTalen: "Ez az oldal más nyelven",
  },
  lt: {
    taalNaam: "Lietuvių",
    title: "Darbas Olandijoje: pamainos ir šalutinis darbas",
    description:
      "Rask freelance ir per agentūrą siūlomas pamainas Olandijoje: maitinimas, valymas, logistika. ZekerFlex veikia ir lietuvių kalba. Dirbantiems nemokama.",
    kruimel: "Darbas Olandijoje",
    eyebrow: "Darbas Olandijoje",
    kop: "Darbas Olandijoje, programėlėje tavo kalba",
    intro:
      "ZekerFlex yra olandiška programėlė lanksčiam darbui: pamainos maitinimo įstaigose, valyme, logistikoje, mažmeninėje prekyboje ir renginiuose. Tu renkiesi, kurias pamainas imi. Programėlė veikia ir lietuvių kalba (išversta automatiškai), šalia anglų, lenkų, rumunų, ukrainiečių ir olandų kalbų.",
    knopStart: "Susikurk paskyrą",
    knopApp: "Atsisiųsk programėlę",
    fotoAlt: "Darbuotojas stumia vežimėlį su dėžėmis per sandėlį",
    kenmerken: [
      { kop: "€ 0", tekst: "Dirbantiems nemokama. Platformos mokestį sumoka įmonė." },
      { kop: "20 kalbų", tekst: "Anglų, lenkų, rumunų, ukrainiečių ir olandų, taip pat 15 automatiškai išverstų kalbų, tarp jų lietuvių, vokiečių, prancūzų, ispanų ir turkų. Kalbą programėlėje gali pakeisti bet kada." },
      { kop: "1 programėlė", tekst: "Pamainos, pokalbiai, valandos ir išmokėjimai vienoje vietoje." },
    ],
    stappenKop: "Kaip tai veikia",
    stappen: [
      { titel: "Susikurk paskyrą", tekst: "Užsiregistruok savo el. pašto adresu ir pasirink kalbą. Programėlė veikia ir su Android, ir su iPhone." },
      { titel: "Patikrink dokumentą", tekst: "Programėlėje nuskaityk pasą arba asmens tapatybės kortelę. Taip įmonė žino, kas ateis." },
      {
        titel: "Pasirink darbo rūšį",
        tekst:
          "Freelance pamainos, jei turi savo verslą (Nyderlandų KVK numerį arba ES PVM mokėtojo kodą). Pamainos per agentūrą, jei dirbi pagal sutartį su laikinojo įdarbinimo agentūra; tada nuosavo verslo nereikia.",
      },
      { titel: "Atsiliepk ir gauk užmokestį", tekst: "Atsiliepk į pamainą šalia tavęs. Po pamainos programėlėje įrašai savo valandas. Pinigai ateina į tavo paties banko sąskaitą." },
    ],
    nodigKop: "Ko tau reikia",
    nodig: [
      "Tau yra bent 18 metų.",
      "Gali dirbti Olandijoje: esi ES/EEE šalies arba Šveicarijos pilietis, arba turi leidimą gyventi, kuris leidžia dirbti.",
      "Pasas arba asmens tapatybės kortelė dokumento patikrai.",
      "Banko sąskaita su IBAN tavo išmokėjimams.",
      "Freelance pamainoms: savo verslas su Nyderlandų KVK numeriu arba ES PVM mokėtojo kodu.",
      "Pamainoms per agentūrą: BSN (Nyderlandų piliečio paslaugų numeris). Agentūrai jo reikia tavo atlyginimui. Negyveni Olandijoje? BSN gauni, kai užsiregistruoji kaip negyventojas (RNI) vienoje iš RNI savivaldybių.",
    ],
    plaatsMetBelgie: "Pamainos yra Olandijoje, o kai kuriose įmonėse ir Belgijoje.",
    plaatsMetBuitenland: "Pamainos yra Olandijoje, o kai kuriose įmonėse ir kitoje šalyje.",
    werkgeverBelgie: "Pamainoje Belgijoje darbdavys yra pati įmonė, o tu dirbi kaip studentas arba pagal flexi-job sistemą.",
    eerlijkKop: "Verta žinoti prieš atvykstant",
    eerlijk: [
      "Visos pamainos yra Olandijoje.",
      "ZekerFlex nesuranda būsto ir neorganizuoja kelionės. Gyvenamąją vietą turi susirasti savarankiškai.",
      "ZekerFlex nėra įdarbinimo agentūra. Pamainoje per agentūrą darbdavys yra agentūra; freelance pamainoje dirbi sau.",
      "Naujos pamainos atsiranda, kai įmonės jas paskelbia. Programėlė praneša, kai atsiranda pamaina tau.",
    ],
    faqKop: "Dažniausiai užduodami klausimai",
    faq: [
      {
        q: "Ar turiu kalbėti olandiškai?",
        a: "Programėlei naudoti nereikia: ji veikia ir lietuvių kalba (išversta automatiškai), šalia anglų, lenkų, rumunų ir ukrainiečių kalbų. Kai kurioms pamainoms reikia olandų arba anglų kalbos; prieš atsiliepiant perskaityk pamainos aprašymą.",
      },
      { q: "Ar tai man kainuoja?", a: "Ne. ZekerFlex dirbantiems nemokamas. Platformos mokestį sumoka įmonė." },
      {
        q: "Ar galiu registruotis iš kitos šalies?",
        a: "Taip. Registruojantis pasirenki savo šalį ir įrašai gyvenamąją vietą; ji neprivalo būti Olandijoje. Prie kiekvienos pamainos matyti, kur yra darbas.",
      },
      {
        q: "Kas yra mano darbdavys?",
        a: "Pamainoje per agentūrą tai laikinojo įdarbinimo agentūra: su ja pasirašai sutartį, ji išmoka atlyginimą ir duoda atlyginimo lapelį. Freelance pamainoje dirbi sau, o ZekerFlex paruošia tavo sąskaitą faktūrą.",
      },
      {
        q: "Kada gausiu pinigus?",
        a: "Freelance pamainoje: kai įmonė sumoka, per 30 dienų. Pamainoje per agentūrą agentūra atlyginimą išmoka nustatytomis dienomis.",
      },
      { q: "Nuo kokio amžiaus galiu dirbti?", a: "Nuo 18 metų." },
    ],
    slotKop: "Pradedame?",
    slotTekst: "Susikurk paskyrą per kelias minutes. Pasirink kalbą, patikrink dokumentą ir pažiūrėk, kokių yra pamainų.",
    andereTalen: "Šis puslapis kita kalba",
  },
  lv: {
    taalNaam: "Latviešu",
    title: "Darbs Nīderlandē: maiņas un papildu darbs",
    description:
      "Atrodi frīlansa maiņas un maiņas caur aģentūru Nīderlandē: ēdināšana, uzkopšana, loģistika. ZekerFlex darbojas arī latviešu valodā. Strādājošajiem bez maksas.",
    kruimel: "Darbs Nīderlandē",
    eyebrow: "Darbs Nīderlandē",
    kop: "Darbs Nīderlandē, lietotnē tavā valodā",
    intro:
      "ZekerFlex ir nīderlandiešu lietotne elastīgam darbam: maiņas ēdināšanā, uzkopšanā, loģistikā, mazumtirdzniecībā un pasākumos. Tu izvēlies, kuras maiņas ņemt. Lietotne darbojas arī latviešu valodā (tulkota automātiski), papildus angļu, poļu, rumāņu, ukraiņu un nīderlandiešu valodai.",
    knopStart: "Izveido kontu",
    knopApp: "Lejupielādē lietotni",
    fotoAlt: "Darbinieks stumj ratiņus ar kastēm cauri noliktavai",
    kenmerken: [
      { kop: "€ 0", tekst: "Strādājošajiem bez maksas. Platformas maksu samaksā uzņēmums." },
      { kop: "20 valodu", tekst: "Angļu, poļu, rumāņu, ukraiņu un nīderlandiešu, kā arī 15 automātiski tulkotas valodas, tostarp latviešu, vācu, franču, spāņu un turku. Valodu lietotnē vari nomainīt jebkurā laikā." },
      { kop: "1 lietotne", tekst: "Maiņas, tērzēšana, stundas un izmaksas vienuviet." },
    ],
    stappenKop: "Kā tas darbojas",
    stappen: [
      { titel: "Izveido kontu", tekst: "Reģistrējies ar savu e-pasta adresi un izvēlies valodu. Lietotne darbojas gan Android, gan iPhone ierīcēs." },
      { titel: "Pārbaudi dokumentu", tekst: "Lietotnē noskenē pasi vai personas apliecību. Tā uzņēmums zina, kas ieradīsies." },
      {
        titel: "Izvēlies darba veidu",
        tekst:
          "Frīlansa maiņas, ja tev ir savs uzņēmums (Nīderlandes KVK numurs vai ES PVN numurs). Maiņas caur aģentūru, ja strādā pēc līguma ar pagaidu darba aģentūru; tad savs uzņēmums nav vajadzīgs.",
      },
      { titel: "Piesakies un saņem samaksu", tekst: "Piesakies maiņai tuvu sev. Pēc maiņas lietotnē ieraksti savas stundas. Nauda nonāk uz tavu paša bankas kontu." },
    ],
    nodigKop: "Kas tev nepieciešams",
    nodig: [
      "Tev ir 18 gadi vai vairāk.",
      "Tu drīksti strādāt Nīderlandē: esi ES/EEZ valsts vai Šveices pilsonis, vai tev ir uzturēšanās atļauja, kas ļauj strādāt.",
      "Pase vai personas apliecība dokumenta pārbaudei.",
      "Bankas konts ar IBAN tavām izmaksām.",
      "Frīlansa maiņām: savs uzņēmums ar Nīderlandes KVK numuru vai ES PVN numuru.",
      "Maiņām caur aģentūru: BSN (Nīderlandes pilsoņa servisa numurs). Aģentūrai tas ir vajadzīgs tavai algai. Nedzīvo Nīderlandē? BSN saņem, reģistrējoties kā nerezidents (RNI) vienā no RNI pašvaldībām.",
    ],
    plaatsMetBelgie: "Maiņas ir Nīderlandē, bet dažos uzņēmumos arī Beļģijā.",
    plaatsMetBuitenland: "Maiņas ir Nīderlandē, bet dažos uzņēmumos arī citā valstī.",
    werkgeverBelgie: "Maiņā Beļģijā darba devējs ir pats uzņēmums, kā studentam vai flexi-jobber.",
    eerlijkKop: "Labi zināt, pirms ierodies",
    eerlijk: [
      "Visas maiņas ir Nīderlandē.",
      "ZekerFlex neorganizē mājokli un ceļojumu. Dzīvesvieta tev jāsameklē paša spēkiem.",
      "ZekerFlex nav pagaidu darba aģentūra. Maiņā caur aģentūru darba devējs ir aģentūra; frīlansa maiņā tu strādā pats sev.",
      "Jaunas maiņas parādās, kad uzņēmumi tās ievieto. Lietotne paziņo, kad ir maiņa tieši tev.",
    ],
    faqKop: "Biežāk uzdotie jautājumi",
    faq: [
      {
        q: "Vai man jārunā nīderlandiski?",
        a: "Lai lietotu lietotni, nē: tā darbojas arī latviešu valodā (tulkota automātiski), papildus angļu, poļu, rumāņu un ukraiņu valodai. Dažām maiņām nepieciešama nīderlandiešu vai angļu valoda; pirms pieteikšanās izlasi maiņas aprakstu.",
      },
      { q: "Vai tas man kaut ko maksā?", a: "Nē. ZekerFlex strādājošajiem ir bez maksas. Platformas maksu samaksā uzņēmums." },
      {
        q: "Vai varu reģistrēties no citas valsts?",
        a: "Jā. Reģistrējoties izvēlies savu valsti un ievadi dzīvesvietu; tai nav jābūt Nīderlandē. Pie katras maiņas redzams, kur ir darbs.",
      },
      {
        q: "Kas ir mans darba devējs?",
        a: "Maiņā caur aģentūru tā ir pagaidu darba aģentūra: ar to tu paraksti līgumu, un tā izmaksā tavu algu ar algas lapu. Frīlansa maiņā tu strādā pats sev, un ZekerFlex sagatavo tavu rēķinu.",
      },
      {
        q: "Kad es saņemu naudu?",
        a: "Frīlansa maiņā: kad uzņēmums samaksā, 30 dienu laikā. Maiņā caur aģentūru aģentūra algu izmaksā noteiktās dienās.",
      },
      { q: "No kāda vecuma drīkstu strādāt?", a: "No 18 gadiem." },
    ],
    slotKop: "Sāksim?",
    slotTekst: "Izveido kontu dažās minūtēs. Izvēlies valodu, pārbaudi dokumentu un paskaties, kādas maiņas ir.",
    andereTalen: "Šī lapa citā valodā",
  },
  sk: {
    taalNaam: "Slovenčina",
    title: "Práca v Holandsku: smeny a brigády",
    description:
      "Nájdi si freelance a agentúrne smeny v Holandsku v gastronómii, upratovaní a logistike. Aplikácia ZekerFlex je aj po slovensky. Pre pracovníkov zdarma.",
    kruimel: "Práca v Holandsku",
    eyebrow: "Práca v Holandsku",
    kop: "Práca v Holandsku v aplikácii v tvojom jazyku",
    intro:
      "ZekerFlex je holandská aplikácia na flexibilnú prácu: smeny v gastronómii, upratovaní, logistike, maloobchode a na podujatiach. Sám si vyberáš, ktoré smeny vezmeš. Aplikácia funguje po anglicky, poľsky, rumunsky, ukrajinsky a holandsky, a aj po slovensky (automaticky preložené).",
    knopStart: "Vytvoriť účet",
    knopApp: "Stiahnuť aplikáciu",
    fotoAlt: "Pracovník tlačí ručný vozík s krabicami cez sklad",
    kenmerken: [
      { kop: "0 €", tekst: "Pre pracovníkov zdarma. Poplatok za platformu platí firma." },
      { kop: "20 jazykov", tekst: "Angličtina, poľština, rumunčina, ukrajinčina a holandčina plus 15 automaticky prekladaných jazykov, medzi nimi slovenčina, nemčina, francúzština, španielčina a turečtina. Jazyk zmeníš kedykoľvek v aplikácii." },
      { kop: "1 aplikácia", tekst: "Smeny, chat, hodiny a platby na jednom mieste." },
    ],
    stappenKop: "Ako to funguje",
    stappen: [
      { titel: "Vytvor si účet", tekst: "Zaregistruj sa e-mailovou adresou a vyber si jazyk. Aplikácia funguje aj na Androide a iPhone." },
      { titel: "Over svoju totožnosť", tekst: "Naskenuj v aplikácii pas alebo občiansky preukaz. Firma tak vie, kto príde." },
      {
        titel: "Vyber si druh práce",
        tekst:
          "Freelance zákazky, ak máš vlastnú firmu (holandské číslo KVK alebo EÚ číslo DPH). Agentúrne smeny, ak pracuješ na zmluvu cez pracovnú agentúru; vtedy vlastnú firmu nepotrebuješ.",
      },
      { titel: "Prihlás sa a dostaň zaplatené", tekst: "Prihlás sa na smenu vo svojom okolí. Po smene zadáš hodiny v aplikácii. Peniaze idú na tvoj vlastný bankový účet." },
    ],
    nodigKop: "Čo potrebuješ",
    nodig: [
      "Máš 18 rokov alebo viac.",
      "Smieš pracovať v Holandsku: si občan krajiny EÚ/EHP alebo Švajčiarska, alebo máš povolenie na pobyt, ktoré umožňuje pracovať.",
      "Pas alebo občiansky preukaz na overenie totožnosti.",
      "Bankový účet s IBAN-om na tvoje výplaty.",
      "Na freelance zákazky: vlastná firma s holandským číslom KVK alebo EÚ číslom DPH.",
      "Na agentúrne smeny: BSN (holandské identifikačné číslo občana). Agentúra ho potrebuje na vyplatenie mzdy. Nežiješ v Holandsku? BSN dostaneš po registrácii ako nerezident (RNI) v jednej z obcí RNI.",
    ],
    plaatsMetBelgie: "Smeny sú v Holandsku a pri niektorých firmách aj v Belgicku.",
    plaatsMetBuitenland: "Smeny sú v Holandsku a pri niektorých firmách v inej krajine.",
    werkgeverBelgie: "Pri smene v Belgicku je tvojím zamestnávateľom samotná firma, ako študent alebo flexi-jobber.",
    eerlijkKop: "Dobré vedieť predtým, ako prídeš",
    eerlijk: [
      "Všetky smeny sú v Holandsku.",
      "ZekerFlex nezariaďuje ubytovanie ani dopravu. Miesto, kde budeš bývať, si musíš zabezpečiť sám.",
      "ZekerFlex nie je pracovná agentúra. Pri agentúrnej smene je tvojím zamestnávateľom agentúra; pri freelance smene pracuješ sám pre seba.",
      "Nové smeny pribúdajú, keď ich firmy zverejnia. Aplikácia ti dá vedieť, keď je tu smena pre teba.",
    ],
    faqKop: "Často kladené otázky",
    faq: [
      {
        q: "Musím vedieť po holandsky?",
        a: "Na používanie aplikácie nie: funguje aj po anglicky, poľsky, rumunsky, ukrajinsky a po slovensky (automaticky preložené). Niektoré smeny vyžadujú holandčinu alebo angličtinu; pred prihlásením si prečítaj popis smeny.",
      },
      { q: "Stojí ma to niečo?", a: "Nie. ZekerFlex je pre pracovníkov zdarma. Poplatok za platformu platí firma." },
      {
        q: "Môžem sa zaregistrovať z inej krajiny?",
        a: "Áno. Pri registrácii si vyberieš krajinu a zadáš svoje bydlisko; nemusí byť v Holandsku. Pri každej smene vidíš, kde je práca.",
      },
      {
        q: "Kto je môj zamestnávateľ?",
        a: "Pri agentúrnej smene pracovná agentúra: zmluvu podpisuješ s ňou a ona ti vypláca mzdu s výplatnou páskou. Pri freelance smene pracuješ sám pre seba a ZekerFlex ti vystaví faktúru.",
      },
      {
        q: "Kedy dostanem zaplatené?",
        a: "Pri freelance smene: keď firma zaplatí, do 30 dní. Pri agentúrnej smene agentúra vypláca mzdu v pevne stanovených termínoch.",
      },
      { q: "Od akého veku môžem pracovať?", a: "Od 18 rokov." },
    ],
    slotKop: "Chceš začať?",
    slotTekst: "Vytvor si účet za pár minút. Vyber si jazyk, over svoju totožnosť a pozri si, aké smeny sú k dispozícii.",
    andereTalen: "Táto stránka v inom jazyku",
  },
  cs: {
    taalNaam: "Čeština",
    title: "Práce v Nizozemsku: směny a brigády",
    description:
      "Najdi si freelance a agenturní směny v Nizozemsku v gastronomii, úklidu a logistice. Aplikace ZekerFlex funguje i česky. Pro pracovníky zdarma.",
    kruimel: "Práce v Nizozemsku",
    eyebrow: "Práce v Nizozemsku",
    kop: "Práce v Nizozemsku v aplikaci ve tvém jazyce",
    intro:
      "ZekerFlex je nizozemská aplikace pro flexibilní práci: směny v gastronomii, úklidu, logistice, maloobchodu a na akcích. Sám si vybíráš, které směny vezmeš. Aplikace funguje v angličtině, polštině, rumunštině, ukrajinštině a nizozemštině, a také česky (automaticky přeloženo).",
    knopStart: "Vytvořit účet",
    knopApp: "Stáhnout aplikaci",
    fotoAlt: "Pracovník veze ruční vozík s krabicemi skladem",
    kenmerken: [
      { kop: "0 €", tekst: "Pro pracovníky zdarma. Poplatek za platformu platí firma." },
      { kop: "20 jazyků", tekst: "Angličtina, polština, rumunština, ukrajinština a nizozemština plus 15 automaticky překládaných jazyků, mezi nimi čeština, němčina, francouzština, španělština a turečtina. Jazyk změníš kdykoli v aplikaci." },
      { kop: "1 aplikace", tekst: "Směny, chat, hodiny a platby na jednom místě." },
    ],
    stappenKop: "Jak to funguje",
    stappen: [
      { titel: "Vytvoř si účet", tekst: "Zaregistruj se e-mailovou adresou a vyber si jazyk. Aplikace funguje i na Androidu a iPhonu." },
      { titel: "Ověř svou totožnost", tekst: "Naskenuj v aplikaci pas nebo občanský průkaz. Firma tak ví, kdo přijde." },
      {
        titel: "Vyber si druh práce",
        tekst:
          "Freelance zakázky, pokud máš vlastní firmu (nizozemské číslo KVK nebo číslo DPH v EU). Agenturní směny, pokud pracuješ na smlouvu přes pracovní agenturu; pak vlastní firmu nepotřebuješ.",
      },
      { titel: "Přihlas se a dostaň zaplaceno", tekst: "Přihlas se na směnu ve svém okolí. Po směně zadáš hodiny v aplikaci. Peníze jdou na tvůj vlastní bankovní účet." },
    ],
    nodigKop: "Co potřebuješ",
    nodig: [
      "Je ti 18 let nebo více.",
      "Smíš pracovat v Nizozemsku: jsi občanem země EU/EHP nebo Švýcarska, nebo máš povolení k pobytu, které umožňuje práci.",
      "Pas nebo občanský průkaz pro ověření totožnosti.",
      "Bankovní účet s IBAN pro tvé platby.",
      "Pro freelance zakázky: vlastní firma s nizozemským číslem KVK nebo číslem DPH v EU.",
      "Pro agenturní směny: BSN (nizozemské identifikační číslo občana). Agentura ho potřebuje pro výplatu mzdy. Nebydlíš v Nizozemsku? BSN dostaneš po registraci jako nerezident (RNI) v jedné z obcí RNI.",
    ],
    plaatsMetBelgie: "Směny jsou v Nizozemsku a u některých firem také v Belgii.",
    plaatsMetBuitenland: "Směny jsou v Nizozemsku a u některých firem v jiné zemi.",
    werkgeverBelgie: "U směny v Belgii je tvým zaměstnavatelem samotná firma, jako student nebo flexi-jobber.",
    eerlijkKop: "Dobré vědět před příjezdem",
    eerlijk: [
      "Všechny směny jsou v Nizozemsku.",
      "ZekerFlex nezajišťuje ubytování ani dopravu. Místo, kde budeš bydlet, si musíš zajistit sám.",
      "ZekerFlex není pracovní agentura. U agenturní směny je tvým zaměstnavatelem agentura; u freelance směny pracuješ sám pro sebe.",
      "Nové směny přibývají, když je firmy zveřejní. Aplikace ti dá vědět, když je tu směna pro tebe.",
    ],
    faqKop: "Časté otázky",
    faq: [
      {
        q: "Musím mluvit nizozemsky?",
        a: "Na používání aplikace ne: funguje také v angličtině, polštině, rumunštině, ukrajinštině a česky (automaticky přeloženo). Některé směny vyžadují nizozemštinu nebo angličtinu; před přihlášením si přečti popis směny.",
      },
      { q: "Stojí mě to něco?", a: "Ne. ZekerFlex je pro pracovníky zdarma. Poplatek za platformu platí firma." },
      {
        q: "Mohu se zaregistrovat z jiné země?",
        a: "Ano. Při registraci vybereš svou zemi a zadáš místo bydliště; nemusí být v Nizozemsku. U každé směny vidíš, kde se pracuje.",
      },
      {
        q: "Kdo je můj zaměstnavatel?",
        a: "U agenturní směny pracovní agentura: s ní podepisuješ smlouvu a ona ti vyplácí mzdu s výplatní páskou. U freelance směny pracuješ sám pro sebe a ZekerFlex ti vystaví fakturu.",
      },
      {
        q: "Kdy dostanu zaplaceno?",
        a: "U freelance směny: když firma zaplatí, do 30 dnů. U agenturní směny agentura vyplácí mzdu v pevných termínech.",
      },
      { q: "Od kolika let můžu pracovat?", a: "Od 18 let." },
    ],
    slotKop: "Chceš začít?",
    slotTekst: "Vytvoř si účet za pár minut. Vyber si jazyk, ověř svou totožnost a podívej se, jaké směny jsou k dispozici.",
    andereTalen: "Tato stránka v jiném jazyce",
  },
  el: {
    taalNaam: "Ελληνικά",
    title: "Δουλειά στην Ολλανδία: βάρδιες και μικροδουλειές",
    description:
      "Βρες βάρδιες freelance και μέσω γραφείου στην Ολλανδία σε εστίαση, καθαριότητα και logistics. Η εφαρμογή ZekerFlex λειτουργεί και στα ελληνικά. Δωρεάν.",
    kruimel: "Δουλειά στην Ολλανδία",
    eyebrow: "Δουλειά στην Ολλανδία",
    kop: "Δουλειά στην Ολλανδία, με μια εφαρμογή στη γλώσσα σου",
    intro:
      "Το ZekerFlex είναι μια ολλανδική εφαρμογή για ευέλικτη εργασία: βάρδιες στην εστίαση, την καθαριότητα, τα logistics, το λιανικό εμπόριο και σε εκδηλώσεις. Εσύ διαλέγεις ποιες βάρδιες θα αναλάβεις. Η εφαρμογή λειτουργεί στα αγγλικά, πολωνικά, ρουμανικά, ουκρανικά και ολλανδικά, και επίσης στα ελληνικά (με αυτόματη μετάφραση).",
    knopStart: "Δημιούργησε λογαριασμό",
    knopApp: "Κατέβασε την εφαρμογή",
    fotoAlt: "Ένας εργαζόμενος σπρώχνει ένα χειροκίνητο καρότσι με κούτες σε μια αποθήκη",
    kenmerken: [
      { kop: "0 €", tekst: "Δωρεάν για τους εργαζόμενους. Το τέλος πλατφόρμας το πληρώνει η εταιρεία." },
      { kop: "20 γλώσσες", tekst: "Αγγλικά, πολωνικά, ρουμανικά, ουκρανικά και ολλανδικά, συν 15 γλώσσες με αυτόματη μετάφραση, ανάμεσά τους τα ελληνικά, τα γερμανικά, τα γαλλικά, τα ισπανικά και τα τουρκικά. Αλλάζεις γλώσσα όποτε θες μέσα στην εφαρμογή." },
      { kop: "1 εφαρμογή", tekst: "Βάρδιες, συνομιλία, ώρες και πληρωμές σε ένα μέρος." },
    ],
    stappenKop: "Πώς λειτουργεί",
    stappen: [
      { titel: "Φτιάξε τον λογαριασμό σου", tekst: "Εγγράψου με τη διεύθυνση email σου και διάλεξε γλώσσα. Η εφαρμογή λειτουργεί και σε Android και σε iPhone." },
      { titel: "Έλεγξε την ταυτότητά σου", tekst: "Σάρωσε το διαβατήριο ή την ταυτότητά σου στην εφαρμογή. Έτσι η εταιρεία ξέρει ποιος έρχεται." },
      {
        titel: "Διάλεξε το είδος εργασίας",
        tekst:
          "Βάρδιες freelance, αν έχεις δική σου επιχείρηση (ολλανδικό αριθμό KVK ή αριθμό ΦΠΑ της ΕΕ). Βάρδιες μέσω γραφείου, αν δουλεύεις με σύμβαση σε γραφείο προσωρινής απασχόλησης· τότε δεν χρειάζεσαι δική σου επιχείρηση.",
      },
      { titel: "Δήλωσε συμμετοχή και πληρώσου", tekst: "Δήλωσε συμμετοχή σε μια βάρδια κοντά σου. Μετά τη βάρδια καταχωρίζεις τις ώρες σου στην εφαρμογή. Τα χρήματα πηγαίνουν στον δικό σου τραπεζικό λογαριασμό." },
    ],
    nodigKop: "Τι χρειάζεσαι",
    nodig: [
      "Είσαι 18 ετών ή μεγαλύτερος/η.",
      "Επιτρέπεται να εργαστείς στην Ολλανδία: είσαι πολίτης χώρας της ΕΕ/ΕΟΧ ή της Ελβετίας ή έχεις άδεια παραμονής που επιτρέπει εργασία.",
      "Διαβατήριο ή ταυτότητα για τον έλεγχο ταυτότητας.",
      "Τραπεζικό λογαριασμό με IBAN για τις πληρωμές σου.",
      "Για βάρδιες freelance: δική σου επιχείρηση με ολλανδικό αριθμό KVK ή αριθμό ΦΠΑ της ΕΕ.",
      "Για βάρδιες μέσω γραφείου: ένα BSN (ολλανδικός αριθμός πολίτη). Το γραφείο το χρειάζεται για τον μισθό σου. Δεν ζεις στην Ολλανδία; Παίρνεις BSN όταν εγγραφείς ως μη κάτοικος (RNI) σε έναν από τους δήμους RNI.",
    ],
    plaatsMetBelgie: "Οι βάρδιες είναι στην Ολλανδία και σε ορισμένες εταιρείες στο Βέλγιο.",
    plaatsMetBuitenland: "Οι βάρδιες είναι στην Ολλανδία και σε ορισμένες εταιρείες σε άλλη χώρα.",
    werkgeverBelgie: "Σε βάρδια στο Βέλγιο, εργοδότης σου είναι η ίδια η εταιρεία, ως φοιτητής ή flexi-jobber.",
    eerlijkKop: "Καλό είναι να ξέρεις πριν έρθεις",
    eerlijk: [
      "Όλες οι βάρδιες είναι στην Ολλανδία.",
      "Το ZekerFlex δεν φροντίζει για στέγαση ή μετακίνηση. Χρειάζεσαι δικό σου μέρος για να μείνεις.",
      "Το ZekerFlex δεν είναι γραφείο προσωρινής απασχόλησης. Σε βάρδια μέσω γραφείου, εργοδότης σου είναι το γραφείο· σε βάρδια freelance δουλεύεις για τον εαυτό σου.",
      "Νέες βάρδιες εμφανίζονται όταν οι εταιρείες τις δημοσιεύουν. Η εφαρμογή σε ειδοποιεί όταν υπάρχει βάρδια για σένα.",
    ],
    faqKop: "Συχνές ερωτήσεις",
    faq: [
      {
        q: "Πρέπει να μιλάω ολλανδικά;",
        a: "Όχι για να χρησιμοποιήσεις την εφαρμογή: λειτουργεί και στα αγγλικά, πολωνικά, ρουμανικά, ουκρανικά και ελληνικά (με αυτόματη μετάφραση). Ορισμένες βάρδιες ζητούν ολλανδικά ή αγγλικά· διάβασε την περιγραφή της βάρδιας πριν δηλώσεις συμμετοχή.",
      },
      { q: "Μου κοστίζει κάτι;", a: "Όχι. Το ZekerFlex είναι δωρεάν για τους εργαζόμενους. Το τέλος πλατφόρμας το πληρώνει η εταιρεία." },
      {
        q: "Μπορώ να εγγραφώ από άλλη χώρα;",
        a: "Ναι. Κατά την εγγραφή διαλέγεις τη χώρα σου και συμπληρώνεις την πόλη όπου μένεις· δεν χρειάζεται να είναι στην Ολλανδία. Σε κάθε βάρδια φαίνεται πού γίνεται η δουλειά.",
      },
      {
        q: "Ποιος είναι ο εργοδότης μου;",
        a: "Σε βάρδια μέσω γραφείου, το γραφείο προσωρινής απασχόλησης: υπογράφεις τη σύμβασή σου μαζί του και αυτό πληρώνει τον μισθό σου, με μισθολογική κατάσταση. Σε βάρδια freelance δουλεύεις για τον εαυτό σου και το ZekerFlex φτιάχνει το τιμολόγιό σου.",
      },
      {
        q: "Πότε πληρώνομαι;",
        a: "Σε βάρδια freelance: όταν πληρώσει η εταιρεία, εντός 30 ημερών. Σε βάρδια μέσω γραφείου, το γραφείο πληρώνει τον μισθό σε σταθερές ημερομηνίες.",
      },
      { q: "Από ποια ηλικία μπορώ να δουλέψω;", a: "Από 18 ετών." },
    ],
    slotKop: "Θες να ξεκινήσεις;",
    slotTekst: "Φτιάξε τον λογαριασμό σου σε λίγα λεπτά. Διάλεξε γλώσσα, έλεγξε την ταυτότητά σου και δες ποιες βάρδιες υπάρχουν.",
    andereTalen: "Αυτή η σελίδα σε άλλη γλώσσα",
  },
  hr: {
    taalNaam: "Hrvatski",
    title: "Posao u Nizozemskoj: smjene i povremeni poslovi",
    description:
      "Pronađi freelance i agencijske smjene u Nizozemskoj: ugostiteljstvo, čišćenje, logistika. Aplikacija ZekerFlex radi i na hrvatskom. Besplatno za radnike.",
    kruimel: "Posao u Nizozemskoj",
    eyebrow: "Posao u Nizozemskoj",
    kop: "Posao u Nizozemskoj, u aplikaciji na tvom jeziku",
    intro:
      "ZekerFlex je nizozemska aplikacija za fleksibilan rad: smjene u ugostiteljstvu, čišćenju, logistici, trgovini i na događanjima. Sam biraš koje ćeš smjene preuzeti. Aplikacija radi na engleskom, poljskom, rumunjskom, ukrajinskom i nizozemskom, a i na hrvatskom (automatski prevedeno).",
    knopStart: "Otvori račun",
    knopApp: "Preuzmi aplikaciju",
    fotoAlt: "Radnik gura ručna kolica s kutijama kroz skladište",
    kenmerken: [
      { kop: "0 €", tekst: "Besplatno za radnike. Naknadu za platformu plaća tvrtka." },
      { kop: "20 jezika", tekst: "Engleski, poljski, rumunjski, ukrajinski i nizozemski plus 15 automatski prevedenih jezika, među njima hrvatski, njemački, francuski, španjolski i turski. Jezik možeš promijeniti kad god želiš u aplikaciji." },
      { kop: "1 aplikacija", tekst: "Smjene, chat, sati i isplate na jednom mjestu." },
    ],
    stappenKop: "Kako to funkcionira",
    stappen: [
      { titel: "Otvori račun", tekst: "Registriraj se e-adresom i odaberi jezik. Aplikacija radi i na Androidu i na iPhoneu." },
      { titel: "Provjeri identitet", tekst: "Skeniraj putovnicu ili osobnu iskaznicu u aplikaciji. Tako tvrtka zna tko dolazi." },
      {
        titel: "Odaberi vrstu posla",
        tekst:
          "Freelance poslovi ako imaš vlastitu tvrtku (nizozemski KVK broj ili EU PDV broj). Smjene preko agencije ako radiš na ugovor kod agencije za privremeno zapošljavanje; tada ti ne treba vlastita tvrtka.",
      },
      { titel: "Javi se i dobij plaćeno", tekst: "Javi se na smjenu u svojoj blizini. Nakon smjene u aplikaciju upisuješ sate. Novac ide na tvoj vlastiti bankovni račun." },
    ],
    nodigKop: "Što ti treba",
    nodig: [
      "Imaš 18 ili više godina.",
      "Smiješ raditi u Nizozemskoj: državljanin si zemlje EU/EGP-a ili Švicarske ili imaš boravišnu dozvolu koja dopušta rad.",
      "Putovnica ili osobna iskaznica za provjeru identiteta.",
      "Bankovni račun s IBAN-om za tvoje isplate.",
      "Za freelance poslove: vlastita tvrtka s nizozemskim KVK brojem ili EU PDV brojem.",
      "Za smjene preko agencije: BSN (nizozemski identifikacijski broj građana). Agencija ga treba za isplatu plaće. Ne živiš u Nizozemskoj? BSN dobivaš kad se upišeš kao nerezident (RNI) u jednoj od RNI općina.",
    ],
    plaatsMetBelgie: "Smjene su u Nizozemskoj, a kod nekih tvrtki i u Belgiji.",
    plaatsMetBuitenland: "Smjene su u Nizozemskoj, a kod nekih tvrtki u drugoj zemlji.",
    werkgeverBelgie: "Kod smjene u Belgiji poslodavac ti je sama tvrtka, kao student ili flexi-jobber.",
    eerlijkKop: "Dobro je znati prije dolaska",
    eerlijk: [
      "Sve smjene su u Nizozemskoj.",
      "ZekerFlex ne organizira smještaj ni prijevoz. Mjesto za boravak moraš osigurati sam.",
      "ZekerFlex nije agencija za privremeno zapošljavanje. Kod smjene preko agencije poslodavac ti je agencija; kod freelance smjene radiš za sebe.",
      "Nove smjene pojavljuju se kad ih tvrtke objave. Aplikacija ti javlja kad postoji smjena za tebe.",
    ],
    faqKop: "Česta pitanja",
    faq: [
      {
        q: "Moram li govoriti nizozemski?",
        a: "Ne za korištenje aplikacije: radi i na engleskom, poljskom, rumunjskom, ukrajinskom i hrvatskom (automatski prevedeno). Neke smjene traže nizozemski ili engleski; pročitaj opis smjene prije nego se javiš.",
      },
      { q: "Košta li me nešto?", a: "Ne. ZekerFlex je besplatan za radnike. Naknadu za platformu plaća tvrtka." },
      {
        q: "Mogu li se registrirati iz druge zemlje?",
        a: "Da. Pri registraciji biraš svoju zemlju i upisuješ mjesto stanovanja; ne mora biti u Nizozemskoj. Kod svake smjene piše gdje je posao.",
      },
      {
        q: "Tko je moj poslodavac?",
        a: "Kod smjene preko agencije agencija za privremeno zapošljavanje: s njom potpisuješ ugovor i ona ti isplaćuje plaću, uz platnu listu. Kod freelance smjene radiš za sebe, a ZekerFlex izrađuje tvoj račun.",
      },
      {
        q: "Kada dobivam novac?",
        a: "Kod freelance smjene: kad tvrtka plati, u roku od 30 dana. Kod smjene preko agencije agencija isplaćuje plaću u utvrđenim terminima.",
      },
      { q: "Od koje dobi mogu raditi?", a: "Od 18 godina." },
    ],
    slotKop: "Želiš početi?",
    slotTekst: "Otvori račun za nekoliko minuta. Odaberi jezik, provjeri identitet i pogledaj koje smjene postoje.",
    andereTalen: "Ova stranica na drugom jeziku",
  },
};
