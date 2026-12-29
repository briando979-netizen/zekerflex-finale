// ---------------------------------------------------------------------------
// Vindbaar in Vlaanderen (29 dec 2026, eigenaar: "ik wil ook in België en Duitsland gevonden worden"). Sinds 28 nov kan een
// bedrijf een klus plaatsen met een werklocatie in België (vlag werk-in-belgie, lib/belgie/): het bedrijf is daar de
// werkgever (student of flexi-job), sluit het contract, doet de Dimona en betaalt het loon; ZekerFlex bemiddelt en rekent
// alleen de platformkosten (/belgie/voorwaarden). Maar geen enkele openbare pagina zei dat, dus wie in Gent "studentenjob" of
// "flexi-jobber zoeken" typte, vond ons niet.
//
// Hier: /belgie (overzicht), /belgie/<stad> (twaalf Vlaamse steden) en twee pagina's voor bedrijven (/belgie/jobstudent-zoeken,
// /belgie/flexi-jobber-zoeken). Alleen wat de app echt doet:
//   - alleen werklocaties in Vlaanderen (de bemiddelingsvoorwaarden gelden voor Vlaanderen; Brussel en Wallonië niet);
//   - alleen student en flexi-job; uitzendkrachten en zelfstandigen "volgen later" (LATERE_CONTRACTEN, lib/belgie/klus-kern.ts);
//   - werkers vanaf 18 jaar (lib/belgie/lonen.ts), werkers betalen nooit iets, ZekerFlex bewaart geen rijksregisternummer;
//   - de 650 uur en de flexi-voorwaarde (4/5 elders of gepensioneerd) staan ook in het klusformulier (lib/i18n/dictionaries.ts);
//   - geen loonbedragen (die veranderen per index; het formulier waarschuwt), de platformkosten alleen via FEE (lib/pricing/tiers.ts).
// Puur bestand: de pagina's, de sitemap, de rondgang en tests/seo-buitenland.test.ts delen het.
// ---------------------------------------------------------------------------

import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";
import { FEE } from "@/lib/seo-sector-hub";
import { BELGIE_BRONNEN } from "@/lib/belgie/klus-kern";
import type { Link, Vraag } from "@/lib/seo-stad";

export const BELGIE_PAD = "/belgie";
export const BELGIE_VOORWAARDEN = "/belgie/voorwaarden";
export const BELGIE_RADIUS_KM = 20;

export const belgiePad = (slug: string) => `${BELGIE_PAD}/${slug}`;

export interface BelgischeStad {
  slug: string;
  naam: string;
  provincie: string;
  lat: number;
  lng: number;
  /** het werk dat er vooral is, voor de opsomming en de foto */
  sectoren: string[];
  /** de sector van de foto (lib/marketing/fotos.ts) */
  foto: "horeca" | "logistiek" | "retail" | "evenementen" | "productie";
  /** wat de stad eigen maakt, met de hand geschreven */
  lokaal: string;
  /** wanneer het druk is */
  piek: string;
  /** waar in de stad het werk zit (straten, terreinen), met de hand geschreven */
  waar: string;
  /** steden in de buurt (slugs uit deze lijst) */
  buren: string[];
}

export const BELGISCHE_STEDEN: BelgischeStad[] = [
  {
    slug: "antwerpen",
    naam: "Antwerpen",
    provincie: "Antwerpen",
    lat: 51.2194,
    lng: 4.4025,
    sectoren: ["haven en logistiek", "horeca", "winkels", "evenementen"],
    foto: "logistiek",
    lokaal:
      "De haven van Antwerpen-Brugge, de winkels op de Meir en de cafés rond de Groenplaats en op het Zuid: Antwerpen heeft werk in de logistiek, in de winkels en achter de toog. Veel distributiebedrijven liggen op de Linkeroever en langs de Ring.",
    piek: "Het drukst is het in de solden, rond de kerstmarkt en in de zomer op de terrassen aan de Schelde.",
    waar: "Het meeste werk zit in drie hoeken: de haven en de distributiecentra op de Linkeroever en rond Kallo, de winkelstraten van de Meir tot de Huidevettersstraat, en de horeca op het Zuid, het Eilandje en rond de Groenplaats. Met tram en bus ben je er vanuit de hele stad snel.",
    buren: ["mechelen", "sint-niklaas", "gent"],
  },
  {
    slug: "gent",
    naam: "Gent",
    provincie: "Oost-Vlaanderen",
    lat: 51.0543,
    lng: 3.7174,
    sectoren: ["horeca", "evenementen", "winkels", "logistiek"],
    foto: "horeca",
    lokaal:
      "Gent is een grote studentenstad: rond de Korenmarkt, de Graslei en de Overpoort zitten cafés en restaurants die vaak een extra kracht zoeken, en in de Veldstraat de winkels. Rond de haven van North Sea Port liggen logistieke bedrijven.",
    piek: "De Gentse Feesten in juli zijn de grootste piek van het jaar, met tien dagen lang werk aan de toog, achter de schermen en bij het opruimen.",
    waar: "Werk vind je in de horeca van de Korenmarkt, de Vrijdagmarkt en de Overpoort, in de winkels van de Veldstraat en de Langemunt, en bij de bedrijven in de Kanaalzone richting Zelzate. Veel studenten combineren er een paar uur per week met hun lessen aan de UGent of een hogeschool.",
    buren: ["aalst", "sint-niklaas", "brugge"],
  },
  {
    slug: "brugge",
    naam: "Brugge",
    provincie: "West-Vlaanderen",
    lat: 51.2093,
    lng: 3.2247,
    sectoren: ["horeca", "hotels", "winkels"],
    foto: "horeca",
    lokaal:
      "Brugge ontvangt het hele jaar toeristen: hotels, restaurants, chocolatiers en de rondvaartboten op de reien zoeken extra handen, vooral in het weekend. In Zeebrugge, aan de kust, draait de haven met overslag en logistiek.",
    piek: "Van Pasen tot de herfstvakantie en tijdens de kerstmarkt op de Markt is het centrum het drukst.",
    waar: "De meeste jobs zitten in de binnenstad: rond de Markt, de Burg en de Steenstraat, in de hotels aan de reien en in de chocoladewinkels. Wie geen horeca wil, vindt in de haven van Zeebrugge werk in overslag en logistiek, en in Sint-Kruis en Sint-Michiels winkels en supermarkten.",
    buren: ["oostende", "roeselare", "gent"],
  },
  {
    slug: "leuven",
    naam: "Leuven",
    provincie: "Vlaams-Brabant",
    lat: 50.8798,
    lng: 4.7005,
    sectoren: ["horeca", "winkels", "evenementen"],
    foto: "horeca",
    lokaal:
      "Leuven draait om de KU Leuven: op de Oude Markt zit de horeca schouder aan schouder, in de Bondgenotenlaan en de Diestsestraat de winkels. Het UZ Leuven en de bedrijven rond de ring zijn grote werkgevers in de buurt.",
    piek: "Het academiejaar bepaalt het ritme: druk vanaf eind september, rustiger in de blokperiodes, en in de zomer de terrassen en evenementen.",
    waar: "Studenten vinden er werk aan de toog op de Oude Markt en het Ladeuzeplein, in de winkels van de Bondgenotenlaan en in de cafetaria's en restaurants rond de campussen. Op het Researchpark in Haasrode en langs de E40 zitten bedrijven die extra handen zoeken voor inpak- en magazijnwerk.",
    buren: ["mechelen", "hasselt", "aalst"],
  },
  {
    slug: "mechelen",
    naam: "Mechelen",
    provincie: "Antwerpen",
    lat: 51.0259,
    lng: 4.4776,
    sectoren: ["logistiek", "winkels", "horeca", "evenementen"],
    foto: "logistiek",
    lokaal:
      "Mechelen ligt aan de E19 tussen Antwerpen en Brussel, met logistiek en productie op de industriezones rond de stad. In het centrum rond de Grote Markt zitten winkels en horeca, en Technopolis en Planckendael trekken het hele jaar bezoekers.",
    piek: "In de schoolvakanties zijn de attracties en de terrassen het drukst; de magazijnen rond de E19 pieken in het najaar.",
    waar: "In de binnenstad zitten winkels en horeca rond de Bruul en de IJzerenleen; op de industriezones Mechelen-Noord en Mechelen-Zuid liggen magazijnen en productiebedrijven. Door de E19 en het station kom je er makkelijk vanuit Antwerpen, Leuven en Brussel.",
    buren: ["antwerpen", "leuven", "sint-niklaas"],
  },
  {
    slug: "hasselt",
    naam: "Hasselt",
    provincie: "Limburg",
    lat: 50.9307,
    lng: 5.3378,
    sectoren: ["winkels", "evenementen", "horeca"],
    foto: "evenementen",
    lokaal:
      "Hasselt is de winkelstad van Limburg, met de winkelstraten rond de Grote Markt en veel horeca in het centrum. Op de bedrijventerreinen langs het Albertkanaal zitten logistieke en productiebedrijven.",
    piek: "Pukkelpop in Kiewit, eind augustus, is de grote piek voor evenementwerk; daarna volgen de winterperiode en de solden in de winkels.",
    waar: "Werk zit in de winkelstraten rond de Grote Markt, de Demerstraat en de Hoogstraat, in de cafés en restaurants van het centrum en op de bedrijventerreinen langs het Albertkanaal. Vanuit Genk, Diepenbeek en Zonhoven ben je er met bus of fiets snel.",
    buren: ["genk", "leuven", "mechelen"],
  },
  {
    slug: "kortrijk",
    naam: "Kortrijk",
    provincie: "West-Vlaanderen",
    lat: 50.828,
    lng: 3.2649,
    sectoren: ["productie", "logistiek", "evenementen", "winkels"],
    foto: "productie",
    lokaal:
      "Kortrijk is het ondernemerscentrum van Zuid-West-Vlaanderen, met veel maakbedrijven en logistiek langs de E17 en de E403. Kortrijk Xpo haalt het hele jaar beurzen naar de stad, en in het centrum zit een groot winkelgebied.",
    piek: "Grote beurzen in Kortrijk Xpo vragen telkens een paar dagen veel extra handen, voor opbouw, onthaal en catering.",
    waar: "Jobs vind je in de winkelstraten rond de Grote Markt en in winkelcentrum K, bij de beurzen in Kortrijk Xpo en in de maakbedrijven en magazijnen op de industrieterreinen langs de E17. Ook richting Harelbeke, Waregem en Menen zitten veel productiebedrijven.",
    buren: ["roeselare", "gent", "brugge"],
  },
  {
    slug: "aalst",
    naam: "Aalst",
    provincie: "Oost-Vlaanderen",
    lat: 50.9378,
    lng: 4.0403,
    sectoren: ["winkels", "logistiek", "horeca", "evenementen"],
    foto: "retail",
    lokaal:
      "Aalst ligt tussen Gent en Brussel aan de E40, met bedrijven en magazijnen langs de snelweg en winkels en cafés in het centrum rond de Grote Markt.",
    piek: "Carnaval is de grote piek van het jaar: dagenlang feest in de stad, met veel werk voor horeca, opbouw en opruimen.",
    waar: "In Aalst zit het werk in de winkels en cafés rond de Grote Markt en de Nieuwstraat, en in de bedrijven en magazijnen langs de E40 richting Erembodegem en Erpe-Mere. Vanuit Gent, Dendermonde en Ninove is Aalst snel bereikbaar met trein of bus.",
    buren: ["gent", "leuven", "sint-niklaas"],
  },
  {
    slug: "sint-niklaas",
    naam: "Sint-Niklaas",
    provincie: "Oost-Vlaanderen",
    lat: 51.165,
    lng: 4.1438,
    sectoren: ["logistiek", "winkels", "evenementen"],
    foto: "logistiek",
    lokaal:
      "Sint-Niklaas is de hoofdstad van het Waasland, tussen Antwerpen en Gent aan de E17. Rond de stad liggen distributiecentra en productiebedrijven; op en rond de grote Markt zitten winkels en horeca.",
    piek: "Het ballonfestival in september trekt veel volk naar de Grote Markt; in de magazijnen is het najaar het drukst.",
    waar: "De winkelstraten in het centrum zoeken vooral in de weekends extra handen; daarnaast zitten er distributie- en productiebedrijven op de bedrijventerreinen langs de E17 en richting Temse en Beveren. Vanuit Lokeren en Stekene ben je er snel.",
    buren: ["antwerpen", "gent", "mechelen"],
  },
  {
    slug: "genk",
    naam: "Genk",
    provincie: "Limburg",
    lat: 50.965,
    lng: 5.5008,
    sectoren: ["productie", "logistiek", "horeca"],
    foto: "productie",
    lokaal:
      "Genk heeft een industriële basis, met productie en logistiek op de terreinen langs het Albertkanaal. C-mine en het Nationaal Park Hoge Kempen trekken bezoekers, en het centrum heeft winkels en horeca.",
    piek: "In de zomer zijn de bezoekerscentra en terrassen het drukst; de logistiek kent haar piek in het najaar.",
    waar: "Werk zit op de terreinen langs het Albertkanaal en in de logistiek van Genk-Zuid, in de winkels van het centrum en Shopping 1, en bij de bezoekers van C-mine en de Hoge Kempen. Vanuit Hasselt, Maasmechelen en Zutendaal is Genk dichtbij.",
    buren: ["hasselt", "mechelen", "antwerpen"],
  },
  {
    slug: "oostende",
    naam: "Oostende",
    provincie: "West-Vlaanderen",
    lat: 51.2154,
    lng: 2.9286,
    sectoren: ["horeca", "hotels", "evenementen"],
    foto: "horeca",
    lokaal:
      "Oostende is de grootste kustplaats van België: strandbars, restaurants op de dijk, hotels en het Kursaal zoeken extra mensen. De haven en de luchthaven zorgen voor ander werk, buiten de horeca.",
    piek: "Van Pasen tot eind september is het seizoen aan zee, met de zomervakantie als absolute piek; in het weekend het hele jaar door.",
    waar: "Het werk zit op de zeedijk en in de Langestraat met haar cafés, in de hotels en restaurants aan het strand, rond de Vismijn en in de winkels van de Kapellestraat. Buiten het seizoen zoeken vooral de haven en de bedrijven rond de luchthaven extra mensen.",
    buren: ["brugge", "roeselare", "kortrijk"],
  },
  {
    slug: "roeselare",
    naam: "Roeselare",
    provincie: "West-Vlaanderen",
    lat: 50.9445,
    lng: 3.125,
    sectoren: ["voedingsindustrie", "logistiek", "winkels"],
    foto: "productie",
    lokaal:
      "Roeselare is een centrum van de voedingsindustrie in West-Vlaanderen, met verwerking van groenten en vlees, logistiek eromheen en een winkelcentrum in de stad.",
    piek: "In de voedingsbedrijven volgt het werk de oogst en de feestdagen; de winkels pieken rond de solden en het eindejaar.",
    waar: "In Roeselare zitten de voedingsbedrijven op de industriezones rond de stad, met daarnaast magazijnen en transport langs de A17. In het centrum rond de Ooststraat zoeken winkels en horeca extra handen, vooral op zaterdag; vanuit Izegem en Lichtervelde is het dichtbij.",
    buren: ["kortrijk", "brugge", "oostende"],
  },
];

export function belgischeStad(slug: string): BelgischeStad | undefined {
  return BELGISCHE_STEDEN.find((s) => s.slug === slug);
}

// ---- de twee contracten (dezelfde feiten als het klusformulier, lib/i18n/dictionaries.ts → belgie) ------------------------

export const CONTRACTEN = {
  kolommen: ["", "Studentenjob", "Flexi-job"],
  rijen: [
    ["Voor wie", "Studenten die ingeschreven zijn in het onderwijs, vanaf 18 jaar via ZekerFlex.", "Wie elders minstens 4/5 werkt of met pensioen is."],
    ["Contract", "Studentenovereenkomst, schriftelijk, uiterlijk op de eerste werkdag.", "Raamovereenkomst vooraf, daarna een flexi-arbeidsovereenkomst per klus."],
    ["Dimona", "Dimona STU, door het bedrijf.", "Dimona FLX, door het bedrijf, vóór de start."],
    ["Grens", "650 uur per jaar; het saldo staat in Student@work.", "De RSZ controleert de voorwaarde bij de Dimona."],
    ["Werkgever", "Het bedrijf.", "Het bedrijf."],
  ],
  noot: "ZekerFlex controleert het urensaldo en de flexi-voorwaarde niet: dat doen het bedrijf en de RSZ. Uitzendkrachten via een erkend Belgisch uitzendkantoor en zelfstandigen volgen later.",
} as const;

export const BRONNEN: Link[] = [
  { href: BELGIE_BRONNEN.studentAtWork, label: "Student@work (RSZ)" },
  { href: BELGIE_BRONNEN.flexi, label: "Flexi-jobs (RSZ)" },
  { href: BELGIE_BRONNEN.dimona, label: "Dimona (RSZ)" },
];

const STAPPEN_BEDRIJF = [
  { titel: "Maak een bedrijfsaccount", tekst: "Gratis, zonder abonnement. Voeg je vestiging in België toe met het adres van je zaak." },
  { titel: "Plaats je klus", tekst: "Datum, uren, wat er moet gebeuren en het uurloon. Kies student of flexi-job; het formulier waarschuwt als het loon te laag lijkt." },
  { titel: "Kies zelf wie er komt", tekst: "Je ziet wie reageert, met ID-controle en eerdere klussen. Wie niet gekozen is, krijgt daar ook bericht van." },
  { titel: "Contract en Dimona", tekst: "Jij bent de werkgever: je tekent het contract (de app heeft sjablonen met de gegevens van de klus) en doet de Dimona." },
];

const STAPPEN_WERKER = [
  { titel: "Maak een account", tekst: "Gratis. Kies België als land en vul je woonplaats in." },
  { titel: "Check je ID", tekst: "Scan je identiteitskaart of paspoort in de app. ZekerFlex vraagt nooit je rijksregisternummer." },
  { titel: "Reageer op een klus", tekst: "Kies een klus in je buurt. Het bedrijf kiest zelf en laat weten of je gekozen bent." },
  { titel: "Teken bij het bedrijf", tekst: "Het bedrijf is je werkgever: het sluit je contract, doet de Dimona en betaalt je loon." },
];

// ---- /belgie/<stad> ---------------------------------------------------------------------------------------------------

export interface BelgieKant {
  kop: string;
  punten: string[];
  links: Link[];
}

export interface BelgieStadPagina {
  titel: string;
  eyebrow: string;
  intro: string;
  lokaal: { kop: string; tekst: string };
  werker: BelgieKant;
  bedrijf: BelgieKant;
  stappenKop: string;
  stappen: { titel: string; tekst: string }[];
  klussenKop: string;
  klussenLeeg: string;
  faqKop: string;
  faq: Vraag[];
  rijen: { kop: string; links: Link[] }[];
  cta: { title: string; body: string; primaryHref: string; primaryLabel: string; secondaryHref: string; secondaryLabel: string };
}

const opsomming = (d: string[]) => (d.length < 2 ? (d[0] ?? "") : `${d.slice(0, -1).join(", ")} en ${d[d.length - 1]}`);

function burenVan(s: BelgischeStad): BelgischeStad[] {
  return s.buren.map((b) => belgischeStad(b)).filter((b): b is BelgischeStad => !!b);
}

export function belgieStadPagina(s: BelgischeStad): BelgieStadPagina {
  const buren = burenVan(s);
  return {
    titel: `Studentenjob of flexi-job in ${s.naam}`,
    eyebrow: `Vlaanderen · ${s.provincie}`,
    intro: `Zoek je als student of flexi-jobber werk in ${s.naam}, of heeft je zaak in ${s.naam} extra handen nodig? Op ZekerFlex plaatst een bedrijf zelf een klus en kiest het zelf wie er komt. In België is het bedrijf de werkgever; werkers betalen niets.`,
    lokaal: {
      kop: `Werk in ${s.naam}`,
      tekst: `${s.lokaal} ${s.waar} ${s.piek} Vooral ${opsomming(s.sectoren)} zoeken in ${s.naam} mensen voor een dag of een paar uur.${
        buren.length ? ` Woon je in ${opsomming(buren.map((b) => b.naam))}? Kijk dan ook daar.` : ""
      }`,
    },
    werker: {
      kop: `Je zoekt een job in ${s.naam}`,
      punten: [
        `Gratis: geen inschrijfgeld, geen abonnement, geen kosten per klus in ${s.naam}.`,
        `Je kiest zelf welke klussen je doet, in ${s.naam} of in de buurt.`,
        "Als student werk je binnen je 650 uur per jaar; een flexi-job kan als je elders minstens 4/5 werkt of met pensioen bent.",
        `Vanaf 18 jaar. Het bedrijf in ${s.naam} is je werkgever en betaalt je loon.`,
      ],
      links: [
        { href: "/register?type=freelancer", label: "Gratis account maken" },
        { href: BELGIE_PAD, label: "Zo werkt ZekerFlex in België" },
      ],
    },
    bedrijf: {
      kop: `Je zoekt personeel in ${s.naam}`,
      punten: [
        `Plaats een klus met de werklocatie in ${s.naam} en kies zelf wie er komt.`,
        `Kies student of flexi-job. Jij bent de werkgever van wie er in ${s.naam} komt werken: contract, Dimona en loon regel jij.`,
        `Aan ZekerFlex betaal je ${FEE} per gewerkt uur, zonder abonnement.`,
        "ZekerFlex bewaart nooit een rijksregisternummer.",
      ],
      links: [
        { href: belgiePad("jobstudent-zoeken"), label: "Jobstudent zoeken" },
        { href: belgiePad("flexi-jobber-zoeken"), label: "Flexi-jobber zoeken" },
        { href: BELGIE_VOORWAARDEN, label: "Bemiddelingsvoorwaarden" },
      ],
    },
    stappenKop: `Zo vind je een jobstudent of flexi-jobber in ${s.naam}`,
    stappen: STAPPEN_BEDRIJF,
    klussenKop: `Open klussen in en rond ${s.naam}`,
    klussenLeeg: `Er staan nu geen open klussen in en rond ${s.naam}. Maak gratis een account, dan krijg je bericht zodra een bedrijf hier een klus plaatst.`,
    faqKop: `Vragen over werken in ${s.naam}`,
    faq: [
      {
        q: `Is ZekerFlex een uitzendkantoor in ${s.naam}?`,
        a: `Nee. ZekerFlex brengt bedrijven en werkers samen en is geen werkgever. Bij een klus in ${s.naam} is het bedrijf de werkgever, met een studentenovereenkomst of een flexi-job. Uitzendkrachten via een erkend Belgisch uitzendkantoor volgen later.`,
      },
      {
        q: `Wat kost een jobstudent of flexi-jobber in ${s.naam}?`,
        a: `Het loon kies je zelf, met minstens het wettelijke minimum of je sectorbarema; het formulier waarschuwt als het bedrag te laag lijkt. Aan ZekerFlex betaal je ${FEE} per gewerkt uur, zonder abonnement. Werkers betalen niets.`,
      },
      {
        q: `Ik woon niet in ${s.naam}. Kan ik toch reageren?`,
        a: `Ja. Elke klus toont waar het werk is. Je reageert alleen op wat je zelf kunt halen${buren.length ? `, ook in ${opsomming(buren.map((b) => b.naam))}` : ""}.`,
      },
      {
        q: "Hoeveel uur mag ik als student werken?",
        a: "Als student werk je met verminderde bijdragen tot 650 uur per kalenderjaar. Je saldo zie je in Student@work; het bedrijf vraagt je de code van je attest. ZekerFlex kent dat saldo niet.",
      },
      {
        q: "Wie mag een flexi-job doen?",
        a: "Wie in het derde kwartaal ervoor minstens 4/5 bij een andere werkgever werkte, of wie met pensioen is. De RSZ controleert dat bij de Dimona FLX.",
      },
      {
        q: "Kan ik ook in Nederland werken?",
        a: "Ja, als je dat wilt. Voor klussen in Nederland gelden de Nederlandse regels: een freelance klus met een eigen onderneming, of een uitzendklus via een Nederlands uitzendbureau.",
      },
    ],
    rijen: [
      { kop: "Studentenjobs en flexi-jobs in andere Vlaamse steden", links: BELGISCHE_STEDEN.filter((b) => b.slug !== s.slug).map((b) => ({ href: belgiePad(b.slug), label: b.naam })) },
      {
        kop: "Meer over België",
        links: [
          { href: BELGIE_PAD, label: "ZekerFlex in België" },
          { href: BELGIE_VOORWAARDEN, label: "Bemiddelingsvoorwaarden" },
          { href: "/werken-in-nederland", label: "Werken in Nederland" },
        ],
      },
    ],
    cta: {
      title: `Werk of personeel in ${s.naam}?`,
      body: "Een account is gratis. Werkers kiezen zelf hun klussen, bedrijven kiezen zelf wie er komt.",
      primaryHref: "/register?type=freelancer",
      primaryLabel: "Ik zoek werk",
      secondaryHref: "/register?type=bedrijf",
      secondaryLabel: "Ik zoek personeel",
    },
  };
}

/** De tekst bovenaan, in de volgorde van de pagina (voor de gelijkenistest): eerst wat de stad eigen maakt. */
export function belgieStadTekst(s: BelgischeStad): string {
  const p = belgieStadPagina(s);
  return [
    p.titel,
    p.intro,
    p.lokaal.kop,
    p.lokaal.tekst,
    p.werker.kop,
    ...p.werker.punten,
    p.bedrijf.kop,
    ...p.bedrijf.punten,
    p.klussenKop,
    p.klussenLeeg,
    p.stappenKop,
    ...p.stappen.flatMap((x) => [x.titel, x.tekst]),
    ...p.faq.flatMap((f) => [f.q, f.a]),
  ].join(" ");
}

export function belgieStadMetadata(s: BelgischeStad): Metadata {
  const title = seoTitel(`Studentenjob of flexi-job in ${s.naam}`);
  const description = seoBeschrijving(
    `Studentenjobs en flexi-jobs in ${s.naam}: bedrijven plaatsen zelf een klus en kiezen wie er komt. Gratis voor werkers, het bedrijf is de werkgever.`,
  );
  return { title: { absolute: title }, description, ...canonical(belgiePad(s.slug), { title, description }) };
}

// ---- /belgie/jobstudent-zoeken en /belgie/flexi-jobber-zoeken ------------------------------------------------------------

export interface BelgieOnderwerp {
  slug: "jobstudent-zoeken" | "flexi-jobber-zoeken";
  titel: string;
  kop: string;
  eyebrow: string;
  beschrijving: string;
  intro: string;
  foto: BelgischeStad["foto"];
  watKop: string;
  wat: string[];
  regelKop: string;
  regels: { titel: string; tekst: string }[];
  bronnen: Link[];
  faq: Vraag[];
}

export const BELGIE_ONDERWERPEN: BelgieOnderwerp[] = [
  {
    slug: "jobstudent-zoeken",
    titel: "Jobstudent zoeken in Vlaanderen",
    kop: "Een jobstudent zoeken voor je zaak",
    eyebrow: "Voor bedrijven in Vlaanderen",
    beschrijving: `Jobstudent nodig in Vlaanderen? Plaats zelf een klus, kies wie er komt en doe de Dimona STU. ${FEE} per gewerkt uur, zonder abonnement.`,
    intro:
      "Extra hulp voor de zaterdag, een drukke zomer of de solden? Op ZekerFlex plaats je zelf een klus en reageren studenten uit de buurt. Jij kiest wie er komt en bent de werkgever: jij tekent de studentenovereenkomst, doet de Dimona STU en betaalt het loon.",
    foto: "retail",
    watKop: "Wat je als werkgever van een jobstudent regelt",
    wat: [
      "Het saldo nakijken: de student geeft je de code van het attest uit Student@work, daarmee zie je hoeveel van de 650 uur per jaar er nog over is.",
      "Een studentenovereenkomst, schriftelijk en uiterlijk op de eerste werkdag. De app maakt een sjabloon met de gegevens van de klus.",
      "De Dimona STU, uiterlijk op de eerste werkdag, zelf of via je sociaal secretariaat.",
      "Het loon, minstens het minimum voor de leeftijd of je sectorbarema. ZekerFlex laat werkers toe vanaf 18 jaar.",
    ],
    regelKop: "Zo werkt het op ZekerFlex",
    regels: STAPPEN_BEDRIJF,
    bronnen: [
      { href: BELGIE_BRONNEN.studentAtWork, label: "Student@work (RSZ)" },
      { href: BELGIE_BRONNEN.student, label: "Studenten in de DmfA (RSZ)" },
      { href: BELGIE_BRONNEN.dimona, label: "Dimona (RSZ)" },
    ],
    faq: [
      {
        q: "Wat kost een jobstudent via ZekerFlex?",
        a: `Het loon betaal je zelf aan de student. Aan ZekerFlex betaal je ${FEE} per gewerkt uur, zonder abonnement of inschrijfgeld.`,
      },
      {
        q: "Controleert ZekerFlex de 650 uur?",
        a: "Nee. Het saldo staat in Student@work en alleen de student en de werkgever zien het. ZekerFlex kent het niet en vraagt geen rijksregisternummer.",
      },
      {
        q: "Kan ik een student voor één dag inzetten?",
        a: "Ja. Je plaatst een klus voor de dagen en uren die je nodig hebt; de studentenovereenkomst en de Dimona gelden voor die periode.",
      },
      {
        q: "In welke regio kan dit?",
        a: "Voor een werklocatie in Vlaanderen, volgens de Vlaamse regels voor private arbeidsbemiddeling. Brussel en Wallonië nog niet.",
      },
    ],
  },
  {
    slug: "flexi-jobber-zoeken",
    titel: "Flexi-jobber zoeken in Vlaanderen",
    kop: "Een flexi-jobber zoeken voor je zaak",
    eyebrow: "Voor bedrijven in Vlaanderen",
    beschrijving: `Flexi-jobber nodig? Plaats zelf een klus in Vlaanderen, kies wie er komt en doe de Dimona FLX. ${FEE} per gewerkt uur, zonder abonnement.`,
    intro:
      "Een flexi-job is ideaal voor wie elders al minstens 4/5 werkt of met pensioen is en er iets bij wil verdienen. Op ZekerFlex plaats je zelf een klus en kies je wie er komt. Jij bent de werkgever: raamovereenkomst, flexi-arbeidsovereenkomst, Dimona FLX en loon regel jij.",
    foto: "horeca",
    watKop: "Wat je als werkgever van een flexi-jobber regelt",
    wat: [
      "Een raamovereenkomst vóór de eerste flexi-job, met de functie, het flexiloon en hoe je werk voorstelt.",
      "Per klus een flexi-arbeidsovereenkomst, mondeling of schriftelijk. De app maakt een sjabloon met de gegevens van de klus.",
      "De Dimona FLX vóór het begin van het werk; bij een mondelinge overeenkomst een dagelijkse Dimona met het exacte begin- en einduur.",
      "Het flexiloon, minstens het minimum van de RSZ; in de horeca geldt een eigen minimum. Het formulier noemt het.",
    ],
    regelKop: "Zo werkt het op ZekerFlex",
    regels: STAPPEN_BEDRIJF,
    bronnen: [
      { href: BELGIE_BRONNEN.flexi, label: "Flexi-jobs (RSZ)" },
      { href: BELGIE_BRONNEN.flexiBrochure, label: "Infobrochure flexi-jobs" },
      { href: BELGIE_BRONNEN.dimona, label: "Dimona (RSZ)" },
    ],
    faq: [
      {
        q: "Wat kost een flexi-jobber via ZekerFlex?",
        a: `Het flexiloon betaal je zelf. Aan ZekerFlex betaal je ${FEE} per gewerkt uur, zonder abonnement of inschrijfgeld.`,
      },
      {
        q: "Wie controleert of iemand een flexi-job mag doen?",
        a: "De RSZ, bij de Dimona FLX: de werker werkte in het derde kwartaal ervoor minstens 4/5 bij een andere werkgever, of is gepensioneerd. ZekerFlex controleert dat niet.",
      },
      {
        q: "Werkt dit ook in de horeca?",
        a: "Ja. Duid in het klusformulier aan dat de klus onder de horeca valt (paritair comité 302); dan noemt het formulier het minimum flexiloon voor de horeca.",
      },
      {
        q: "In welke regio kan dit?",
        a: "Voor een werklocatie in Vlaanderen, volgens de Vlaamse regels voor private arbeidsbemiddeling. Brussel en Wallonië nog niet.",
      },
    ],
  },
];

export function belgieOnderwerp(slug: string): BelgieOnderwerp | undefined {
  return BELGIE_ONDERWERPEN.find((o) => o.slug === slug);
}

export function belgieOnderwerpMetadata(o: BelgieOnderwerp): Metadata {
  const title = seoTitel(o.titel);
  const description = seoBeschrijving(o.beschrijving);
  return { title: { absolute: title }, description, ...canonical(belgiePad(o.slug), { title, description }) };
}

// ---- /belgie ------------------------------------------------------------------------------------------------------------

export const BELGIE_HUB = {
  titel: "ZekerFlex in België: studentenjobs en flexi-jobs",
  kop: "Studentenjobs en flexi-jobs in Vlaanderen",
  eyebrow: "ZekerFlex in België",
  beschrijving:
    "Bedrijven in Vlaanderen plaatsen zelf een klus en kiezen wie er komt, als studentenjob of flexi-job. Gratis voor werkers; het bedrijf is de werkgever.",
  intro:
    "ZekerFlex brengt bedrijven en werkers samen voor een dag, een avond of een drukke periode. Sinds eind november 2026 kan dat ook met een werklocatie in Vlaanderen. Het bedrijf kiest zelf wie er komt en is de werkgever, met een studentenovereenkomst of een flexi-job. Werkers betalen nooit iets.",
  stappenBedrijfKop: "Voor bedrijven",
  stappenBedrijf: STAPPEN_BEDRIJF,
  stappenWerkerKop: "Voor studenten en flexi-jobbers",
  stappenWerker: STAPPEN_WERKER,
  contractenKop: "Studentenjob of flexi-job",
  stedenKop: "Per stad",
  onderwerpenKop: "Voor bedrijven",
  faq: [
    {
      q: "Is ZekerFlex een uitzendkantoor?",
      a: "Nee. ZekerFlex bemiddelt: het brengt bedrijven en werkers samen en rekent het bedrijf platformkosten. Het bedrijf is de werkgever. Uitzendkrachten via een erkend Belgisch uitzendkantoor en zelfstandigen volgen later.",
    },
    {
      q: "In welke regio's werkt ZekerFlex in België?",
      a: "Voor werklocaties in Vlaanderen, volgens de Vlaamse regels voor private arbeidsbemiddeling (het decreet van 10 december 2010). Brussel en Wallonië nog niet.",
    },
    {
      q: "Wat kost het?",
      a: `Werkers betalen niets. Het bedrijf betaalt het loon zelf aan de werker, en ${FEE} per gewerkt uur aan ZekerFlex, zonder abonnement.`,
    },
    {
      q: "Bewaart ZekerFlex mijn rijksregisternummer?",
      a: "Nee, nooit. Het bedrijf zet dat zelf in de Dimona. In ZekerFlex staat hoogstens het bevestigingsnummer van die Dimona.",
    },
    {
      q: "Vanaf welke leeftijd kan ik via ZekerFlex in België werken?",
      a: "Vanaf 18 jaar.",
    },
    {
      q: "Krijg ik bericht als ik niet gekozen ben?",
      a: "Ja. Wie reageert, krijgt bericht over de keuze van het bedrijf, ook als hij of zij niet gekozen is. Je kunt ook je eigen dossier inzien.",
    },
  ] as Vraag[],
};

export function belgieHubMetadata(): Metadata {
  const title = seoTitel(BELGIE_HUB.titel);
  const description = seoBeschrijving(BELGIE_HUB.beschrijving);
  return { title: { absolute: title }, description, ...canonical(BELGIE_PAD, { title, description }) };
}

/** Alle adressen, voor de sitemap en de rondgang. */
export function belgiePaden(): string[] {
  return [BELGIE_PAD, ...BELGIE_ONDERWERPEN.map((o) => belgiePad(o.slug)), ...BELGISCHE_STEDEN.map((s) => belgiePad(s.slug))];
}
