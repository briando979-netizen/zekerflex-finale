import { BASE_FEE_PER_HOUR_CENTS, VOLUME_TIERS, tierRateCents } from "@/lib/pricing/tiers";

// ---------------------------------------------------------------------------
// De vergelijkingspagina's /temper-alternatief en /youngones-alternatief (30 nov 2026): bedrijven die zoeken op "temper
// alternatief" of "youngones alternatief" vinden nu alleen de concurrent. Vergelijkende reclame mag in Nederland
// (art. 6:194a BW) als ze objectief, controleerbaar, niet misleidend en niet kleinerend is. Daarom:
//   - over de concurrent staat alleen wat zijn eigen openbare pagina's op de STAND-datum schreven, met de bron erbij;
//     wat niet openbaar is, staat er als "niet openbaar" (nooit gokken);
//   - over ZekerFlex alleen wat de code en /prijzen, /bedrijven en /klus-plaatsen ook zeggen: het bedrag komt uit
//     lib/pricing/tiers.ts, de gratis eerste maand alleen als de vlag aan staat (zoals /klus-plaatsen), en ZekerFlex noemt
//     zichzelf nieuw (nog geen reviews) en zegt zonder omweg wat bij de ander beter past (verzekering, netwerk);
//   - geen logo's, geen merkopmaak, geen negatieve woorden over de ander; geen "meer", "goedkoopste" of "beste".
// De tekst is bewust alleen Nederlands (geen vt/tx): een juridisch gecontroleerde vergelijking laten we niet machinaal
// vertalen. Wie de gegevens bijwerkt, zet ook STAND en de bronnen bij. Puur bestand: ook de test leest het zonder mocks.
// ---------------------------------------------------------------------------

/** De dag waarop de gegevens van de concurrenten op hun eigen pagina's zijn nagelopen. */
export const STAND = "30 november 2026";
/** De regel onder de tabel; de bronnen volgen als links. */
export const BRON_KOP = `Stand ${STAND}, bron:`;

export type AlternatiefSleutel = "temper" | "youngones";

export interface Bron {
  label: string;
  href: string;
}
export interface TabelRij {
  kop: string;
  zekerflex: string;
  concurrent: string;
}
export interface Kaart {
  kop: string;
  tekst: string;
}
export interface Stap {
  titel: string;
  tekst: string;
}
export interface Vraag {
  q: string;
  a: string;
}
export interface Rekenvoorbeeld {
  uren: number;
  uurtariefCents: number;
  zekerflexTotaalCents: number;
  concurrentTotaalCents: number;
  verschilCents: number;
  verschilPerUurCents: number;
}
export interface AlternatiefPagina {
  sleutel: AlternatiefSleutel;
  pad: string;
  naam: string;
  /** de titel zonder het merk erachter (de layout zet " · ZekerFlex" erachter: samen hooguit 60 tekens) */
  titel: string;
  beschrijving: string;
  zoektermen: string[];
  h1: string;
  intro: string;
  kort: Kaart[];
  tabelTitel: string;
  tabel: TabelRij[];
  bronKop: string;
  bronnen: Bron[];
  voorbeeld: Rekenvoorbeeld;
  voorbeeldTekst: string;
  zekerflexPast: string[];
  concurrentKop: string;
  concurrentPast: string[];
  stappen: Stap[];
  faq: Vraag[];
  /** de andere vergelijking, voor de link onderaan */
  andere: { pad: string; naam: string };
}

// De feiten van de concurrenten, zoals hun eigen pagina's ze op STAND noemen (bedragen in centen, excl. btw).
export const TEMPER = {
  naam: "Temper",
  /** "Voor elk gewerkt uur betaal je € 4,90 gebruikskosten" (helpcentrum) en "€ 4,90 in the Netherlands" (prijspagina) */
  platformCents: 490,
  /** het laagste minimumtarief van een FreeFlexer ("Het laagste minimumtarief dat op Temper geldt is € 16,00 per uur") */
  minUurCents: 1600,
  /** "Total costs start from €20.90 per hour" (bedrijvenpagina): € 16,00 + € 4,90 */
  vanafCents: 2090,
} as const;

export const YOUNGONES = {
  naam: "YoungOnes",
  /** "Je betaalt bij YoungOnes alleen €4,75 platformkosten per gewerkt uur" (tarievenpagina), inclusief de verzekering */
  platformCents: 475,
  /** "Het minimum is €16,20" (helpcentrum) */
  minUurCents: 1620,
  /** "Voor een starttarief van €20,95 per uur" (tarievenpagina): € 16,20 + € 4,75 */
  vanafCents: 2095,
} as const;

/** Een bedrag in centen als tekst, in euro's met een komma. */
export function euro(cent: number): string {
  return `€ ${(cent / 100).toFixed(2).replace(".", ",")}`;
}

/** 2000 wordt "2.000" (zonder lookbehind: de tekst kan ook in een oudere browser landen). */
function duizendtal(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** De staffel uit lib/pricing/tiers.ts als zin, per trede met het aantal uren per maand. Het basisbedrag staat er niet in. */
export function staffelZin(): string {
  const delen = VOLUME_TIERS.slice(1).map((t) => `${euro(tierRateCents(t))} vanaf ${duizendtal(t.fromHours)} uur`);
  return `Bij meer uren per maand daalt dat: ${delen.join(", ")}.`;
}

/** Dezelfde zin als op /klus-plaatsen; hij staat er alleen als de vlag eerste-maand-gratis aan staat. */
export const GRATIS_MAAND_ZIN = "Je eerste maand betaal je geen platformkosten, vanaf je eerste dienst.";

// Een voorbeeld met alleen de platformkosten: dezelfde dienst, hetzelfde uurtarief van de werker.
const VOORBEELD_UREN = 8;
const VOORBEELD_UURTARIEF_CENTS = 1700;

export function rekenvoorbeeld(platformCents: number): Rekenvoorbeeld {
  const zf = VOORBEELD_UREN * (VOORBEELD_UURTARIEF_CENTS + BASE_FEE_PER_HOUR_CENTS);
  const ander = VOORBEELD_UREN * (VOORBEELD_UURTARIEF_CENTS + platformCents);
  return {
    uren: VOORBEELD_UREN,
    uurtariefCents: VOORBEELD_UURTARIEF_CENTS,
    zekerflexTotaalCents: zf,
    concurrentTotaalCents: ander,
    verschilCents: ander - zf,
    verschilPerUurCents: platformCents - BASE_FEE_PER_HOUR_CENTS,
  };
}

const ZF_KOSTEN_KORT = `${euro(BASE_FEE_PER_HOUR_CENTS)} per gewerkt uur`;
/** Het laagste bedrag van de staffel (vanaf 50.000 uur per maand). */
const ZF_LAAGSTE_CENTS = Math.min(...VOLUME_TIERS.map((t) => tierRateCents(t)));

function voorbeeldTekst(naam: string, platformCents: number, verzekeringInbegrepen: boolean): string {
  const v = rekenvoorbeeld(platformCents);
  const rekensom = (fee: number) => `${v.uren} × (${euro(v.uurtariefCents)} + ${euro(fee)})`;
  return (
    `Een voorbeeld met alleen de platformkosten: een dienst van ${v.uren} uur tegen ${euro(v.uurtariefCents)} per uur voor de werker. ` +
    `Bij ZekerFlex betaal je ${rekensom(BASE_FEE_PER_HOUR_CENTS)} = ${euro(v.zekerflexTotaalCents)}. ` +
    `Bij ${naam} is dat ${rekensom(platformCents)} = ${euro(v.concurrentTotaalCents)}. ` +
    `Het verschil is ${euro(v.verschilCents)} over de hele dienst (${euro(v.verschilPerUurCents)} per gewerkt uur), alle bedragen exclusief btw.` +
    (verzekeringInbegrepen ? ` Daar staat tegenover dat de verzekering van de werker bij ${naam} in de platformkosten zit.` : "")
  );
}

// Wat bij ZekerFlex hetzelfde blijft op beide pagina's.
const ZF_VERZEKERING =
  "Niet inbegrepen. ZekerFlex biedt op dit moment geen verzekering; een freelancer regelt zelf een aansprakelijkheidsverzekering (zie de gebruiksvoorwaarden).";
const ZF_ID =
  "Werkers laten hun identiteitsbewijs in de app controleren. Een dienst aannemen kan pas als die controle is goedgekeurd.";
const ZF_TALEN =
  "De app voor werkers en de omgeving voor bedrijven zijn er in 20 talen. Een deel van de vertalingen is machinaal gemaakt.";
const ZF_BETALING =
  "Via SEPA naar de eigen rekening van de werker. Wachten tot jij betaalt is gratis (de factuur van de werker staat 30 dagen open); eerder uitbetaald worden kost de werker 2% (binnen 3 werkdagen) of 4% (direct).";
const ZF_WIE_KIEST =
  "Jij. Je klus komt bij geverifieerde werkers in de buurt en jij kiest wie je inroostert.";
const ZF_NIEUW = "Nieuw platform: nog geen reviews van bedrijven.";

// De stappen om over te stappen zijn voor beide pagina's gelijk, op de eerste en laatste na.
function stappen(naam: string): Stap[] {
  return [
    {
      titel: "Stel je klus samen, zonder account",
      tekst: `Vul bij Klus plaatsen in wat je nodig hebt: functie, plaats, tijden, aantal mensen en uurtarief. Je ziet meteen wat het kost en, als het er genoeg zijn, hoeveel mensen met een ZekerFlex-profiel in de buurt wonen. Leg dat naast je kosten bij ${naam}.`,
    },
    {
      titel: "Maak een gratis account",
      tekst: "Vul je bedrijfsgegevens in en kies je vestiging. Een account is gratis, zonder abonnement.",
    },
    {
      titel: "Zet de klus online en kies wie komt",
      tekst: "Geverifieerde werkers in de buurt zien je klus en kunnen reageren. Jij kiest wie je inroostert.",
    },
    {
      titel: "Check in en keur de uren goed",
      tekst: "Werkers checken op locatie in met hun telefoon, bijvoorbeeld met een QR-code die je ophangt. Na de dienst keur je de uren met één klik goed.",
    },
    {
      titel: "De facturen komen vanzelf",
      tekst: `Na je goedkeuring maakt ZekerFlex de facturen automatisch aan, met de juiste btw. Begin je liefst klein? Plaats één klus naast je werk via ${naam} en vergelijk zelf.`,
    },
  ];
}

function temper(gratisMaand: boolean): AlternatiefPagina {
  const beschrijving =
    "Zoek je een alternatief voor Temper? Vergelijk kosten, werkwijze, verzekering, ID-controle en betaling van ZekerFlex en Temper. Stand 30 november 2026.";
  const gratis = gratisMaand ? ` ${GRATIS_MAAND_ZIN}` : "";
  return {
    sleutel: "temper",
    pad: "/temper-alternatief",
    naam: TEMPER.naam,
    titel: "Temper alternatief: kosten en verschillen",
    beschrijving,
    zoektermen: ["temper alternatief", "alternatief voor temper", "temper vergelijken", "flexwerk platform vergelijken", "freelancers inhuren"],
    h1: "Een alternatief voor Temper",
    intro:
      "Je zoekt een alternatief voor Temper, of je wilt eerst weten wat er bij een ander platform anders is. Op deze pagina zetten we ZekerFlex en Temper naast elkaar: kosten, werkwijze, verzekering, ID-controle en betaling. We gebruiken alleen wat Temper zelf op zijn openbare pagina's schrijft, met de bron erbij. ZekerFlex is een nieuw platform, en we zeggen eerlijk waar Temper beter bij past.",
    kort: [
      {
        kop: "Kosten",
        tekst: `ZekerFlex rekent ${ZF_KOSTEN_KORT}, Temper ${euro(TEMPER.platformCents)}. Bij Temper zit een verzekering voor de werker in die prijs, bij ZekerFlex niet.`,
      },
      {
        kop: "Werkwijze",
        tekst:
          "Bij beide kies je zelf wie er komt werken en betaal je alleen voor gewerkte uren. Temper heeft zelfstandigen en medewerkers met een tijdelijk contract; ZekerFlex freelancers en, via aangesloten bureaus, uitzendkrachten.",
      },
      {
        kop: "Eerlijk",
        tekst: "ZekerFlex is nieuw. We hebben nog geen reviews en een kleiner netwerk dan Temper, dat op zijn bedrijvenpagina meer dan 100.000 flexwerkers noemt.",
      },
    ],
    tabelTitel: "ZekerFlex en Temper op een rij",
    tabel: [
      {
        kop: "Platformkosten per gewerkt uur",
        zekerflex: `${ZF_KOSTEN_KORT}, alleen als er echt gewerkt is. ${staffelZin()}${gratis}`,
        concurrent: `${euro(TEMPER.platformCents)} per gewerkt uur, achteraf te betalen. Volumekorting is er op aanvraag, vanaf 4.000 gewerkte uren per maand.`,
      },
      {
        kop: "Totaal per uur",
        zekerflex: `Het uurtarief van de werker, dat je zelf kiest, plus ${euro(BASE_FEE_PER_HOUR_CENTS)}. Voor het uurtarief geldt een minimum.`,
        concurrent: `Het uurtarief van de werker plus ${euro(TEMPER.platformCents)}. Temper noemt zelf “vanaf ${euro(TEMPER.vanafCents)} per uur”: het laagste minimumtarief is ${euro(TEMPER.minUurCents)} en per functie verschilt het minimum (een zelfstandig kok bijvoorbeeld € 21,00).`,
      },
      {
        kop: "Werkwijze",
        zekerflex:
          "Freelance: werkers met een eigen KVK-inschrijving. Uitzend: via aangesloten uitzendbureaus, dat bureau is de werkgever. ZekerFlex is zelf geen uitzendbureau.",
        concurrent:
          "Freelance: zelfstandigen (FreeFlexers) met een overeenkomst van opdracht met jou. Daarnaast Temper Staff: medewerkers met een tijdelijk arbeidscontract bij Temper.",
      },
      {
        kop: "Wie kiest de werker?",
        zekerflex: ZF_WIE_KIEST,
        concurrent:
          "Jij. Werkers reageren op je shift en jij kiest op basis van beoordelingen, ervaring en andere gegevens. Werkers uit je flexpool kun je automatisch laten accepteren.",
      },
      {
        kop: "Verzekering van de werker",
        zekerflex: ZF_VERZEKERING,
        concurrent:
          "Inbegrepen: werkers zijn tijdens hun shift standaard verzekerd bij ongevallen en voor aansprakelijkheid. Na meer dan 10 shifts kunnen ze ook een arbeidsongeschiktheidsverzekering krijgen.",
      },
      {
        kop: "ID-controle",
        zekerflex: ZF_ID,
        concurrent:
          "Bij registratie controleert Temper het document op geldigheid en echtheid, met een biometrische controle erbij. Als opdrachtgever vraag je bij aankomst zelf naar het identiteitsbewijs.",
      },
      {
        kop: "Talen",
        zekerflex: ZF_TALEN,
        concurrent:
          "De website is er in het Nederlands en Engels, het helpcentrum ook in het Frans. In welke talen de werkers-app er is, staat niet op de pagina's die we bekeken.",
      },
      {
        kop: "Betaling aan werkers",
        zekerflex: ZF_BETALING,
        concurrent:
          "Werkers wachten gratis tot jij betaalt, of kiezen voor DirectPay: direct uitbetaald nadat jij de checkout van de shift hebt geaccepteerd. Daarvoor brengt de facturatiepartner Finqle 2,9% in rekening bij de werker.",
      },
      {
        kop: "Facturen voor jou",
        zekerflex: "Twee facturen, automatisch gemaakt na je goedkeuring van de uren: die van de werker (binnen 30 dagen) en die van ZekerFlex (binnen 14 dagen).",
        concurrent: "Automatische facturatie hoort bij de gebruikskosten. Je krijgt een verzamelfactuur met meerdere werkers en de gebruikskosten erop.",
      },
      {
        kop: "Beoordelingen van werkers",
        zekerflex: ZF_NIEUW,
        concurrent: "Beoordelingen en statistieken per werker, die je bij het kiezen ziet.",
      },
    ],
    bronKop: BRON_KOP,
    bronnen: [
      { label: "Temper: prijzen voor bedrijven", href: "https://go.temper.works/en-nl/business/pricing" },
      { label: "Temper: voor bedrijven", href: "https://go.temper.works/en-nl/business" },
      { label: "Temper: functies", href: "https://go.temper.works/en-nl/business/features" },
      { label: "Temper Staff", href: "https://go.temper.works/en-nl/business/temper-staff/direct-sign-up" },
      { label: "Helpcentrum: voor opdrachtgevers, zo werkt Temper", href: "https://help.temper.works/nl/articles/4592679-voor-opdrachtgevers-zo-werkt-temper" },
      { label: "Helpcentrum: ID-controle", href: "https://help.temper.works/en/articles/5626597-how-do-i-know-if-the-freeflexer-has-a-valid-id" },
    ],
    voorbeeld: rekenvoorbeeld(TEMPER.platformCents),
    voorbeeldTekst: voorbeeldTekst(TEMPER.naam, TEMPER.platformCents, true),
    zekerflexPast: [
      `Je wilt lagere platformkosten: ${ZF_KOSTEN_KORT}, dalend tot ${euro(ZF_LAAGSTE_CENTS)} bij heel veel uren.`,
      "Je wilt vooraf zien wat een klus kost. Op Klus plaatsen stel je hem zonder account samen en zie je direct de kosten.",
      "Je wilt dat werkers hun identiteitsbewijs in de app hebben laten controleren voordat ze een dienst kunnen aannemen.",
      "Je werkt met een eigen uitzendbureau dat zich kan aansluiten: het bureau zet zijn diensten onder zijn eigen naam in de app en blijft zelf de werkgever van de uitzendkracht.",
      "Je werkers willen de app in hun eigen taal gebruiken: de app is er in 20 talen.",
      "Je hebt meer dan één vestiging. Je zet al je locaties in één account en geeft een collega per locatie toegang.",
    ],
    concurrentKop: "Voor wie past Temper beter",
    concurrentPast: [
      "Je wilt kiezen uit een groot, gevestigd netwerk. Temper noemt op zijn bedrijvenpagina meer dan 100.000 flexwerkers, freelance of in dienst, en toont beoordelingen en statistieken per werker. ZekerFlex is nieuw en heeft nog geen reviews.",
      "Je wilt dat de verzekering van de werker in de prijs zit. Bij Temper zijn werkers tijdens hun shift standaard verzekerd; bij ZekerFlex regelt een freelancer dat zelf.",
      "Je wilt ook medewerkers met een tijdelijk arbeidscontract bij Temper zelf (Temper Staff). Bij ZekerFlex plaats je als bedrijf freelance-diensten; uitzendkrachten komen van aangesloten uitzendbureaus.",
      "Je wilt koppelingen met je planningssysteem of een flexpool van vaste werkers. Temper noemt API-koppelingen en flexpools met automatisch accepteren.",
    ],
    stappen: stappen(TEMPER.naam),
    faq: [
      {
        q: "Wat kost ZekerFlex vergeleken met Temper?",
        a: `Bij ZekerFlex betaal je het uurtarief van de werker plus ${ZF_KOSTEN_KORT}, alleen als er echt gewerkt is. Bij Temper is dat het uurtarief plus ${euro(TEMPER.platformCents)}. Het verschil is ${euro(TEMPER.platformCents - BASE_FEE_PER_HOUR_CENTS)} per gewerkt uur, exclusief btw. Let op: bij Temper zit een verzekering voor de werker in de platformkosten, bij ZekerFlex niet.${gratis}`,
      },
      {
        q: "Is ZekerFlex een uitzendbureau, of werkt het met zelfstandigen?",
        a: "ZekerFlex is zelf geen uitzendbureau. Freelancers werken met hun eigen KVK-inschrijving. Uitzendkrachten werken via een aangesloten uitzendbureau, dat zelf de werkgever is en contract en loon regelt. Temper werkt met zelfstandigen (FreeFlexers) en heeft daarnaast medewerkers met een tijdelijk contract bij Temper zelf (Temper Staff).",
      },
      {
        q: "Ben ik verzekerd als er tijdens een dienst iets misgaat?",
        a: "ZekerFlex biedt op dit moment geen verzekering aan. Een freelancer regelt zelf een aansprakelijkheidsverzekering; vraag er gerust naar voordat de klus begint. Bij Temper zijn werkers tijdens hun shift standaard verzekerd bij ongevallen en voor aansprakelijkheid. Is dat voor jou doorslaggevend, dan past Temper op dit punt beter.",
      },
      {
        q: "Hoeveel werkers heeft ZekerFlex?",
        a: "ZekerFlex is nieuw en heeft een kleiner netwerk dan Temper, dat op zijn bedrijvenpagina meer dan 100.000 flexwerkers noemt. We hebben ook nog geen reviews van bedrijven. Op Klus plaatsen zie je anoniem hoeveel mensen met een ZekerFlex-profiel in jouw buurt wonen, zodra het er genoeg zijn.",
      },
      {
        q: "Hoe worden werkers betaald?",
        a: "Via SEPA naar de eigen rekening van de werker. Wachten tot jij betaalt is gratis; eerder uitbetaald worden kost de werker 2% (binnen 3 werkdagen) of 4% (direct). Bij Temper kunnen werkers kiezen voor DirectPay tegen 2,9%, of wachten tot jij betaalt.",
      },
      {
        q: "Kan ik ZekerFlex proberen naast Temper?",
        a: "Ja. Een klus samenstellen en een account maken zijn gratis en je zit nergens aan vast. Begin met één klus en vergelijk zelf. Lees ook de voorwaarden van het platform waar je nu mee werkt.",
      },
      {
        q: "Waar komen de gegevens over Temper vandaan?",
        a: `Van de openbare pagina's van Temper, bekeken op ${STAND}; de bronnen staan onder de vergelijking. Klopt er iets niet meer? Mail info@zekerflex.com, dan passen we het aan.`,
      },
    ],
    andere: { pad: "/youngones-alternatief", naam: "YoungOnes" },
  };
}

function youngones(gratisMaand: boolean): AlternatiefPagina {
  const beschrijving =
    "Zoek je een alternatief voor YoungOnes? Vergelijk kosten, freelance en uitzend, verzekering en betaling van ZekerFlex en YoungOnes. Stand 30 november 2026.";
  const gratis = gratisMaand ? ` ${GRATIS_MAAND_ZIN}` : "";
  return {
    sleutel: "youngones",
    pad: "/youngones-alternatief",
    naam: YOUNGONES.naam,
    titel: "YoungOnes alternatief: kosten en verschillen",
    beschrijving,
    zoektermen: ["youngones alternatief", "alternatief voor youngones", "youngones vergelijken", "flexwerk platform vergelijken", "freelancers inhuren"],
    h1: "Een alternatief voor YoungOnes",
    intro:
      "Je zoekt een alternatief voor YoungOnes, of je wilt weten wat een ander platform anders doet. Hier staan ZekerFlex en YoungOnes naast elkaar: kosten, freelance en uitzend, verzekering, ID-controle en betaling. Over YoungOnes gebruiken we alleen wat het bedrijf zelf op zijn openbare pagina's schrijft, met de bron erbij. ZekerFlex is nieuw, en we zeggen eerlijk waar YoungOnes beter bij past.",
    kort: [
      {
        kop: "Kosten",
        tekst: `ZekerFlex rekent ${ZF_KOSTEN_KORT}, YoungOnes ${euro(YOUNGONES.platformCents)}. Bij YoungOnes zit de verzekering van de werker in die prijs, bij ZekerFlex niet.`,
      },
      {
        kop: "Werkwijze",
        tekst:
          "Bij beide kies je zelf wie er komt werken en betaal je alleen voor gewerkte uren. Bij YoungOnes plaats je ook zelf een uitzendklus (contract bij YoungCapital); bij ZekerFlex plaatst een gewoon bedrijf freelance-diensten.",
      },
      {
        kop: "Eerlijk",
        tekst: "ZekerFlex is nieuw. We hebben nog geen reviews en een kleiner netwerk dan YoungOnes, dat in zijn helpcentrum meer dan 100.000 workers noemt.",
      },
    ],
    tabelTitel: "ZekerFlex en YoungOnes op een rij",
    tabel: [
      {
        kop: "Platformkosten per gewerkt uur",
        zekerflex: `${ZF_KOSTEN_KORT}, alleen als er echt gewerkt is. ${staffelZin()}${gratis}`,
        concurrent: `${euro(YOUNGONES.platformCents)} per gewerkt uur, inclusief de verzekering van de werker. Bij veel ingezette werkers is er staffelkorting; de percentages staan in hun tarieven-whitepaper.`,
      },
      {
        kop: "Totaal per uur",
        zekerflex: `Het uurtarief van de werker, dat je zelf kiest, plus ${euro(BASE_FEE_PER_HOUR_CENTS)}. Voor het uurtarief geldt een minimum.`,
        concurrent: `Het uurtarief van de werker, dat je zelf kiest, plus ${euro(YOUNGONES.platformCents)}. YoungOnes noemt zelf een starttarief van ${euro(YOUNGONES.vanafCents)} per uur: het minimum van ${euro(YOUNGONES.minUurCents)} plus de platformkosten.`,
      },
      {
        kop: "Freelance en uitzend",
        zekerflex:
          "Freelance: je plaatst zelf diensten voor werkers met een eigen KVK-inschrijving. Uitzend: via aangesloten uitzendbureaus, die hun eigen diensten plaatsen en zelf de werkgever zijn. ZekerFlex is zelf geen uitzendbureau.",
        concurrent:
          "Freelance: een overeenkomst van opdracht tussen jou en de worker. Uitzend: je plaatst een uitzendklus waarop alleen werkenden met een contract bij uitzendbureau YoungCapital reageren. Het uurtarief daarvoor staat niet openbaar; het wordt vooraf afgesproken en geldt 3 maanden.",
      },
      {
        kop: "Wie kiest de werker?",
        zekerflex: ZF_WIE_KIEST,
        concurrent: "Jij. Je kiest zelf, op basis van reviews, vaardigheden en motivatie van de workers die reageren.",
      },
      {
        kop: "Verzekering van de werker",
        zekerflex: ZF_VERZEKERING,
        concurrent: "Inbegrepen in de platformkosten: iedere worker op het platform is verzekerd tegen ongevallen en aansprakelijkheid.",
      },
      {
        kop: "ID-controle",
        zekerflex: ZF_ID,
        concurrent: "YoungOnes spreekt van geverifieerde workers. Hoe die controle werkt, staat niet openbaar op de pagina's die we bekeken.",
      },
      {
        kop: "Talen",
        zekerflex: ZF_TALEN,
        concurrent: "Het helpcentrum voor opdrachtgevers is er in het Nederlands en Engels. In welke talen de app er is, staat niet op de pagina's die we bekeken.",
      },
      {
        kop: "Betaling aan werkers",
        zekerflex: ZF_BETALING,
        concurrent:
          "De worker kiest: standaard gratis, nadat jij hebt betaald; binnen 3 werkdagen na jouw akkoord op de uren tegen 2,9% kosten voor de worker; of binnen één minuut na dat akkoord tegen 4,8%.",
      },
      {
        kop: "Facturen voor jou",
        zekerflex: "Twee facturen, automatisch gemaakt na je goedkeuring van de uren: die van de werker (binnen 30 dagen) en die van ZekerFlex (binnen 14 dagen).",
        concurrent: "YoungOnes regelt de facturen en de uitbetaling van de worker. Jij betaalt het openstaande bedrag binnen 14 dagen aan YoungOnes.",
      },
      {
        kop: "Beoordelingen van werkers",
        zekerflex: ZF_NIEUW,
        concurrent: "Beoordelingen, vaardigheden en het percentage zelf uitgevoerde klussen per worker, die je bij het kiezen ziet.",
      },
    ],
    bronKop: BRON_KOP,
    bronnen: [
      { label: "YoungOnes: tarieven freelancers", href: "https://youngones.com/nl/tarieven/" },
      { label: "YoungOnes: tarieven uitzendkrachten", href: "https://youngones.com/nl/tarieven-uitzendkrachten/" },
      { label: "YoungOnes: vind freelancers", href: "https://youngones.com/nl/vind-freelancers/" },
      { label: "YoungOnes: vind uitzendkrachten", href: "https://youngones.com/nl/vind-uitzendkrachten/" },
      { label: "Helpcentrum: wat zijn de tarieven?", href: "https://faq.nl.opdrachtgever.youngones.com/nl/support/solutions/articles/36000359900-wat-zijn-de-tarieven-" },
      { label: "Helpcentrum: hoe werkt YoungOnes?", href: "https://faq.nl.opdrachtgever.youngones.com/nl/support/solutions/articles/36000359870-hoe-werkt-youngones-" },
      { label: "Helpcentrum: waarom YoungOnes?", href: "https://faq.nl.opdrachtgever.youngones.com/nl/support/solutions/articles/36000359871-waarom-youngones-" },
      { label: "Helpcentrum: in welke regio's is YoungOnes actief?", href: "https://faq.nl.opdrachtgever.youngones.com/nl/support/solutions/articles/36000359857-in-welke-regio-s-is-youngones-actief-" },
      { label: "Helpcentrum: betalingsmogelijkheden voor workers", href: "https://faq.nl.opdrachtgever.youngones.com/nl/support/solutions/articles/36000359867-wat-zijn-de-betalingsmogelijkheden-voor-workers-" },
      { label: "Helpcentrum: de betalingstermijn", href: "https://faq.nl.opdrachtgever.youngones.com/nl/support/solutions/articles/36000359885--hoe-werkt-de-betalingstermijn-" },
    ],
    voorbeeld: rekenvoorbeeld(YOUNGONES.platformCents),
    voorbeeldTekst: voorbeeldTekst(YOUNGONES.naam, YOUNGONES.platformCents, true),
    zekerflexPast: [
      `Je wilt lagere platformkosten: ${ZF_KOSTEN_KORT}, dalend tot ${euro(ZF_LAAGSTE_CENTS)} bij heel veel uren.`,
      "Je wilt vooraf zien wat een klus kost. Op Klus plaatsen stel je hem zonder account samen en zie je direct de kosten.",
      "Je wilt dat werkers hun identiteitsbewijs in de app hebben laten controleren voordat ze een dienst kunnen aannemen.",
      "Je werkt met een eigen uitzendbureau dat zich kan aansluiten: het bureau zet zijn diensten onder zijn eigen naam in de app en blijft zelf de werkgever van de uitzendkracht.",
      "Je werkers willen de app in hun eigen taal gebruiken: de app is er in 20 talen.",
    ],
    concurrentKop: "Voor wie past YoungOnes beter",
    concurrentPast: [
      "Je wilt kiezen uit een groot netwerk. YoungOnes noemt in zijn helpcentrum meer dan 100.000 workers en toont reviews en gemaakte klussen per worker. ZekerFlex is nieuw en heeft nog geen reviews.",
      "Je wilt dat de verzekering van de werker in de prijs zit. Bij YoungOnes is iedere worker verzekerd tegen ongevallen en aansprakelijkheid; bij ZekerFlex regelt een freelancer dat zelf.",
      "Je wilt zelf een uitzendklus plaatsen. Bij YoungOnes kan dat, met een contract bij uitzendbureau YoungCapital. Bij ZekerFlex plaatst een gewoon bedrijf freelance-diensten; uitzenden loopt via aangesloten uitzendbureaus.",
      "Je wilt dat alles via één partij loopt. YoungOnes regelt de facturen en de uitbetaling van de worker, en jij betaalt binnen 14 dagen aan YoungOnes. Bij ZekerFlex krijg je twee facturen.",
    ],
    stappen: stappen(YOUNGONES.naam),
    faq: [
      {
        q: "Wat kost ZekerFlex vergeleken met YoungOnes?",
        a: `Bij ZekerFlex betaal je het uurtarief van de werker plus ${ZF_KOSTEN_KORT}, alleen als er echt gewerkt is. Bij YoungOnes is dat het uurtarief plus ${euro(YOUNGONES.platformCents)}. Het verschil is ${euro(YOUNGONES.platformCents - BASE_FEE_PER_HOUR_CENTS)} per gewerkt uur, exclusief btw. Let op: bij YoungOnes zit de verzekering van de werker in de platformkosten, bij ZekerFlex niet.${gratis}`,
      },
      {
        q: "Heeft ZekerFlex ook uitzendkrachten, zoals YoungOnes met YoungCapital?",
        a: "Ja, via aangesloten uitzendbureaus. Zij zetten hun diensten onder hun eigen naam in de app en zijn zelf de werkgever; ZekerFlex is zelf geen uitzendbureau. Anders dan bij YoungOnes plaats je als gewoon bedrijf dus geen uitzendklus, maar freelance-diensten. Wil je dat wel, dan past YoungOnes beter.",
      },
      {
        q: "Ben ik verzekerd als er tijdens een dienst iets misgaat?",
        a: "ZekerFlex biedt op dit moment geen verzekering aan. Een freelancer regelt zelf een aansprakelijkheidsverzekering; vraag er gerust naar voordat de klus begint. Bij YoungOnes zit een verzekering tegen ongevallen en aansprakelijkheid in de platformkosten. Is dat voor jou doorslaggevend, dan past YoungOnes op dit punt beter.",
      },
      {
        q: "Hoeveel werkers heeft ZekerFlex?",
        a: "ZekerFlex is nieuw en heeft een kleiner netwerk dan YoungOnes, dat in zijn helpcentrum meer dan 100.000 workers noemt. We hebben ook nog geen reviews van bedrijven. Op Klus plaatsen zie je anoniem hoeveel mensen met een ZekerFlex-profiel in jouw buurt wonen, zodra het er genoeg zijn.",
      },
      {
        q: "Hoe worden werkers betaald?",
        a: "Via SEPA naar de eigen rekening van de werker. Wachten tot jij betaalt is gratis; eerder uitbetaald worden kost de werker 2% (binnen 3 werkdagen) of 4% (direct). Bij YoungOnes kiest de worker tussen gratis wachten, 3 werkdagen (2,9%) en één minuut (4,8%).",
      },
      {
        q: "Kan ik ZekerFlex proberen naast YoungOnes?",
        a: "Ja. Een klus samenstellen en een account maken zijn gratis en je zit nergens aan vast. Begin met één klus en vergelijk zelf. Lees ook de voorwaarden van het platform waar je nu mee werkt.",
      },
      {
        q: "Waar komen de gegevens over YoungOnes vandaan?",
        a: `Van de openbare pagina's van YoungOnes, bekeken op ${STAND}; de bronnen staan onder de vergelijking. Wat niet openbaar is, zoals het uurtarief voor uitzendklussen, noemen we niet. Klopt er iets niet meer? Mail info@zekerflex.com, dan passen we het aan.`,
      },
    ],
    andere: { pad: "/temper-alternatief", naam: "Temper" },
  };
}

/** De volledige inhoud van een vergelijkingspagina. `gratisMaand`: de vlag eerste-maand-gratis staat aan (zoals /klus-plaatsen). */
export function alternatiefPagina(sleutel: AlternatiefSleutel, opties: { gratisMaand: boolean }): AlternatiefPagina {
  return sleutel === "temper" ? temper(opties.gratisMaand) : youngones(opties.gratisMaand);
}

/** Alle zichtbare tekst van een pagina als één string (voor de woordtelling en de woordenbewaker in de test). */
export function paginaTekst(p: AlternatiefPagina): string {
  return [
    p.titel,
    p.beschrijving,
    p.h1,
    p.intro,
    ...p.kort.flatMap((k) => [k.kop, k.tekst]),
    p.tabelTitel,
    ...p.tabel.flatMap((r) => [r.kop, r.zekerflex, r.concurrent]),
    p.bronKop,
    ...p.bronnen.map((b) => b.label),
    p.voorbeeldTekst,
    ...p.zekerflexPast,
    p.concurrentKop,
    ...p.concurrentPast,
    ...p.stappen.flatMap((s) => [s.titel, s.tekst]),
    ...p.faq.flatMap((f) => [f.q, f.a]),
  ].join("\n");
}
