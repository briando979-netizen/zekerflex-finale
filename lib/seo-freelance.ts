// ---------------------------------------------------------------------------
// Freelance werk voor werkers (10 dec 2026, opdracht eigenaar: "vindbaar op freelance, voor beide kanten").
// Search Console (90 dagen t/m 27 nov): /freelance-werk staat gemiddeld op plek 19,5, de stadspagina's op 22-37, en
// "freelance uitzendbureau", "freelance klussen" en "belasting freelancer" komen bijna op pagina 1. Wat er al was, blijft
// het adres: het overzicht /freelance-werk en /freelance-werk/<stad> krijgen hier hun inhoud, en /freelance-werk/<branche>
// komt erbij voor de branches waar zzp-werk echt voorkomt (FREELANCE_BRANCHES; de grens staat daar).
//
// Eerlijk, met de harde regels van de opdracht: bedragen alleen uit de code (het minimum per sector uit
// lib/zzp/tariefgrens.ts via zzpOndergrens, de KOR-grens uit lib/fiscal/kor.ts, de bonus uit lib/rewards/aanbrengbonus.ts),
// geen bank, voorschot of verzekering beloven (ZekerFlex sluit geen verzekeringen af), geen garantie op werk of inkomen,
// geen aantallen, en de tariefgrens wordt nooit genoemd: staat die schakelaar aan, dan tonen we geen minimum (MinimumStand
// "onbekend"). Belasting en de Wet DBA kort en feitelijk, met een verwijzing naar de Belastingdienst en de KVK.
// Werkerstekst: de bedrijvenkant staat in lib/seo-freelancer-inhuren.ts.
// Puur (geen JSX, geen database): de pagina's tekenen het, tests/seo-freelance.test.ts leest het.
// ---------------------------------------------------------------------------

import type { Metadata } from "next";
import { CITIES, RADIUS_KM, topSteden, type City } from "@/lib/seo-cities";
import { SECTORS, werkHubKop, type Sector } from "@/lib/seo-sectors";
import type { ShiftCategoryKey } from "@/lib/shifts/category";
import { zzpOndergrens } from "@/lib/zzp/tariefgrens";
import { KOR_GRENS_CENT } from "@/lib/fiscal/kor";
import { WERKER_FACTUUR_DAGEN } from "@/lib/claims/policy";
import { AANBRENGBONUS_CENTEN, DREMPEL_MINUTEN, bedragTekst } from "@/lib/rewards/aanbrengbonus";
import { canonical } from "@/lib/seo";
import { seoBeschrijving, seoTitel, TITEL_MAX } from "@/lib/seo-tekst";
import {
  aantalVraag,
  burenVraag,
  buurLabel,
  cijferBlok,
  dichtbij,
  getal,
  matenVoor,
  opsomming,
  per1000,
  stadCijfers,
  waardeVan,
  type CijferBlok,
  type Link,
  type Vraag,
} from "@/lib/seo-stad";
import { NEDERLAND_CIJFERS } from "@/lib/seo-stad-cijfers.generated";
import { UITZEND_WERKER, cijferTekst } from "@/lib/seo-stad-pagina";

export const FREELANCE_PAD = "/freelance-werk";

// ---- bedragen ---------------------------------------------------------------

const duizend = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ".");

/** 2250 → "€ 22,50"; 18000 → "€ 180,00" (met een punt bij duizenden). */
export function bedrag(cents: number): string {
  const c = Math.round(cents);
  return `€ ${duizend(Math.floor(c / 100))},${String(c % 100).padStart(2, "0")}`;
}

/** 2_000_000 → "€ 20.000" (hele euro's). */
export const rondBedrag = (cents: number): string => `€ ${duizend(Math.round(cents / 100))}`;

// ---- het minimum uurtarief van een zzp-klus ---------------------------------

/**
 * Welk minimum er nu voor een zzp-klus geldt, zoals lib/zzp/tariefgrens-server.ts het voor een nieuw bedrijf bepaalt:
 * - "sector": het minimum per sector staat aan (de tariefgrens uit): per branche het cao-loon maal de opslag;
 * - "basis": alleen het gewone minimum van het platform (env MIN_SHIFT_RATE_CENTS); sinds 26 dec 2026 geeft de server dit niet
 *   meer (die ondergrens is alleen tegen typfouten en noemen we niet);
 * - "onbekend": de tariefgrens staat aan, of er is geen minimum per sector. Dan noemen we geen bedrag: de grens noemen we nergens
 *   (opdracht), en zonder minimum per sector kiest het bedrijf het tarief zelf.
 */
export type MinimumStand = { soort: "sector" | "basis"; dag: string; basisCents: number } | { soort: "onbekend" };

/** Het minimum voor een zzp-klus in deze sector, of null als we het niet noemen. */
export function minimumVoor(stand: MinimumStand, categorie: ShiftCategoryKey): number | null {
  if (stand.soort === "onbekend") return null;
  return zzpOndergrens({
    aan: false,
    sectorAan: stand.soort === "sector",
    sector: categorie,
    viaUitzendbureau: false,
    belgisch: false,
    basisCents: stand.basisCents,
    dag: stand.dag,
  }).cents;
}

/** Wat de pagina's van buiten nodig hebben: het minimum en twee schakelaars (lib/seo-freelance-server.ts leest ze). */
export interface FreelanceStand {
  minimum: MinimumStand;
  /** de aanbrengbonus staat aan (lib/rewards/aanbrengbonus.ts) */
  bonus: boolean;
}

// ---- de branches ------------------------------------------------------------

export interface FreelanceBranche {
  /** sleutel uit lib/seo-sectors.ts */
  sector: string;
  /** /freelance-werk/<slug>; botst niet met een stad (test) */
  slug: string;
  /** de sector van een klus (lib/shifts/category.ts): voor het minimum en de open klussen */
  categorie: ShiftCategoryKey;
  /** alleen klussen met zo'n titel (bezorging valt in de klussen onder logistiek) */
  titelFilter?: RegExp;
  /** de korte naam in een opsomming: "horeca", "winkels", "bezorging" */
  kort: string;
  /** de naam in een zin: "in de horeca", "bij evenementen" */
  waar: string;
  /** de kop op de pagina (h1) */
  kop: string;
  /** de zoektitel zonder merk (met " | ZekerFlex" binnen TITEL_MAX) */
  titel: string;
  beschrijving: string;
  zoekwoorden: string[];
  intro: string;
  /** wat voor klussen er zijn */
  klussen: { titel: string; tekst: string }[];
  /** wat je nodig hebt en zelf regelt, eigen aan deze branche */
  eisen: string[];
  /** wanneer het werk er is */
  wanneer: string;
  /** het rekenvoorbeeld: een dienst van zoveel uur */
  voorbeeld: { uren: number; wat: string };
  vragen: Vraag[];
}

/**
 * De branches met een eigen freelancepagina: waar zelfstandigen op ZekerFlex echt klussen doen. Bewust niet:
 * administratie/kantoor en de autobranche (weinig zzp-werk; /kantoor-… en /autobranche-vacatures dekken het werk) en de
 * kinderopvang (wie er werkt moet per houder gekoppeld zijn in het Personenregister Kinderopvang; dat past bij vast
 * personeel of een uitzendbureau, niet bij losse zzp-klussen). Functie × stad krijgt geen freelancepagina: dat zou
 * dezelfde tekst zijn als /<branche>-vacatures/<stad>, dus de branchepagina linkt daarheen.
 */
export const FREELANCE_BRANCHES: readonly FreelanceBranche[] = [
  {
    sector: "horeca",
    slug: "horeca",
    kort: "horeca",
    categorie: "horeca",
    waar: "in de horeca",
    kop: "Freelance werk in de horeca",
    titel: "Freelance horeca: klussen voor zzp'ers",
    beschrijving: "Freelance in de horeca: bediening, bar, keuken en afwas, per dienst. Met het minimum per uur, wat je zelf regelt en open horecaklussen.",
    zoekwoorden: ["freelance horeca", "zzp horeca", "horeca freelancer", "freelance bediening", "freelance kok"],
    intro:
      "Horecazaken zoeken vooral losse handen voor drukke avonden, weekenden, feesten en het terrasseizoen. Als freelancer pak je die diensten zelf: in de bediening, achter de bar, in de keuken of aan de afwas.",
    klussen: [
      { titel: "Bediening en runnen", tekst: "Gasten ontvangen, bestellingen opnemen, uitserveren en afrekenen. Als runner breng je borden en glazen van de pass en de bar naar de juiste tafel." },
      { titel: "Bar", tekst: "Tappen, schenken en afrekenen in een café, een club of bij een feest. Alcohol schenk je alleen aan mensen van 18 jaar en ouder." },
      { titel: "Keuken en afwas", tekst: "Als zelfstandig kok of keukenhulp maak je gerechten volgens de kaart, of je houdt de spoelkeuken draaiende als het druk is." },
    ],
    eisen: [
      "In de keuken werk je volgens de hygiëneregels van de zaak.",
      "Als zelfstandige neem je vaak je eigen spullen mee, zoals werkschoenen of je messen. Wat de zaak verwacht, staat in de klus.",
      "Voor bediening met eigen tafels of werk in de keuken vraagt een zaak meestal ervaring; voor afwassen of runnen vaak niet.",
    ],
    wanneer: "Het meeste werk is er op vrijdag en zaterdag, rond de feestdagen en zodra het terras open kan.",
    voorbeeld: { uren: 6, wat: "een avonddienst in de bediening" },
    vragen: [
      {
        q: "Kan ik als freelancer in de horeca werken zonder ervaring?",
        a: "Dat hangt van de klus af. Afwassen, runnen of glazen ophalen kan vaak zonder ervaring; bij bediening met eigen tafels of in de keuken vraagt een zaak meestal wel ervaring. Dat staat in de klus, zodat je weet waar je aan begint.",
      },
      {
        q: "Werk ik in de horeca als zzp'er of via een uitzendbureau?",
        a: "Allebei kan. Met een KVK-nummer of een EU-btw-nummer neem je een klus aan als zzp'er. Zonder die twee werk je bij een uitzendklus via een aangesloten uitzendbureau, dat dan je werkgever is en je loon betaalt volgens zijn cao.",
      },
    ],
  },
  {
    sector: "logistiek",
    slug: "logistiek",
    kort: "logistiek",
    categorie: "logistiek",
    waar: "in de logistiek",
    kop: "Freelance werk in de logistiek",
    titel: "Freelance logistiek en magazijnwerk",
    beschrijving: "Freelance klussen in magazijnen en distributiecentra: orderpicken, inpakken, laden en lossen. Met het minimum per uur en wat je als zzp'er regelt.",
    zoekwoorden: ["freelance logistiek", "zzp magazijn", "freelance orderpicker", "magazijnwerk zzp", "freelance heftruckchauffeur"],
    intro:
      "Magazijnen en distributiecentra hebben pieken: een grote levering, de weken voor de feestdagen of een ploeg die uitvalt. Als freelancer vang je die op met diensten in orderpicken, inpakken, laden en lossen of op de heftruck.",
    klussen: [
      { titel: "Orderpicken en inpakken", tekst: "Producten uit de stellingen halen met een scanner of picklijst en bestellingen klaarmaken voor verzending. Tempo en nauwkeurigheid tellen allebei." },
      { titel: "Laden en lossen", tekst: "Vrachtwagens en containers lossen, pallets opbouwen en goederen controleren als ze binnenkomen. Fysiek werk, vaak vroeg in de ochtend." },
      { titel: "Heftruck en reachtruck", tekst: "Pallets verplaatsen en in de stelling zetten. Een bedrijf vraagt hiervoor vaak een heftruck- of reachtruckcertificaat." },
    ],
    eisen: [
      "Veiligheidsschoenen en werkkleding neem je als zelfstandige doorgaans zelf mee.",
      "Een certificaat als je op een heftruck of reachtruck rijdt; of het nodig is, staat bij de klus.",
      "Distributiecentra werken vaak in ploegen: vroeg, laat of 's nachts. De begin- en eindtijd zie je voordat je reageert.",
    ],
    wanneer: "Het drukst is het in de weken voor Sinterklaas en Kerst, rond acties van webwinkels en bij grote leveringen.",
    voorbeeld: { uren: 8, wat: "een dagdienst orderpicken" },
    vragen: [
      {
        q: "Heb ik een heftruckcertificaat nodig?",
        a: "Niet voor elke klus. Voor orderpicken en inpakken meestal niet. Wil je op een heftruck of reachtruck rijden, dan vraagt het bedrijf vaak een certificaat. Of het nodig is, staat bij de klus.",
      },
      {
        q: "Kan ik ook 's nachts in een magazijn werken?",
        a: "Ja, als een bedrijf nachtdiensten plaatst. Je ziet de begin- en eindtijd voordat je reageert en kiest zelf welke diensten je pakt.",
      },
    ],
  },
  {
    sector: "schoonmaak",
    slug: "schoonmaak",
    kort: "schoonmaak",
    categorie: "schoonmaak",
    waar: "in de schoonmaak",
    kop: "Freelance schoonmaakwerk",
    titel: "Freelance schoonmaakwerk voor zzp'ers",
    beschrijving: "Freelance schoonmaakklussen in kantoren, hotels, vakantieparken en na evenementen. Met het minimum per uur voor de schoonmaak en wat je zelf regelt.",
    zoekwoorden: ["freelance schoonmaak", "zzp schoonmaak", "schoonmaak opdrachten zzp", "freelance schoonmaker", "schoonmaakklussen"],
    intro:
      "Schoonmaakwerk is er het hele jaar, en vaak op tijden dat anderen niet werken: vroeg in de ochtend, 's avonds na sluitingstijd of op de wisseldagen van hotels en vakantieparken.",
    klussen: [
      { titel: "Kantoren en gebouwen", tekst: "Bureaus, vloeren, sanitair en keukens schoonmaken, meestal voor of na kantoortijd." },
      { titel: "Hotels en vakantieparken", tekst: "Kamers en huisjes klaarmaken voor nieuwe gasten: bedden opmaken, badkamers schoonmaken en aanvullen. Op een wisseldag moet alles binnen een paar uur klaar zijn." },
      { titel: "Na een evenement of verbouwing", tekst: "Een zaal, terrein of pand opruimen en schoonmaken als het feest of de bouw voorbij is." },
    ],
    eisen: [
      "Je werkt vaak alleen. Spreek vooraf af wat er klaar moet zijn, dan weet je wanneer je werk af is.",
      "Soms staan middelen en machines op de locatie klaar, soms neem je ze zelf mee. Dat staat in de klus.",
      "Werk je buiten openingstijd, dan krijg je soms een sleutel of toegangscode. Ga daar zorgvuldig mee om.",
    ],
    wanneer: "Bij kantoren vroeg in de ochtend en 's avonds; in hotels en vakantieparken vooral op de wisseldagen en in de schoolvakanties.",
    voorbeeld: { uren: 4, wat: "een avonddienst in een kantoor" },
    vragen: [
      {
        q: "Moet ik eigen schoonmaakmiddelen meenemen?",
        a: "Dat verschilt per klus. Soms staan middelen en machines op de locatie klaar, soms werk je met je eigen spullen. Wat het bedrijf verwacht, staat in de klus, zodat je het weet voordat je reageert.",
      },
      {
        q: "Kan ik schoonmaken naast een andere baan?",
        a: "Ja. Schoonmaakdiensten liggen vaak vroeg of laat op de dag, dus ze zijn goed te combineren met werk of studie overdag. Wat je als zzp'er verdient, komt voor de belasting bovenop je loon.",
      },
    ],
  },
  {
    sector: "evenementen",
    slug: "evenementen",
    kort: "evenementen",
    categorie: "evenement",
    waar: "bij evenementen",
    kop: "Freelance werk bij evenementen",
    titel: "Freelance evenementenwerk: crew en hosts",
    beschrijving: "Freelance klussen bij festivals, beurzen en concerten: opbouw, afbouw, bar, garderobe en hosting. Met het minimum per uur en wat je zelf regelt.",
    zoekwoorden: ["freelance evenementen", "zzp evenementen", "freelance crew", "festival werk zzp", "freelance host"],
    intro:
      "Festivals, beurzen, concerten en bedrijfsfeesten draaien op mensen die een paar dagen meedraaien. Als freelancer werk je in de opbouw en afbouw, achter de bar, bij de garderobe of als host.",
    klussen: [
      { titel: "Opbouw en afbouw", tekst: "Podia, hekken, tenten en stands neerzetten en na afloop weer afbreken. Vaak lange dagen, buiten en in elk weer." },
      { titel: "Bar en catering", tekst: "Drankjes schenken, munten aannemen of meehelpen in een foodtruck tijdens het evenement." },
      { titel: "Host, garderobe en ingang", tekst: "Bezoekers ontvangen en de weg wijzen, jassen aannemen of polsbandjes scannen bij de ingang." },
    ],
    eisen: [
      "Je werkt waar het evenement is: soms ver weg en tot diep in de nacht. Reisafstand en eindtijd staan bij de klus.",
      "Bij opbouw en afbouw horen veiligheidsschoenen en werkhandschoenen; neem ze zelf mee als de klus erom vraagt.",
      "Fouilleren en toegangscontrole zijn beveiligingswerk, met een eigen diploma. Daarvoor is er freelance werk in de beveiliging.",
    ],
    wanneer: "De meeste festivals zijn van april tot en met september, in de weekenden; beurzen en bedrijfsfeesten ook in het najaar en de winter.",
    voorbeeld: { uren: 10, wat: "een opbouwdag op een festivalterrein" },
    vragen: [
      {
        q: "Hoe lang duurt een klus bij een evenement?",
        a: "Van één avond tot een heel weekend. Bij een festival kun je ook meerdere dagen achter elkaar werken, bijvoorbeeld bij de opbouw. Elke dienst staat los, met de begin- en eindtijd, en je kiest zelf welke je pakt.",
      },
      {
        q: "Mag ik bij een evenement ook de toegang controleren?",
        a: "Kaarten scannen en mensen de weg wijzen mag iedereen. Fouilleren en toegangscontrole als beveiliger is beveiligingswerk: daarvoor heb je een diploma en toestemming van de politie nodig.",
      },
    ],
  },
  {
    sector: "retail",
    slug: "retail",
    kort: "winkels",
    categorie: "retail",
    waar: "in de retail",
    kop: "Freelance werk in winkels en retail",
    titel: "Freelance werk in winkels en retail",
    beschrijving: "Freelance klussen in winkels en supermarkten: vakken vullen, kassa, inventarisatie en een winkel ombouwen. Met het minimum per uur en wat je zelf regelt.",
    zoekwoorden: ["freelance retail", "zzp winkel", "freelance vakkenvuller", "inventarisatie zzp", "freelance winkelmedewerker"],
    intro:
      "Winkels hebben extra mensen nodig op koopavonden, in de uitverkoop, bij een inventarisatie of een verbouwing. Als freelancer werk je dan een dienst mee op de winkelvloer, aan de kassa of in het magazijn achter de winkel.",
    klussen: [
      { titel: "Vakken vullen en spiegelen", tekst: "Nieuwe voorraad in de schappen zetten, de voorkant netjes maken en houdbaarheidsdata controleren, vaak voor of na openingstijd." },
      { titel: "Kassa en klanten", tekst: "Afrekenen, klanten helpen en de winkel netjes houden op drukke dagen." },
      { titel: "Inventarisatie en ombouw", tekst: "Voorraad tellen met een handscanner of een winkel omzetten naar een nieuwe indeling, meestal als de winkel dicht is." },
    ],
    eisen: [
      "Voor kassawerk vraagt een winkel soms ervaring met een kassasysteem; dat staat in de klus.",
      "Wat je aantrekt, staat in de klus: vaak donkere kleding, soms een shirt van de winkel.",
      "Bij een inventarisatie tel je in een team, volgens een vaste route en vaak in de avond.",
    ],
    wanneer: "Rond de feestdagen, in de uitverkoop van januari en juli, en bij een verbouwing of inventarisatie.",
    voorbeeld: { uren: 5, wat: "een avond inventariseren" },
    vragen: [
      {
        q: "Wat doe ik bij een inventarisatie?",
        a: "Je telt de voorraad van een winkel of magazijn, meestal met een handscanner, in een team en volgens een vaste route. Het is nauwkeurig werk en gebeurt vaak buiten openingstijd. Of ervaring nodig is, staat in de klus.",
      },
      {
        q: "Kan ik als freelancer in een supermarkt werken?",
        a: "Ja, als de supermarkt een klus voor zelfstandigen plaatst. Zonder KVK kan het bij een uitzendklus via een aangesloten uitzendbureau; dat bureau is dan je werkgever.",
      },
    ],
  },
  {
    sector: "promotie",
    slug: "promotie",
    kort: "promotie",
    categorie: "promotie",
    waar: "in de promotie",
    kop: "Freelance promotiewerk",
    titel: "Freelance promotiewerk en sampling",
    beschrijving: "Freelance als promotor: sampling, proeverijen, flyeren en promotie op beurzen en in winkels. Met het minimum per uur en wat je als zzp'er regelt.",
    zoekwoorden: ["freelance promotiewerk", "zzp promotor", "freelance sampling", "promotiewerk bijverdienen", "freelance promoter"],
    intro:
      "Merken en winkels zoeken promotors voor een dag of een weekend: samples uitdelen, een proeverij in de supermarkt, flyeren in de stad of een stand op een beurs. Je werkt vaak alleen of in een klein team, met mensen om je heen.",
    klussen: [
      { titel: "Sampling en proeverijen", tekst: "Een product laten proeven of uitdelen in een winkel, op een station of bij een evenement, en uitleggen wat het is." },
      { titel: "Flyeren en straatpromotie", tekst: "Folders of samples uitdelen op een drukke plek. Of dat op een plek mag, bepaalt de gemeente; daar zorgt het bedrijf voor." },
      { titel: "Beurzen en winkelpromotie", tekst: "Bezoekers aanspreken op een stand of in een winkel en een product laten zien." },
    ],
    eisen: [
      "Je spreekt de hele dag mensen aan. Een open houding helpt, en soms vraagt een klus ook Engels.",
      "Soms krijg je kleding van het merk; wat je zelf meeneemt, staat in de klus.",
    ],
    wanneer: "Vooral van donderdag tot en met zaterdag, rond productlanceringen en tijdens beurzen en evenementen.",
    voorbeeld: { uren: 6, wat: "een zaterdag sampling in een supermarkt" },
    vragen: [
      {
        q: "Wat is sampling?",
        a: "Bij sampling deel je proefmonsters van een product uit, zoals een drankje, een snack of een verzorgingsproduct, en vertel je er kort iets over. Het gebeurt in winkels, op stations en bij evenementen, meestal een paar uur of een dag achter elkaar.",
      },
      {
        q: "Krijg ik betaald per uur of per verkoop?",
        a: "Op ZekerFlex werk je voor een uurtarief: je krijgt betaald voor de gewerkte uren die het bedrijf goedkeurt. Het tarief staat bij de klus.",
      },
    ],
  },
  {
    sector: "bezorging",
    slug: "koerier-en-bezorging",
    kort: "bezorging",
    categorie: "logistiek",
    titelFilter: /bezorg|koerier|chauffeur|pakket|rijder/i,
    waar: "als koerier of bezorger",
    kop: "Freelance koerier, bezorger of chauffeur",
    titel: "Freelance koerier, bezorger of chauffeur",
    beschrijving: "Freelance bezorgen als koerier of chauffeur: pakketten, maaltijden en ritten. Welk rijbewijs je nodig hebt en wat je als zzp'er zelf regelt.",
    zoekwoorden: ["freelance koerier", "zzp bezorger", "freelance chauffeur", "pakketbezorger zzp", "freelance bezorgen"],
    intro:
      "Pakketten, boodschappen en maaltijden moeten elke dag de deur uit, en drukke dagen vragen extra rijders. Als freelance bezorger of koerier rijd je ritten met een bestelbus, een auto, een scooter of een fiets, van één dag tot een hele drukke periode.",
    klussen: [
      { titel: "Pakketbezorging", tekst: "Een route met pakketten langs huizen en bedrijven, meestal met een bestelbus. Het werk begint met laden in het depot." },
      { titel: "Maaltijden en boodschappen", tekst: "Bestellingen van een restaurant of winkel naar de klant brengen, op de fiets, de scooter of met de auto, vooral rond etenstijd." },
      { titel: "Chauffeur en ritten", tekst: "Een vaste rit rijden, goederen ophalen of een bus naar een andere locatie brengen." },
    ],
    eisen: [
      "Een rijbewijs dat past bij het voertuig: B voor een bestelbus tot 3.500 kilo, C voor een vrachtwagen.",
      "Rijd je met je eigen vervoer, dan zorg je zelf dat je verzekering ook werkritten dekt; vraag het je verzekeraar. ZekerFlex sluit geen verzekeringen af.",
      "Rijd je in een bus van het bedrijf, vraag dan vooraf hoe schade geregeld is.",
    ],
    wanneer: "Het drukst is het in november en december, rond feestdagen en bij acties van webwinkels; maaltijden vooral rond etenstijd.",
    voorbeeld: { uren: 8, wat: "een dag pakketten bezorgen" },
    vragen: [
      {
        q: "Welk rijbewijs heb ik nodig om te bezorgen?",
        a: "Voor een bestelbus tot 3.500 kilo is rijbewijs B genoeg. Voor een vrachtwagen heb je rijbewijs C nodig, en wie daar beroepsmatig mee rijdt ook de vakbekwaamheid (code 95). Op de fiets heb je geen rijbewijs nodig; voor een scooter wel (AM, of B).",
      },
      {
        q: "Kan ik met mijn eigen auto bezorgen?",
        a: "Als de klus dat toelaat, ja. Brandstof en slijtage zijn dan voor jou: tel die mee als je kijkt of een uurtarief de moeite waard is. Je zorgt zelf dat je verzekering zakelijk gebruik dekt.",
      },
    ],
  },
  {
    sector: "productie",
    slug: "productie",
    kort: "productie",
    categorie: "productie",
    waar: "in de productie",
    kop: "Freelance werk in de productie",
    titel: "Freelance productiewerk in fabrieken",
    beschrijving: "Freelance klussen in de productie: inpakken, lijnwerk, machines bedienen en kwaliteitscontrole. Met het minimum per uur en wat je als zzp'er regelt.",
    zoekwoorden: ["freelance productie", "zzp productiewerk", "freelance productiemedewerker", "inpakwerk zzp", "freelance operator"],
    intro:
      "Fabrieken en productiebedrijven draaien vaak in ploegen en hebben extra mensen nodig bij grote orders, een seizoenspiek of uitval. Als freelancer werk je aan de lijn, bij de inpak of aan een machine.",
    klussen: [
      { titel: "Inpakken en lijnwerk", tekst: "Producten inpakken, etiketteren of sorteren aan een productielijn. Eenvoudig werk, maar het tempo ligt vast." },
      { titel: "Machine bedienen", tekst: "Een machine instellen, bijvullen en in de gaten houden, en ingrijpen bij een storing. Vaak met een korte instructie op de werkvloer." },
      { titel: "Kwaliteitscontrole", tekst: "Producten steekproefsgewijs controleren en afwijkingen melden voordat ze de fabriek uitgaan." },
    ],
    eisen: [
      "In de voedingsindustrie gelden strenge hygiëneregels, zoals een haarnet, schone kleding en geen sieraden.",
      "Veiligheidsschoenen en soms gehoorbescherming; de veiligheidsinstructies van de werkvloer volg je altijd.",
      "Ploegendiensten: vroeg, laat of 's nachts. De tijden staan bij de klus.",
    ],
    wanneer: "Pieken rond de feestdagen, in het oogstseizoen bij voedselverwerkers en bij grote orders.",
    voorbeeld: { uren: 8, wat: "een ochtenddienst aan de inpaklijn" },
    vragen: [
      {
        q: "Heb ik ervaring nodig voor productiewerk?",
        a: "Voor inpakken en lijnwerk vaak niet: je krijgt uitleg op de werkvloer. Voor het bedienen of instellen van een machine vraagt een bedrijf meestal wel ervaring. Dat staat in de klus.",
      },
      {
        q: "Past productiewerk bij werken als zzp'er?",
        a: "Dat hangt af van hoe het werk gaat. Werk je precies zoals de vaste mensen, in hun rooster en onder dezelfde leiding, dan lijkt het meer op loondienst. Dan past een uitzendklus via een aangesloten uitzendbureau beter. Bij twijfel lees je bij de Belastingdienst wat telt.",
      },
    ],
  },
  {
    sector: "bouw",
    slug: "bouw-en-techniek",
    kort: "bouw",
    categorie: "bouw",
    waar: "in de bouw en techniek",
    kop: "Freelance werk in de bouw en techniek",
    titel: "Freelance bouw en techniek: zzp-klussen",
    beschrijving: "Freelance klussen in de bouw en techniek: opperman, sloop, schilderwerk, montage en installatie. Met het minimum per uur en wat je als zzp'er regelt.",
    zoekwoorden: ["freelance bouw", "zzp bouw opdrachten", "freelance opperman", "zzp klussen bouw", "freelance monteur"],
    intro:
      "In de bouw werken veel zelfstandigen. Bouwbedrijven en installateurs zoeken losse handen voor een klus van een dag tot een paar weken: als opperman, bij de sloop, voor schilderwerk, montage of installatie.",
    klussen: [
      { titel: "Opperman en bouwplaats", tekst: "Materiaal aanvoeren, de bouwplaats schoon en veilig houden en vakmensen helpen." },
      { titel: "Sloop en strippen", tekst: "Een pand leeghalen of binnenwanden en plafonds slopen voordat de verbouwing begint." },
      { titel: "Schilderen, montage en installatie", tekst: "Vakwerk voor wie het kan: schilderen, kozijnen of keukens monteren, elektra of leidingen aanleggen." },
    ],
    eisen: [
      "Op veel bouwplaatsen vraagt de opdrachtgever een VCA-diploma.",
      "Eigen gereedschap, een helm en veiligheidsschoenen neem je als zelfstandige meestal zelf mee.",
      "Werk je aan elektra of gas, dan horen daar vakdiploma's bij; de klus noemt wat er nodig is.",
    ],
    wanneer: "Het hele jaar, met meer buitenwerk in het voorjaar en de zomer. Op de bouw begin je vaak vroeg, rond zeven uur.",
    voorbeeld: { uren: 8, wat: "een dag als opperman" },
    vragen: [
      {
        q: "Heb ik een VCA-diploma nodig?",
        a: "Het is geen wettelijke eis, maar veel bouwbedrijven vragen het voor iedereen op hun bouwplaats. Er zijn twee niveaus: VCA Basis voor wie uitvoert, VCA VOL voor wie ook leiding geeft. Of het nodig is, staat in de klus.",
      },
      {
        q: "Werk ik als zzp'er in de bouw met eigen gereedschap?",
        a: "Meestal wel: eigen gereedschap, eigen vervoer en een eigen uurtarief passen bij werken als zelfstandige. Een aansprakelijkheidsverzekering regel je zelf; ZekerFlex sluit geen verzekeringen af.",
      },
    ],
  },
  {
    sector: "agrarisch",
    slug: "tuinbouw-en-groen",
    kort: "tuinbouw en groen",
    categorie: "agrarisch",
    waar: "in de tuinbouw en het groen",
    kop: "Freelance werk in de tuinbouw en het groen",
    titel: "Freelance tuinbouw, oogst en groenwerk",
    beschrijving: "Freelance klussen in kassen, op het land en in het groen: oogsten, oppotten, snoeien en hovenierswerk. Met het minimum per uur en wat je zelf regelt.",
    zoekwoorden: ["freelance tuinbouw", "zzp hovenier", "freelance groenvoorziening", "oogstwerk zzp", "freelance kaswerk"],
    intro:
      "Kwekerijen, telers en hoveniers hebben vooral werk als het seizoen piekt: de oogst, het oppotten in het voorjaar of het snoeien in de herfst. Als freelancer werk je dan een paar dagen of weken mee, binnen in de kas of buiten.",
    klussen: [
      { titel: "Oogsten en sorteren", tekst: "Groente, fruit of bloemen plukken, sorteren en inpakken, in de kas of op het land." },
      { titel: "Kaswerk", tekst: "Planten oppotten, verplaatsen, toppen of opbinden. Het is warm in de kas, ook in het voorjaar." },
      { titel: "Hovenier en groenonderhoud", tekst: "Snoeien, maaien, schoffelen en tuinen aanleggen voor een hoveniersbedrijf of een gemeente." },
    ],
    eisen: [
      "Je werkt fysiek, vaak gebukt of lang staand, binnen in de warmte of buiten in kou en regen.",
      "Werkkleding en stevige schoenen neem je zelf mee; handschoenen soms ook.",
      "Met een bosmaaier of kettingzaag werk je alleen als je dat kunt en de klus erom vraagt.",
    ],
    wanneer: "Het voorjaar en de zomer zijn het drukst; voor bollen en snoeiwerk ook het najaar. In kassen gaat het werk het hele jaar door.",
    voorbeeld: { uren: 7, wat: "een dag oogsten in de kas" },
    vragen: [
      {
        q: "Kan ik zonder ervaring in de kas werken?",
        a: "Vaak wel: oogsten, sorteren en inpakken leer je op de werkvloer. Voor hovenierswerk met machines vraagt een bedrijf meestal ervaring. Je ziet het in de klus voordat je reageert.",
      },
      {
        q: "Is er in de winter ook werk in het groen?",
        a: "Minder dan in het seizoen. In kassen gaat het werk het hele jaar door, buiten vooral van het voorjaar tot de herfst. Met een account krijg je een melding als er werk bij jou in de buurt komt.",
      },
    ],
  },
  {
    sector: "zorg",
    slug: "zorg",
    kort: "zorg",
    categorie: "zorg",
    waar: "in de zorg",
    kop: "Freelance werk in de zorg",
    titel: "Freelance zorgwerk: hulp en begeleiding",
    beschrijving: "Freelance zorgklussen zonder voorbehouden handelingen: huishoudelijke hulp, zorghulp, gastvrouw en activiteitenbegeleiding. Wat je nodig hebt en regelt.",
    zoekwoorden: ["freelance zorg", "zzp zorg opdrachten", "freelance zorghulp", "zzp huishoudelijke hulp", "freelance activiteitenbegeleider"],
    intro:
      "Op ZekerFlex staan zorgklussen zonder medische handelingen: helpen in de huishouding, ondersteunen bij eten en aankleden, gastvrouw of gastheer zijn, of activiteiten begeleiden. Verpleegkundig werk met voorbehouden handelingen hoort hier niet bij.",
    klussen: [
      { titel: "Huishoudelijke hulp", tekst: "Schoonmaken en opruimen bij cliënten thuis of in een woongroep." },
      { titel: "Zorghulp", tekst: "Bewoners helpen bij eten, drinken en aankleden, zonder medische handelingen." },
      { titel: "Gastvrouw en activiteiten", tekst: "Bezoekers ontvangen, koffie schenken of een activiteit begeleiden in een verpleeghuis of bij dagbesteding." },
    ],
    eisen: [
      "Vraagt de opdrachtgever een VOG, dan staat dat in de klus.",
      "Voorbehouden handelingen, zoals injecteren of katheteriseren, mag volgens de Wet BIG alleen een bevoegde zorgverlener doen. Die klussen staan niet op ZekerFlex.",
      "Je werkt met mensen die kwetsbaar zijn: rust, geduld en duidelijk Nederlands spreken horen erbij.",
    ],
    wanneer: "Zorg gaat dag en nacht door: diensten in de ochtend, de avond en het weekend, en rond vakanties als vaste krachten vrij zijn.",
    voorbeeld: { uren: 4, wat: "een ochtend huishoudelijke hulp" },
    vragen: [
      {
        q: "Heb ik een VOG nodig voor zorgwerk?",
        a: "Dat hangt af van de opdrachtgever en het soort zorg. Voor sommige instellingen is een VOG verplicht; andere moeten op een andere manier nagaan of je geschikt bent. Vraagt de opdrachtgever een VOG, dan staat dat in de klus.",
      },
      {
        q: "Mag ik als zzp'er in de zorg werken?",
        a: "Ja, als je echt zelfstandig werkt. Werk je mee in een vast team, in het rooster en onder leiding van de instelling, dan lijkt het eerder op loondienst. Dan past een uitzendklus via een aangesloten uitzendbureau beter. Bij twijfel lees je bij de Belastingdienst wat telt.",
      },
    ],
  },
  {
    sector: "beveiliging",
    slug: "beveiliging",
    kort: "beveiliging",
    categorie: "beveiliging",
    waar: "in de beveiliging",
    kop: "Freelance werk in de beveiliging",
    titel: "Freelance beveiliger: klussen voor zzp'ers",
    beschrijving: "Freelance als beveiliger, horecaportier of event security: welk diploma en welke toestemming je nodig hebt, en hoe je klussen vindt als zzp'er.",
    zoekwoorden: ["freelance beveiliger", "zzp beveiliging", "zzp beveiliger worden", "freelance event security", "freelance horecaportier"],
    intro:
      "Beveiligingswerk is aan strenge regels gebonden. Als zelfstandige beveiliger doe je klussen bij evenementen, in winkels of bij gebouwen, maar alleen met het juiste diploma, toestemming van de politie en een vergunning.",
    klussen: [
      { titel: "Gebouwen en winkels", tekst: "Een gebouw, terrein of winkel bewaken, rondes lopen en controleren wie er binnenkomt." },
      { titel: "Evenementen", tekst: "Toegangscontrole, fouilleren en toezicht op festivals, concerten en wedstrijden." },
      { titel: "Horecaportier", tekst: "Gasten ontvangen bij de deur en de rust bewaren in en rond een zaak." },
    ],
    eisen: [
      "Het diploma Beveiliger of Horecaportier, of voor alleen evenementen het certificaat Event Security Officer.",
      "Toestemming van de politie na een screening, met een legitimatiebewijs dat je tijdens het werk bij je draagt.",
      "Een eigen vergunning van Justis als zelfstandige, of je werkt onder een beveiligingsorganisatie die er een heeft (Wpbr).",
    ],
    wanneer: "Evenementen vooral in het voorjaar, de zomer en de weekenden; winkels rond de feestdagen; gebouwen het hele jaar, ook 's nachts.",
    voorbeeld: { uren: 8, wat: "een nachtdienst bij een gebouw" },
    vragen: [
      {
        q: "Kan ik als zzp'er beveiliger zijn?",
        a: "Ja, maar dan heb je als zelfstandige een eigen vergunning van Justis nodig volgens de Wet particuliere beveiligingsorganisaties en recherchebureaus (Wpbr), of je werkt onder een organisatie die er een heeft. Daarnaast heb je een diploma en toestemming van de politie nodig. Dit is geen juridisch advies; de voorwaarden staan bij Justis.",
      },
      {
        q: "Heb ik een VOG nodig als beveiliger?",
        a: "Nee, de screening door de politie vervangt die. Zonder toestemming van de politie mag je geen beveiligingswerk doen, ook niet voor één avond.",
      },
    ],
  },
];

export function freelanceBrancheBySlug(slug: string): FreelanceBranche | undefined {
  return FREELANCE_BRANCHES.find((b) => b.slug === slug);
}

/** De freelancepagina van een branche uit lib/seo-sectors.ts, als die er is. */
export function freelanceBrancheVoorSector(sectorKey: string): FreelanceBranche | undefined {
  return FREELANCE_BRANCHES.find((b) => b.sector === sectorKey);
}

export const brancheSector = (b: FreelanceBranche): Sector | undefined => SECTORS.find((s) => s.key === b.sector);
export const branchePad = (b: Pick<FreelanceBranche, "slug">): string => `${FREELANCE_PAD}/${b.slug}`;

/** Hoort deze open klus bij de branche? (de categorie komt uit lib/shifts/category.ts) */
export function bijBranche(b: FreelanceBranche, klus: { title: string }, categorie: ShiftCategoryKey): boolean {
  return categorie === b.categorie && (!b.titelFilter || b.titelFilter.test(klus.title));
}

// ---- gedeelde zinnen ---------------------------------------------------------

/** Bedragen en termijnen in één zin: wat ZekerFlex doet als een bedrijf je uren goedkeurt. */
export const BETALING_ZIN = `Als zzp'er maakt ZekerFlex de factuur voor je zodra het bedrijf je uren heeft goedgekeurd; het bedrijf heeft dan ${WERKER_FACTUUR_DAGEN} dagen om te betalen. Bij een uitzendklus betaalt het uitzendbureau je loon.`;

const NIETS_IN = "ZekerFlex houdt bij de gewone uitbetaling niets in op je tarief: het bedrijf betaalt de platformkosten.";
const ZELF_BELASTING = "Als zzp'er betaal je zelf belasting over wat je verdient, en regel je zelf je verzekeringen en je pensioen. Zet daarom van elke betaling een deel opzij.";

/** Het minimum van een branche in een zin, of null als we het niet noemen. */
function minimumZin(stand: MinimumStand, b: FreelanceBranche): string | null {
  const m = minimumVoor(stand, b.categorie);
  if (m === null) return null;
  if (stand.soort === "sector") {
    return `Voor een zzp-klus ${b.waar} kan een bedrijf geen lager uurtarief kiezen dan ${bedrag(m)}, exclusief btw. Dat minimum is wat een werknemer in deze branche zijn werkgever per uur kost, met vakantiegeld, premies en pensioen erbij.`;
  }
  return `Een bedrijf kiest het uurtarief van een zzp-klus zelf, met een minimum van ${bedrag(m)} per uur, exclusief btw.`;
}

/** Het rekenvoorbeeld van een branche: een dienst tegen het minimum. */
export function verdienTekst(stand: MinimumStand, b: FreelanceBranche): string[] {
  const m = minimumVoor(stand, b.categorie);
  const zin = minimumZin(stand, b);
  const uit: string[] = [];
  if (zin && m !== null) {
    uit.push(zin);
    uit.push(
      `Een voorbeeld: ${b.voorbeeld.wat}, ${b.voorbeeld.uren} uur tegen dat minimum, levert ${b.voorbeeld.uren} × ${bedrag(m)} = ${bedrag(m * b.voorbeeld.uren)} op, exclusief btw. Het tarief van een klus kan hoger zijn; je ziet het voordat je reageert.`,
    );
  } else {
    uit.push("Het bedrijf kiest het uurtarief van een klus zelf. Je ziet het bij elke klus, voordat je reageert.");
  }
  uit.push(NIETS_IN, ZELF_BELASTING);
  return uit;
}

/** Het laagste en het hoogste minimum over de branches met een eigen pagina (voor het overzicht). */
export function minimumBereik(stand: MinimumStand): { laag: { cents: number; b: FreelanceBranche }; hoog: { cents: number; b: FreelanceBranche } } | null {
  const lijst = FREELANCE_BRANCHES.flatMap((b) => {
    const cents = minimumVoor(stand, b.categorie);
    return cents === null ? [] : [{ cents, b }];
  });
  const eerste = lijst[0];
  if (!eerste) return null;
  let laag = eerste;
  let hoog = eerste;
  for (const x of lijst) {
    if (x.cents < laag.cents) laag = x;
    if (x.cents > hoog.cents) hoog = x;
  }
  return { laag, hoog };
}

// ---- links naar buiten (Belastingdienst, KVK) ----------------------------------

export interface BuitenLink {
  href: string;
  label: string;
}

export const BRONNEN = {
  kvk: { href: "https://www.kvk.nl/starten/", label: "KVK: een eigen bedrijf starten" },
  starter: { href: "https://www.belastingdienst.nl/wps/wcm/connect/nl/startende-ondernemer/startende-ondernemer", label: "Belastingdienst: startende ondernemer" },
  kor: { href: "https://www.belastingdienst.nl/kleineondernemersregeling", label: "Belastingdienst: de kleineondernemersregeling" },
  arbeidsrelaties: { href: "https://www.belastingdienst.nl/wps/wcm/connect/nl/arbeidsrelaties/arbeidsrelaties", label: "Belastingdienst: arbeidsrelaties en de Wet DBA" },
} as const satisfies Record<string, BuitenLink>;

// ---- het overzicht /freelance-werk ---------------------------------------------

export interface RegelPunt {
  titel: string;
  tekst: string;
  link?: Link;
}

export interface FreelanceHubPagina {
  eyebrow: string;
  titel: string;
  intro: string;
  klussenKop: string;
  klussenLeeg: string;
  stappenKop: string;
  stappen: [string, string][];
  verdienKop: string;
  verdien: string[];
  regelKop: string;
  regel: RegelPunt[];
  belastingKop: string;
  belasting: string[];
  belastingLinks: (Link | BuitenLink)[];
  verschilKop: string;
  verschilIntro: string;
  tabel: { kolommen: string[]; rijen: string[][] };
  bureauKop: string;
  bureau: string;
  bureauLink: Link;
  bijverdienenKop: string;
  bijverdienen: string;
  bijverdienenLink: Link;
  branchesKop: string;
  stedenKop: string;
  faqKop: string;
  faq: Vraag[];
}

/** De vraag over de aanbrengbonus: alleen met de schakelaar aan, met de bedragen uit lib/rewards/aanbrengbonus.ts. */
export function bonusVraag(): Vraag {
  return {
    q: "Kan ik iets verdienen door een bedrijf aan te brengen?",
    a: `Ja. Breng je een nieuw bedrijf naar ZekerFlex met je eigen link, dan krijg je ${bedragTekst(AANBRENGBONUS_CENTEN)} zodra dat bedrijf ${DREMPEL_MINUTEN / 60} uur aan klussen heeft goedgekeurd; je eigen uren tellen daarbij niet mee. Je link staat in je account op de website.`,
  };
}

export function freelanceHub(stand: FreelanceStand): FreelanceHubPagina {
  const bereik = minimumBereik(stand.minimum);
  const horeca = FREELANCE_BRANCHES[0];
  const verdien: string[] = [];
  if (bereik && stand.minimum.soort === "sector") {
    verdien.push(
      `Voor een zzp-klus kan een bedrijf geen lager uurtarief kiezen dan het minimum van de branche. Dat minimum is wat een werknemer in die branche zijn werkgever per uur kost, met vakantiegeld, premies en pensioen erbij. Nu loopt het van ${bedrag(bereik.laag.cents)} ${bereik.laag.b.waar} tot ${bedrag(bereik.hoog.cents)} ${bereik.hoog.b.waar}, exclusief btw.`,
    );
  } else if (bereik) {
    verdien.push(`Een bedrijf kiest het uurtarief van een zzp-klus zelf, met een minimum van ${bedrag(bereik.laag.cents)} per uur, exclusief btw.`);
  } else {
    verdien.push("Een bedrijf kiest het uurtarief van een klus zelf. Je ziet het bij elke klus, voordat je reageert.");
  }
  const m = horeca ? minimumVoor(stand.minimum, horeca.categorie) : null;
  if (horeca && m !== null) {
    verdien.push(
      `Een voorbeeld: ${horeca.voorbeeld.wat}, ${horeca.voorbeeld.uren} uur tegen het minimum, levert ${horeca.voorbeeld.uren} × ${bedrag(m)} = ${bedrag(m * horeca.voorbeeld.uren)} op, exclusief btw. Het tarief van een klus kan hoger zijn.`,
    );
  }
  verdien.push(NIETS_IN, ZELF_BELASTING, "Werk je bij een uitzendklus, dan krijg je loon van het uitzendbureau volgens zijn cao, met de loonbelasting al ingehouden.");

  const faq: Vraag[] = [
    {
      q: "Waar vind ik freelance werk?",
      a: "Op deze pagina en in de app staan open klussen van bedrijven in heel Nederland. Je maakt gratis een account, vult je vak en je thuisbasis in en ziet de klussen bij jou in de buurt, met het uurtarief erbij.",
    },
    {
      q: "Hoeveel freelance klussen zijn er?",
      a: "Dat wisselt per dag, dus we noemen hier geen aantal. Bovenaan deze pagina staan de nieuwste open klussen; per stad en per branche zie je wat er bij jou in de buurt is.",
    },
    {
      q: "Heb ik een KVK-nummer nodig?",
      a: "Niet per se. Met een KVK-nummer of een EU-btw-nummer werk je als zzp'er. Zonder KVK werk je als uitzendkracht via een aangesloten uitzendbureau: dat bureau is je werkgever en regelt je contract, loon, vakantiegeld en pensioen volgens zijn cao.",
    },
    {
      q: "Wat kost ZekerFlex voor freelancers?",
      a: "Aanmelden en reageren is gratis. Bij de gewone uitbetaling houdt ZekerFlex niets in op je tarief: het bedrijf betaalt de platformkosten. Biedt een bedrijf snellere uitbetaling aan en kies je daarvoor, dan betaal je daar een vergoeding voor.",
    },
    { q: "Wanneer word ik betaald?", a: BETALING_ZIN },
    {
      q: "Ben ik verzekerd tijdens een klus?",
      a: "Niet via ZekerFlex: ZekerFlex sluit geen verzekeringen af. Als zzp'er regel je zelf een aansprakelijkheidsverzekering en, als je dat wilt, een verzekering voor als je arbeidsongeschikt raakt. Bij een uitzendklus vraag je het uitzendbureau hoe het geregeld is.",
    },
    {
      q: "Is ZekerFlex een uitzendbureau voor freelancers?",
      a: "Nee. ZekerFlex is zelf geen uitzendbureau. Als zzp'er neem je een klus aan bij de opdrachtgever, zonder bureau ertussen, en maakt ZekerFlex de factuur voor je. Zonder KVK-nummer of EU-btw-nummer werk je als uitzendkracht via een aangesloten uitzendbureau: dat bureau is dan je werkgever.",
    },
    ...(stand.bonus ? [bonusVraag()] : []),
  ];

  return {
    eyebrow: "Freelance werk",
    titel: "Freelance werk en klussen in heel Nederland",
    intro:
      "Losse klussen bij bedrijven in heel Nederland, als zzp'er of zonder KVK via een aangesloten uitzendbureau. Je kiest zelf welke klussen je pakt en ziet vooraf het uurtarief en de afstand.",
    klussenKop: "Nieuwste klussen",
    klussenLeeg: "Er staan nu geen open klussen online. Maak een account aan en krijg een melding zodra er werk bij je in de buurt is.",
    stappenKop: "Zo werkt freelance werk via ZekerFlex",
    stappen: [
      ["Maak gratis een account", "Kies of je werkt als zzp'er, met een KVK- of EU-btw-nummer, of als uitzendkracht via een aangesloten uitzendbureau. Vul je vak en je thuisbasis in."],
      ["Kies je klussen", "Je ziet open klussen met het uurtarief, de tijden en de afstand. Je reageert op wat bij je past; het bedrijf kiest wie het inroostert."],
      ["Werk en schrijf je uren", "Op de werkplek check je in en uit in de app. Na afloop keurt het bedrijf je uren goed."],
      ["Factuur en betaling", BETALING_ZIN],
    ],
    verdienKop: "Wat verdien je als freelancer?",
    verdien,
    regelKop: "Wat je zelf regelt als zzp'er",
    regel: [
      {
        titel: "Inschrijving bij de KVK",
        tekst: "Als zzp'er schrijf je je in bij de KVK. Je krijgt dan een KVK-nummer, en van de Belastingdienst een btw-nummer en een btw-id voor op je facturen.",
        link: { href: "/kennis/whitepapers/werken-via-zekerflex", label: "Freelancen via ZekerFlex" },
      },
      {
        titel: "Je eigen verzekeringen",
        tekst: "ZekerFlex sluit geen verzekeringen af. Een aansprakelijkheidsverzekering en een regeling voor als je ziek wordt of arbeidsongeschikt raakt, regel je zelf.",
        link: { href: "/kennis/whitepapers/verzekering", label: "Welke verzekeringen heb je nodig?" },
      },
      {
        titel: "Pensioen en vakantie",
        tekst: "Er is geen werkgever die pensioen voor je opbouwt of vakantiegeld betaalt. Sparen voor later en voor vrije weken doe je zelf.",
      },
      {
        titel: "Administratie",
        tekst: "Bewaar je facturen, bonnen en afschriften zeven jaar: zo lang geldt de bewaarplicht van de Belastingdienst.",
        link: { href: "/kennis/whitepapers/administratie", label: "Je administratie op orde" },
      },
    ],
    belastingKop: "Belasting als freelancer",
    belasting: [
      `Btw: als zzp'er reken je btw over je tarief en doe je daar aangifte van, meestal per kwartaal. Hoeveel btw, hangt af van je werk; voor veel diensten is het 21%. Blijft je omzet onder ${rondBedrag(KOR_GRENS_CENT)} per jaar, dan kun je kiezen voor de kleineondernemersregeling (KOR): je rekent dan geen btw, maar je vraagt ook geen btw terug.`,
      "Inkomstenbelasting: over je winst, je omzet min je kosten, betaal je inkomstenbelasting. Niemand houdt die voor je in. Je doet aangifte tussen 1 maart en 1 mei, over het jaar ervoor. Daarnaast betaal je over je winst een inkomensafhankelijke bijdrage voor de Zorgverzekeringswet.",
      "Ondernemer of niet: of je je winst aangeeft als winst uit onderneming of als resultaat uit overige werkzaamheden, beoordeelt de Belastingdienst aan de hand van onder meer je zelfstandigheid, je aantal opdrachtgevers en de omvang van je werk. Alleen als ondernemer heb je recht op ondernemersaftrek zoals de zelfstandigenaftrek; daarvoor moet je ook minstens 1.225 uur per jaar aan je onderneming besteden (het urencriterium).",
      "Dit is algemene uitleg en geen belastingadvies. Voor je eigen situatie kijk je bij de Belastingdienst of vraag je het een boekhouder.",
    ],
    belastingLinks: [
      { href: "/kennis/whitepapers/inkomstenbelasting", label: "Inkomstenbelasting als freelancer" },
      { href: "/kennis/whitepapers/omzetbelasting", label: "Btw voor freelancers" },
      { href: "/kennis/whitepapers/kleineondernemersregeling", label: "De kleineondernemersregeling" },
      BRONNEN.starter,
      BRONNEN.kor,
      BRONNEN.kvk,
    ],
    verschilKop: "Freelancer, zzp'er, uitzendkracht of oproepkracht?",
    verschilIntro:
      "Freelancer en zzp'er zijn geen wettelijke termen; ze betekenen bijna hetzelfde. Je werkt voor jezelf, zonder werkgever. Zzp staat voor zelfstandige zonder personeel. Een flexwerker is iedereen zonder vast contract: dat kan een zzp'er zijn, een uitzendkracht of een oproepkracht.",
    tabel: {
      kolommen: ["", "Freelancer of zzp'er", "Uitzendkracht", "Oproepkracht"],
      rijen: [
        ["Werkgever", "Niemand: je werkt voor jezelf", "Het uitzendbureau", "Het bedrijf waar je werkt"],
        ["Contract", "Per klus een overeenkomst van opdracht", "Een uitzendovereenkomst met het bureau", "Een arbeidscontract, bijvoorbeeld een nulurencontract"],
        ["KVK-inschrijving", "Ja", "Nee", "Nee"],
        ["Belasting", "Je doet zelf aangifte van btw en inkomstenbelasting", "Het bureau houdt loonbelasting in", "De werkgever houdt loonbelasting in"],
        ["Vakantiegeld en pensioen", "Regel je zelf", "Via het bureau, volgens de cao", "Via de werkgever"],
        ["Via ZekerFlex", "Ja, met een KVK- of EU-btw-nummer", "Ja, via een aangesloten uitzendbureau", "Nee, ZekerFlex biedt geen oproepcontracten"],
      ],
    },
    bureauKop: "Is ZekerFlex een freelance uitzendbureau?",
    bureau:
      "Nee. 'Freelance uitzendbureau' is geen officiële term: een uitzendbureau neemt je in dienst, een freelancer werkt juist voor zichzelf. ZekerFlex is een platform. Als zzp'er neem je een klus aan bij het bedrijf zelf, en ZekerFlex regelt de uren en de factuur. Wil je liever werken zonder KVK, dan kan dat bij een uitzendklus via een aangesloten uitzendbureau; dat bureau is dan je werkgever.",
    bureauLink: { href: "/starten-als-uitzendkracht", label: "Werken als uitzendkracht, zonder KVK" },
    bijverdienenKop: "Bijverdienen naast je baan of studie",
    bijverdienen:
      "Freelance werk kun je combineren met een baan of een studie: je kiest zelf welke klussen je pakt, ook alleen in de avond of het weekend. Wat je als freelancer verdient, komt voor de belasting bovenop je loon. Heb je een uitkering of toeslagen, kijk dan wat extra inkomen voor jou betekent.",
    bijverdienenLink: { href: "/bijbaan", label: "Bijbaan per stad" },
    branchesKop: "Freelance werk per branche",
    stedenKop: "Freelance werk per stad",
    faqKop: "Freelance werken via ZekerFlex",
    faq,
  };
}

/** Alle zichtbare tekst van het overzicht, in de volgorde van de pagina (voor de bewakers). */
export function freelanceHubTekst(p: FreelanceHubPagina): string {
  const delen: string[] = [p.eyebrow, p.titel, p.intro, p.klussenKop, p.klussenLeeg, p.stappenKop];
  for (const [t, b] of p.stappen) delen.push(t, b);
  delen.push(p.verdienKop, ...p.verdien, p.regelKop);
  for (const r of p.regel) delen.push(r.titel, r.tekst, ...(r.link ? [r.link.label] : []));
  delen.push(p.belastingKop, ...p.belasting, ...p.belastingLinks.map((l) => l.label));
  delen.push(p.verschilKop, p.verschilIntro, ...p.tabel.kolommen, ...p.tabel.rijen.flat());
  delen.push(p.bureauKop, p.bureau, p.bureauLink.label, p.bijverdienenKop, p.bijverdienen, p.bijverdienenLink.label);
  delen.push(p.branchesKop, ...FREELANCE_BRANCHES.map((b) => b.kop), p.stedenKop, p.faqKop);
  for (const f of p.faq) delen.push(f.q, f.a);
  return delen.join("\n");
}

// ---- een branche: /freelance-werk/<branche> -----------------------------------

export interface FreelanceBranchePagina {
  b: FreelanceBranche;
  eyebrow: string;
  intro: string;
  klussenKop: string;
  klussenLeeg: string;
  werkKop: string;
  eisenKop: string;
  wanneerKop: string;
  verdienKop: string;
  verdien: string[];
  regelKop: string;
  regel: string;
  regelLink: Link;
  faqKop: string;
  faq: Vraag[];
  rijen: { kop: string; links: Link[] }[];
  ctaTitel: string;
}

export function freelanceBranche(b: FreelanceBranche, stand: FreelanceStand): FreelanceBranchePagina {
  const s = brancheSector(b);
  // de steden waar het meest op gezocht wordt (TOP_STEDEN), naar de werkerpagina van de branche in die stad: hub → branche → stad
  const steden: Link[] = s ? [...topSteden(10).map((c) => ({ href: `/${s.workerSlug}/${c.slug}`, label: c.name })), { href: `/${s.workerSlug}`, label: `Alle ${CITIES.length} steden` }] : [];
  return {
    b,
    eyebrow: "Freelance werk · per branche",
    intro: b.intro,
    klussenKop: `Open klussen ${b.waar}`,
    klussenLeeg: `Er staan nu geen open klussen ${b.waar} online. Maak een account aan; je krijgt een melding zodra er werk bij je in de buurt is.`,
    werkKop: "Wat voor klussen?",
    eisenKop: "Wat je nodig hebt",
    wanneerKop: "Wanneer is er werk?",
    verdienKop: `Wat verdien je ${b.waar}?`,
    verdien: verdienTekst(stand.minimum, b),
    regelKop: "Wat je zelf regelt",
    regel: "Als zzp'er sta je ingeschreven bij de KVK, reken je btw (of gebruik je de kleineondernemersregeling) en doe je zelf aangifte inkomstenbelasting. Hoe dat werkt, staat op het overzicht.",
    regelLink: { href: `${FREELANCE_PAD}#belasting`, label: "Belasting en wat je zelf regelt" },
    faqKop: `Vragen over freelance werk ${b.waar}`,
    faq: [...b.vragen, { q: "Wanneer word ik betaald?", a: BETALING_ZIN }],
    rijen: [
      ...(s ? [{ kop: `${s.label}: werk per stad`, links: steden }] : []),
      {
        kop: "Freelance werk in andere branches",
        links: [...FREELANCE_BRANCHES.filter((x) => x.slug !== b.slug).map((x) => ({ href: branchePad(x), label: x.kop })), { href: FREELANCE_PAD, label: "Alle freelance werk" }],
      },
      ...(s ? [{ kop: "Meer over deze branche", links: [{ href: `/${s.workerSlug}`, label: werkHubKop(s) }] }] : []),
    ],
    ctaTitel: `Freelance aan de slag ${b.waar}?`,
  };
}

/** Alle zichtbare tekst van een branchepagina, in de volgorde van de pagina (voor de gelijkenismeting). */
export function freelanceBrancheTekst(p: FreelanceBranchePagina): string {
  const delen: string[] = [p.eyebrow, p.b.kop, p.intro, p.klussenKop, p.klussenLeeg, p.werkKop];
  for (const k of p.b.klussen) delen.push(k.titel, k.tekst);
  delen.push(p.eisenKop, ...p.b.eisen, p.wanneerKop, p.b.wanneer, p.verdienKop, ...p.verdien, p.regelKop, p.regel, p.regelLink.label, p.faqKop);
  for (const f of p.faq) delen.push(f.q, f.a);
  for (const r of p.rijen) delen.push(r.kop, ...r.links.map((l) => l.label));
  delen.push(p.ctaTitel);
  return delen.join("\n");
}

// ---- een stad: /freelance-werk/<stad> --------------------------------------------

export interface StadBranche {
  b: FreelanceBranche;
  /** "1.234 horecavestigingen" (CBS), als er een cijfer is */
  cijfer?: string;
}

export interface FreelanceStadPagina {
  eyebrow: string;
  titel: string;
  intro: string;
  klussenKop: string;
  klussenLeeg: string;
  cijfers: CijferBlok | null;
  branchesKop: string;
  branchesUitleg: string;
  branches: StadBranche[];
  faqKop: string;
  faq: Vraag[];
  burenKop: string;
  ctaTitel: string;
}

/**
 * De freelancebranches op volgorde van wat er in deze stad naar verhouding veel is (vestigingen per inwoner tegen heel
 * Nederland). Alleen een branche met een eigen cijfer per gemeente krijgt een plek; telt het CBS hem alleen per COROP-gebied
 * (schoonmaak, bezorging, beveiliging), dan komt hij erachter, met dat regiocijfer erbij.
 */
export function stadBranches(c: City): StadBranche[] {
  const k = stadCijfers(c.slug);
  return FREELANCE_BRANCHES.map((b, i) => {
    const m = matenVoor(b.sector)[0];
    const score = k && m && m.niveau === "gemeente" ? per1000(m, k) / per1000(m, NEDERLAND_CIJFERS) : 0;
    const cijfer = k && m ? `${getal(waardeVan(m, k).n)} ${m.tegel}${m.niveau === "regio" ? ` in ${k.corop}` : ""}` : undefined;
    return { x: { b, ...(cijfer ? { cijfer } : {}) }, score, i };
  })
    .sort((a, z) => z.score - a.score || a.i - z.i)
    .map((y) => y.x);
}

export function freelanceStad(c: City): FreelanceStadPagina {
  const branches = stadBranches(c);
  const top = branches.slice(0, 3).map((x) => x.b.kort);
  const faq: Vraag[] = [
    {
      q: `Hoe vind ik freelance werk in ${c.name}?`,
      a: `Maak gratis een ZekerFlex-account, vul je vak en je thuisbasis in, en je ziet de open klussen in ${c.name} en tot ${RADIUS_KM} km daaromheen, met het uurtarief en de afstand erbij. Komt er nieuw werk bij dat past, dan krijg je een melding.`,
    },
    {
      q: `Kan ik in ${c.name} werken zonder KVK-nummer?`,
      a: "Ja. Dan werk je als uitzendkracht via een aangesloten uitzendbureau: geen KVK nodig, en het bureau is je werkgever. Het regelt je contract, loon, vakantiegeld en pensioen volgens zijn cao. Heb je wel een KVK- of EU-btw-nummer, dan werk je als zzp'er.",
    },
    aantalVraag(c, "algemeen"),
    burenVraag(c, "werker"),
    { q: "Hoe werkt de betaling?", a: BETALING_ZIN },
    UITZEND_WERKER,
  ].filter((x): x is Vraag => x !== null);
  return {
    eyebrow: `${c.name} · ${c.province}`,
    titel: `Freelance werk en flexwerk in ${c.name}`,
    intro: `${c.local} Op ZekerFlex vind je klussen in ${c.sectors.join(", ")}, als zzp'er of zonder KVK via een aangesloten uitzendbureau.`,
    klussenKop: `Open klussen in en rond ${c.name}`,
    klussenLeeg: `Op dit moment staan er geen open klussen binnen ${RADIUS_KM} km van ${c.name}. Maak een gratis account aan; je krijgt een melding zodra er werk bij jou in de buurt is.`,
    cijfers: cijferBlok(c, "algemeen", "werker", `Werken in ${c.name} in cijfers`),
    branchesKop: `Welk freelance werk past bij ${c.name}?`,
    branchesUitleg: `Bovenaan voor ${c.name}: ${opsomming(top)}. Daar zijn hier naar verhouding de meeste bedrijven, per inwoner vergeleken met heel Nederland (CBS).`,
    branches,
    faqKop: `Freelance werken in ${c.name}`,
    faq,
    burenKop: "Freelance werk in andere steden",
    ctaTitel: `Begin met freelance werk in ${c.name}`,
  };
}

/** Alle zichtbare tekst van een stadspagina, in de volgorde van de pagina (voor de gelijkenismeting). */
export function freelanceStadTekst(p: FreelanceStadPagina, c: City): string {
  const delen: string[] = [p.eyebrow, p.titel, p.intro, p.klussenKop, p.klussenLeeg];
  if (p.cijfers) delen.push(...cijferTekst(p.cijfers));
  delen.push(p.branchesKop, p.branchesUitleg);
  for (const x of p.branches) delen.push(x.b.kop, ...(x.cijfer ? [x.cijfer] : []));
  delen.push("Veelgestelde vragen", p.faqKop);
  for (const f of p.faq) delen.push(f.q, f.a);
  delen.push(p.burenKop, ...dichtbij(c, CITIES.length).map(buurLabel), p.ctaTitel);
  return delen.join("\n");
}

// ---- metadata --------------------------------------------------------------

/** De eerste titel die past (TITEL_MAX), anders de korte met het merk. */
function eersteDiePast(kandidaten: string[], terugval: string): string {
  return kandidaten.find((t) => t.length <= TITEL_MAX) ?? seoTitel(terugval);
}

export const HUB_TITEL = "Freelance werk en klussen in heel Nederland";
export const HUB_BESCHRIJVING =
  "Open freelance klussen in heel Nederland, als zzp'er of via een uitzendbureau. Wat je verdient, wat je regelt voor btw en belasting, per stad en branche.";

export function freelanceHubMetadata(): Metadata {
  const description = seoBeschrijving(HUB_BESCHRIJVING);
  return {
    title: { absolute: seoTitel(HUB_TITEL) },
    description,
    keywords: ["freelance werk", "freelance klussen", "freelance opdrachten", "zzp opdrachten", "freelance uitzendbureau", "belasting freelancer", "bijverdienen", "flexwerker"],
    ...canonical(FREELANCE_PAD, { title: HUB_TITEL, description }),
  };
}

export function freelanceStadMetadata(c: City): Metadata {
  // 22 nov 2026: ook "flexwerk" in de titel (Search Console: "flexwerken breda", "flexwerken arnhem", "freelance eindhoven")
  const lang = `Freelance werk en flexwerk in ${c.name}`;
  const title = eersteDiePast([`${lang} | ZekerFlex`, lang], `Freelance werk in ${c.name}`);
  const description = seoBeschrijving(
    `Freelance werk in ${c.name}: open klussen tot ${RADIUS_KM} km eromheen, met het uurtarief erbij. Als zzp'er of zonder KVK via een uitzendbureau.`,
  );
  return {
    title: { absolute: title },
    description,
    keywords: [`freelance werk ${c.name}`, `freelance ${c.name}`, `freelance opdracht ${c.name}`, `flexwerk ${c.name}`, `klussen ${c.name}`, `zzp opdrachten ${c.name}`],
    ...canonical(`${FREELANCE_PAD}/${c.slug}`, { title: lang, description }),
  };
}

export function freelanceBrancheMetadata(b: FreelanceBranche): Metadata {
  const title = eersteDiePast([`${b.titel} | ZekerFlex`, b.titel], b.titel);
  const description = seoBeschrijving(b.beschrijving);
  return {
    title: { absolute: title },
    description,
    keywords: b.zoekwoorden,
    ...canonical(branchePad(b), { title: b.titel, description }),
  };
}
