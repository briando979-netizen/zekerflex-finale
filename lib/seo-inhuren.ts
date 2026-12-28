// ---------------------------------------------------------------------------
// /inhuren en /inhuren/<functie>: "orderpicker inhuren", "kok inhuren", "hostess inhuren" (28 dec 2026, eigenaar: "maak
// ZekerFlex zichtbaar op elke zoekterm: magazijn, medewerkers zoeken, klussen plaatsen"). Search Console (28 dagen tot 23 dec)
// liet bedrijven op functies zoeken zonder dat wij een pagina voor bedrijven hadden: "pakketbezorger inhuren" (109
// vertoningen), "orderpicker inhuren" (76), "orderpickers inhuren" (37), "magazijnmedewerkers inhuren" (28), "fietskoerier
// nodig" (133), "koerier nodig" (36). Werkers hadden al /werken-als/<functie> (lib/seo-functies.ts); dit is de andere kant.
//
// Per functie een eigen inleiding en een eigen vraag voor bedrijven; wat de kracht doet, wat hij nodig heeft en wanneer het
// werk er is, komt uit dezelfde gegevens als de werkerspagina (FUNCTIES), zodat beide kanten hetzelfde zeggen.
// Eerlijk, zoals de rest: de platformkosten uit lib/pricing/tiers.ts (FEE), het uurtarief kiest het bedrijf zelf (sinds 26 dec
// geen tariefadvies en geen minimum per sector meer: hier dus geen bedrag per uur), ZekerFlex is zelf geen uitzendbureau, en
// geen belofte over snelheid of aantallen. tests/seo-inhuren.test.ts houdt elk paar pagina's onder de 40% gelijkenis.
// Puur (geen JSX, geen database): components/marketing/InhurenLanding.tsx tekent het.
// ---------------------------------------------------------------------------

import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";
import { FEE } from "@/lib/seo-sector-hub";
import { inhurenKop, type Sector } from "@/lib/seo-sectors";
import { FUNCTIES, functieBySlug, functiePad, grootsteSteden, sectorVan, type Functie } from "@/lib/seo-functies";
import type { Link, Vraag } from "@/lib/seo-stad";

export const INHUREN_PAD = "/inhuren";
export const inhuurPad = (slug: string): string => `${INHUREN_PAD}/${slug}`;

export interface InhuurFunctie {
  /** slug van de functie in lib/seo-functies.ts; ook het adres /inhuren/<slug> */
  functie: string;
  /** "Orderpicker", "Bedieningspersoneel": vooraan in de kop */
  naam: string;
  /** "een orderpicker", "bedieningspersoneel": midden in een zin */
  wie: string;
  /** de kop (h1) en de kern van de zoektitel, zoals bedrijven zoeken */
  kop: string;
  zoekwoorden: string[];
  intro: string;
  /** de vraag die een bedrijf over juist deze functie stelt */
  vraag: Vraag;
}

export const INHUUR_FUNCTIES: readonly InhuurFunctie[] = [
  // ---- horeca ---------------------------------------------------------------
  {
    functie: "bediening",
    naam: "Bedieningspersoneel",
    wie: "bedieningspersoneel",
    kop: "Bedieningspersoneel inhuren",
    zoekwoorden: ["bedieningspersoneel inhuren", "bediening inhuren", "serveerster inhuren", "ober inhuren"],
    intro:
      "Een vol terras, een groep van veertig of een collega die zich ziek meldt: dan heb je vandaag nog iemand in de bediening nodig. Je plaatst een klus voor een middag of een avond, bedieners uit de buurt reageren en jij kiest wie er komt.",
    vraag: {
      q: "Werkt bedieningspersoneel via ZekerFlex met mijn kassasysteem?",
      a: "Dat leg je bij de start van de dienst uit. Zet in je klus welk kassasysteem of welke handterminal je gebruikt; wie er al mee gewerkt heeft, ziet dat en kan dat in zijn reactie zeggen.",
    },
  },
  {
    functie: "barmedewerker",
    naam: "Barmedewerker",
    wie: "een barmedewerker",
    kop: "Barmedewerker inhuren",
    zoekwoorden: ["barmedewerker inhuren", "barpersoneel inhuren", "barman inhuren", "barkeeper inhuren"],
    intro:
      "Een feest, een voetbalavond of een festivaldag: achter de bar wil je iemand die snel tapt en de rij in de gaten houdt. Je plaatst een klus met de tijden en het soort zaak, en kiest zelf welke barmedewerker er komt.",
    vraag: {
      q: "Mag een barmedewerker die ik inhuur alcohol schenken?",
      a: "Alcohol schenken en verkopen mag vanaf 18 jaar. Zet in je klus dat je achter de bar iemand van 18 of ouder nodig hebt; zo zie je alleen reacties van wie dat mag.",
    },
  },
  {
    functie: "barista",
    naam: "Barista",
    wie: "een barista",
    kop: "Barista inhuren",
    zoekwoorden: ["barista inhuren", "barista huren", "barista voor evenement", "koffiebar personeel inhuren"],
    intro:
      "Een drukke ochtend in je koffiebar, een beurs of een bedrijfsevent met een koffiekar: een barista die melk goed opschuimt en de rij laat doorlopen, plaats je als losse klus. Je zet erbij met welke machine je werkt.",
    vraag: {
      q: "Kan ik een barista inhuren voor een evenement met een eigen koffiekar?",
      a: "Ja. Zet in je klus waar het evenement is, met welke machine er gewerkt wordt en hoeveel kopjes je ongeveer verwacht. De barista zet koffie; de machine, de bonen en de bekers regel je zelf.",
    },
  },
  {
    functie: "afwasser",
    naam: "Afwasser",
    wie: "een afwasser",
    kop: "Afwasser inhuren",
    zoekwoorden: ["afwasser inhuren", "afwashulp inhuren", "spoelkeuken personeel", "afwas personeel inhuren"],
    intro:
      "Zonder afwas loopt een keuken vast. Op een drukke avond of tijdens een banket plaats je een klus voor een afwasser, die de spoelkeuken bijhoudt zodat je koks door kunnen.",
    vraag: {
      q: "Heeft een afwasser ervaring nodig?",
      a: "Meestal niet: een afwasser leert je spoelkeuken en de vaatwasser in een paar minuten kennen. Werk je met een groot banket of een industriële vaatwasser, zet dat dan in je klus.",
    },
  },
  {
    functie: "keukenhulp",
    naam: "Keukenhulp",
    wie: "een keukenhulp",
    kop: "Keukenhulp inhuren",
    zoekwoorden: ["keukenhulp inhuren", "keukenpersoneel inhuren", "keukenassistent inhuren", "hulp in de keuken"],
    intro:
      "Groenten snijden, de mise-en-place klaarzetten en de koks bijhouden: een keukenhulp maakt het verschil op een volle avond. Je plaatst een klus met de tijden en wat er voorbereid moet worden.",
    vraag: {
      q: "Wat is het verschil tussen een keukenhulp en een kok inhuren?",
      a: "Een keukenhulp bereidt voor en helpt: snijden, schoonmaken, eenvoudige gerechten. Een kok staat zelf aan het fornuis en maakt de gerechten van de kaart. Zet in je klus welke van de twee je zoekt.",
    },
  },
  {
    functie: "kok",
    naam: "Kok",
    wie: "een kok",
    kop: "Kok inhuren",
    zoekwoorden: ["kok inhuren", "kok huren", "invalkok", "zzp kok inhuren", "kok voor één dag"],
    intro:
      "Je chef op vakantie, een kok ziek of een extra feest: een invalkok plaats je als klus voor één dienst of een hele week. Zet erbij wat voor keuken je hebt en op welke posten hij komt te staan.",
    vraag: {
      q: "Kan ik een kok inhuren die zelf een menu maakt?",
      a: "Dat kan, als je het in je klus zet: bijvoorbeeld een menu voor een besloten feest. Meestal huur je een kok in om de gerechten van je eigen kaart te koken; leg dan je recepten en je werkwijze klaar.",
    },
  },
  {
    functie: "runner",
    naam: "Runner",
    wie: "een runner",
    kop: "Runner inhuren",
    zoekwoorden: ["runner inhuren", "runner horeca inhuren", "foodrunner inhuren", "hulp bediening inhuren"],
    intro:
      "Als de keuken sneller kookt dan de bediening kan lopen, zet je een runner in. Die brengt gerechten en drankjes naar de tafels en ruimt af, zodat je vaste bediening bij de gasten blijft.",
    vraag: {
      q: "Wanneer huur ik een runner in plaats van bediening?",
      a: "Als je bediening de tafels goed aankan maar het lopen niet bijhoudt: bij een vol terras, een groot diner of een feest. Een runner heeft geen eigen tafels en rekent niet af.",
    },
  },
  // ---- logistiek ------------------------------------------------------------
  {
    functie: "orderpicker",
    naam: "Orderpicker",
    wie: "een orderpicker",
    kop: "Orderpicker inhuren",
    zoekwoorden: ["orderpicker inhuren", "orderpickers inhuren", "orderpicker nodig", "orderpickers voor één dag"],
    intro:
      "Een grote order, een actieweek of een ploeg die niet vol is: dan heb je extra orderpickers nodig. Je plaatst een klus met de ploegtijden en het adres van je magazijn, en kiest zelf wie er komt.",
    vraag: {
      q: "Kan een orderpicker die ik inhuur met onze scanner werken?",
      a: "Een handscanner leer je meestal in het eerste kwartier. Zet in je klus met welk systeem je werkt en of je een korte instructie geeft; wie er ervaring mee heeft, kan dat in zijn reactie zeggen.",
    },
  },
  {
    functie: "magazijnmedewerker",
    naam: "Magazijnmedewerker",
    wie: "een magazijnmedewerker",
    kop: "Magazijnmedewerkers inhuren",
    zoekwoorden: ["magazijnmedewerkers inhuren", "magazijnmedewerker inhuren", "magazijn personeel inhuren", "logistiek medewerker inhuren"],
    intro:
      "Ontvangst, opslag, verzending: in een magazijn komt het allemaal samen. Bij een piek of uitval plaats je een klus voor een magazijnmedewerker en zet je erbij of het om ontvangst, verzamelen of laden gaat.",
    vraag: {
      q: "Wat is het verschil tussen een magazijnmedewerker en een orderpicker?",
      a: "Een orderpicker verzamelt vooral orders. Een magazijnmedewerker doet meer: goederen ontvangen en controleren, opslaan, verzamelen, inpakken en laden. Zet in je klus welke taken je bedoelt.",
    },
  },
  {
    functie: "inpakker",
    naam: "Inpakker",
    wie: "een inpakker",
    kop: "Inpakkers inhuren",
    zoekwoorden: ["inpakkers inhuren", "inpakker inhuren", "inpakwerk uitbesteden", "personeel voor inpakwerk"],
    intro:
      "Pakketten voor een webwinkel, kerstpakketten of een productlijn die op tijd de deur uit moet: voor inpakwerk plaats je een klus met het aantal mensen en de tijden, en jij kiest wie er komt.",
    vraag: {
      q: "Kan ik inpakkers inhuren voor een korte drukke periode?",
      a: "Ja: je plaatst een klus per dag of per week, met zoveel plekken als je nodig hebt. Voor elke plek kies je zelf wie er komt. Na afloop keur je de uren goed in de app.",
    },
  },
  {
    functie: "heftruckchauffeur",
    naam: "Heftruckchauffeur",
    wie: "een heftruckchauffeur",
    kop: "Heftruckchauffeur inhuren",
    zoekwoorden: ["heftruckchauffeur inhuren", "heftruckchauffeur nodig", "reachtruck chauffeur inhuren", "heftruck personeel"],
    intro:
      "Laden, lossen en pallets op hoogte zetten: daar heb je iemand voor nodig die veilig met een heftruck of reachtruck rijdt. Je plaatst een klus en zet erbij welk certificaat je vraagt.",
    vraag: {
      q: "Moet een heftruckchauffeur die ik inhuur een certificaat hebben?",
      a: "De wet vraagt dat wie op een heftruck rijdt, daarvoor is opgeleid; de meeste bedrijven vragen een heftruckcertificaat. Zet in je klus welk certificaat je wilt zien (heftruck, reachtruck) en vraag het bij de start van de dienst.",
    },
  },
  // ---- retail ---------------------------------------------------------------
  {
    functie: "vakkenvuller",
    naam: "Vakkenvuller",
    wie: "een vakkenvuller",
    kop: "Vakkenvullers inhuren",
    zoekwoorden: ["vakkenvullers inhuren", "vakkenvuller inhuren", "winkelpersoneel inhuren", "supermarkt personeel inhuren"],
    intro:
      "Een volle vrachtwagen, een verbouwing van de winkel of een actieweek: vakkenvullers houden je schappen gevuld. Je plaatst een klus voor de ochtend, de avond of de nacht, en kiest zelf wie er komt.",
    vraag: {
      q: "Kan ik vakkenvullers inhuren voor een nachtploeg?",
      a: "Ja: zet de tijden in je klus. Voor nachtwerk geldt de Arbeidstijdenwet; jongeren onder de 18 mogen niet 's nachts werken, dus je ziet dan alleen reacties van wie het mag.",
    },
  },
  {
    functie: "kassamedewerker",
    naam: "Kassamedewerker",
    wie: "een kassamedewerker",
    kop: "Kassamedewerker inhuren",
    zoekwoorden: ["kassamedewerker inhuren", "caissière inhuren", "kassa personeel inhuren", "kassahulp"],
    intro:
      "Rijen bij de kassa op zaterdag of in de feestdagen: een extra kassamedewerker houdt de winkel in beweging. Je plaatst een klus en zet erbij met welk kassasysteem je werkt.",
    vraag: {
      q: "Mag een kassamedewerker die ik inhuur alcohol en tabak verkopen?",
      a: "Alcohol en tabak verkopen mag vanaf 18 jaar. Zet in je klus dat de kassa ook alcohol en tabak verkoopt; dan reageert alleen wie dat mag.",
    },
  },
  {
    functie: "verkoopmedewerker",
    naam: "Verkoopmedewerker",
    wie: "een verkoopmedewerker",
    kop: "Verkoopmedewerker inhuren",
    zoekwoorden: ["verkoopmedewerker inhuren", "winkelmedewerker inhuren", "verkoper inhuren", "tijdelijk winkelpersoneel"],
    intro:
      "Uitverkoop, de feestdagen of een pop-upwinkel: een verkoopmedewerker helpt klanten, vult de vloer aan en rekent af. Je plaatst een klus met de openingstijden en wat je verkoopt.",
    vraag: {
      q: "Kan ik een verkoopmedewerker inhuren voor een pop-upwinkel?",
      a: "Ja. Zet in je klus waar de winkel is, wat je verkoopt en of je kennis van het product vraagt. Voor een pop-up van een paar weken plaats je meerdere diensten.",
    },
  },
  // ---- schoonmaak -----------------------------------------------------------
  {
    functie: "schoonmaker",
    naam: "Schoonmaker",
    wie: "een schoonmaker",
    kop: "Schoonmakers inhuren",
    zoekwoorden: ["schoonmakers inhuren", "schoonmaker inhuren", "schoonmaker nodig", "schoonmaakhulp bedrijf"],
    intro:
      "Je vaste schoonmaker ziek, een verbouwing of een kantoor dat na een feest weer netjes moet: je plaatst een klus met het adres, de tijden en wat er schoon moet, en kiest zelf wie er komt.",
    vraag: {
      q: "Is een schoonmaker inhuren via ZekerFlex hetzelfde als een schoonmaakbedrijf inhuren?",
      a: "Nee. Een schoonmaakbedrijf neemt het hele schoonmaakwerk over, met eigen planning en materiaal. Via ZekerFlex huur je zelf iemand in per dienst: jij bepaalt wat er gebeurt en zorgt voor de middelen.",
    },
  },
  {
    functie: "housekeeping",
    naam: "Housekeeping",
    wie: "een housekeeping-medewerker",
    kop: "Housekeeping inhuren",
    zoekwoorden: ["housekeeping inhuren", "kamermeisje inhuren", "hotel schoonmaak inhuren", "roomattendant inhuren"],
    intro:
      "Een volgeboekt weekend of een beurs in de stad: dan moeten alle kamers tussen uitchecken en inchecken klaar. Je plaatst een klus voor housekeeping met het aantal kamers en de tijden.",
    vraag: {
      q: "Hoeveel kamers doet een housekeeping-medewerker per dienst?",
      a: "Dat hangt af van de grootte van de kamers en of het een vertrek of een verblijf is. Zet in je klus hoeveel kamers je ongeveer verwacht en wat je standaard is; dan weet de werker waar hij aan begint.",
    },
  },
  {
    functie: "glazenwasser",
    naam: "Glazenwasser",
    wie: "een glazenwasser",
    kop: "Glazenwasser inhuren",
    zoekwoorden: ["glazenwasser inhuren", "ramen laten wassen bedrijf", "glazenwasser nodig", "ramen wassen winkel"],
    intro:
      "Winkelruiten, een kantoorpand of een opening: als de ramen er tiptop uit moeten zien, plaats je een klus voor een glazenwasser. Zet erbij hoe hoog het werk is en welk materiaal er is.",
    vraag: {
      q: "Neemt een glazenwasser zelf materiaal mee?",
      a: "Een zelfstandige glazenwasser heeft vaak zijn eigen emmer, wissers en een telescoopsteel. Voor werk op hoogte met een hoogwerker of een gondel heb je een gespecialiseerd bedrijf nodig. Zet in je klus wat er is en wat er mee moet.",
    },
  },
  // ---- evenementen ----------------------------------------------------------
  {
    functie: "op-en-afbouw",
    naam: "Op- en afbouwmedewerkers",
    wie: "op- en afbouwmedewerkers",
    kop: "Op- en afbouwmedewerkers inhuren",
    zoekwoorden: ["op- en afbouw personeel inhuren", "opbouw evenement personeel", "eventcrew inhuren", "stagehands inhuren"],
    intro:
      "Een podium, een beursstand of een festivalterrein: de op- en afbouw moet op tijd klaar. Je plaatst een klus met het aantal mensen, de tijden en wat er gesjouwd en gebouwd moet worden.",
    vraag: {
      q: "Wat moeten op- en afbouwmedewerkers meenemen?",
      a: "Werkschoenen met een stalen neus en werkhandschoenen zijn bijna altijd nodig; zet dat in je klus. Zorg zelf voor helmen en een veiligheidsinstructie als het werk dat vraagt.",
    },
  },
  {
    functie: "hostess",
    naam: "Hostess of host",
    wie: "een hostess of host",
    kop: "Hostess inhuren",
    zoekwoorden: ["hostess inhuren", "hostess huren", "host inhuren evenement", "beurs hostess inhuren"],
    intro:
      "Gasten ontvangen op een beurs, badges uitdelen bij een congres of de weg wijzen op een bedrijfsfeest: een hostess of host is het eerste gezicht van je evenement. Je plaatst een klus met de dresscode en de talen die je nodig hebt.",
    vraag: {
      q: "Kan ik een hostess inhuren die Engels of Duits spreekt?",
      a: "Ja: zet de talen in je klus. Wie die talen spreekt, kan reageren, en jij kiest wie er komt. Bij elke reactie zie je het profiel van de werker.",
    },
  },
  {
    functie: "steward",
    naam: "Steward",
    wie: "een steward",
    kop: "Stewards inhuren",
    zoekwoorden: ["stewards inhuren", "steward inhuren", "evenement stewards", "verkeersregelaar evenement"],
    intro:
      "Bezoekers de weg wijzen, ingangen bemannen en zorgen dat het rustig blijft: voor een wedstrijd, concert of markt plaats je een klus voor stewards met de tijden en de plek.",
    vraag: {
      q: "Is een steward hetzelfde als een beveiliger?",
      a: "Nee. Een steward wijst de weg en houdt toezicht, maar fouilleert niet en grijpt niet in; dat mag alleen een beveiliger met een diploma en toestemming van de politie. Huur je beveiligers in, kijk dan op de pagina over beveiliging.",
    },
  },
  // ---- promotie -------------------------------------------------------------
  {
    functie: "promotiemedewerker",
    naam: "Promotiemedewerker",
    wie: "een promotiemedewerker",
    kop: "Promotiemedewerker inhuren",
    zoekwoorden: ["promotiemedewerker inhuren", "promotiepersoneel inhuren", "promotieteam inhuren", "flyeraars inhuren"],
    intro:
      "Flyers uitdelen, een stand bemannen of mensen aanspreken voor een actie: een promotiemedewerker brengt je merk bij het publiek. Je plaatst een klus met de plek, de tijden en wat je wilt bereiken.",
    vraag: {
      q: "Mag een promotiemedewerker die ik inhuur deur aan deur verkopen?",
      a: "Dat mag, met de regels voor colportage: de klant heeft bij een koop aan de deur 14 dagen bedenktijd, en je gemeente kan een vergunning vragen. Zet in je klus precies wat de promotiemedewerker doet en verkoopt.",
    },
  },
  {
    functie: "samplingmedewerker",
    naam: "Samplingmedewerker",
    wie: "een samplingmedewerker",
    kop: "Samplingmedewerker inhuren",
    zoekwoorden: ["samplingmedewerker inhuren", "sampling personeel", "proeverij personeel inhuren", "sampling team inhuren"],
    intro:
      "Een nieuw product laten proeven in de supermarkt, op een station of een festival: je plaatst een klus voor sampling met de plek, de tijden en hoeveel samples er uit moeten.",
    vraag: {
      q: "Wat heeft een samplingmedewerker nodig om met eten te werken?",
      a: "Schone handen, een schort en de hygiëneregels van jouw product. Zet die regels in je klus en zorg voor handschoenen en een koeling als dat nodig is.",
    },
  },
  // ---- bezorging ------------------------------------------------------------
  {
    functie: "bezorger",
    naam: "Bezorger",
    wie: "een bezorger",
    kop: "Pakketbezorger inhuren",
    zoekwoorden: ["pakketbezorger inhuren", "bezorger inhuren", "koerier nodig", "bezorgers inhuren"],
    intro:
      "Een drukke week, een extra route of een uitvaller: een bezorger rijdt je pakketten of maaltijden rond. Je plaatst een klus met de route, de tijden en of de bezorger een eigen auto, scooter of fiets meeneemt.",
    vraag: {
      q: "Moet een bezorger die ik inhuur een eigen voertuig hebben?",
      a: "Dat kies je zelf. Heb je bestelbussen of scooters, dan zet je in je klus dat hij die gebruikt en welk rijbewijs nodig is. Komt hij met een eigen voertuig, zet dat dan in je klus.",
    },
  },
  {
    functie: "fietskoerier",
    naam: "Fietskoerier",
    wie: "een fietskoerier",
    kop: "Fietskoerier inhuren",
    zoekwoorden: ["fietskoerier inhuren", "fietskoerier nodig", "fietskoerier huren", "koerier op de fiets"],
    intro:
      "In een drukke binnenstad is de fiets vaak het snelst: voor maaltijden, documenten of kleine pakketten plaats je een klus voor een fietskoerier, met het gebied en de tijden.",
    vraag: {
      q: "Werkt een fietskoerier met een eigen fiets?",
      a: "Vaak wel; sommige bedrijven hebben elektrische bakfietsen of fietsen met een koeltas. Zet in je klus wat er is, en of er een koeltas of telefoonhouder nodig is.",
    },
  },
];

export const inhuurBySlug = (slug: string): InhuurFunctie | undefined => INHUUR_FUNCTIES.find((i) => i.functie === slug);

// ---- de pagina --------------------------------------------------------------

export interface InhuurPagina {
  i: InhuurFunctie;
  f: Functie;
  sector: Sector | undefined;
  eyebrow: string;
  takenKop: string;
  nodigKop: string;
  wanneerKop: string;
  stappenKop: string;
  stappen: { titel: string; tekst: string }[];
  kostenKop: string;
  kosten: string[];
  stedenKop: string;
  steden: Link[];
  faq: Vraag[];
  verder: Link[];
  /** /klus-plaatsen met de functie al gekozen */
  klusHref: string;
}

/** /klus-plaatsen met de functie al gekozen (de sleutel uit lib/shifts/catalogus.ts, dezelfde als het tarief van de functie). */
export function klusVoor(f: Functie): string {
  return f.tarief ? `/klus-plaatsen?functie=${encodeURIComponent(f.tarief)}` : "/klus-plaatsen";
}

const klein = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export function inhuurPagina(i: InhuurFunctie): InhuurPagina {
  const f = functieBySlug(i.functie);
  if (!f) throw new Error(`geen functie ${i.functie}`);
  const sector = sectorVan(f);
  const { steden } = grootsteSteden(f.branche, 8);
  const faq: Vraag[] = [
    i.vraag,
    {
      q: `Wat kost ${i.wie} inhuren?`,
      a: `Je kiest zelf het uurtarief dat je ${i.wie} betaalt, en daarbovenop betaal je ${FEE} per gewerkt uur aan ZekerFlex. Geen abonnement en geen inschrijfkosten. Wil je liever een uitzendkracht via een aangesloten uitzendbureau, dan vraag je dat bureau om een offerte.`,
    },
    {
      q: `Kan ik ${i.wie} voor één dag inhuren?`,
      a: "Ja. Je plaatst een klus voor één dienst, of voor meerdere dagen achter elkaar. Na afloop zet de werker zijn uren in de app en keur jij ze goed; daarna volgt de factuur.",
    },
    {
      q: "Hoe weet ik wie er komt?",
      a: "Iedere werker checkt zijn ID in de app voordat hij kan reageren. Bij elke reactie zie je wie het is en wat die eerder deed, en jij kiest wie je inroostert. ZekerFlex is zelf geen uitzendbureau: je huurt een zzp'er in, of een uitzendkracht via een aangesloten uitzendbureau.",
    },
  ];
  return {
    i,
    f,
    sector,
    eyebrow: sector ? `${sector.label} · voor bedrijven` : "Voor bedrijven",
    takenKop: `Wat ${i.wie} voor je doet`,
    nodigKop: "Waar je op let en wat je in je klus zet",
    wanneerKop: `Wanneer je ${i.wie} inzet`,
    stappenKop: `Zo huur je ${i.wie} in`,
    stappen: [
      { titel: "Plaats je klus", tekst: `Kies ${klein(i.naam)} als functie en vul de datum, de tijden, het adres en het uurtarief in.` },
      { titel: "Kies wie er komt", tekst: "Werkers binnen reisafstand zien je klus en reageren. Je ziet hun profiel en kiest zelf." },
      { titel: "Keur de uren goed", tekst: "Na de dienst keur je de uren goed in de app. De factuur volgt vanzelf." },
    ],
    kostenKop: "Wat het kost",
    kosten: [
      `Het uurtarief kies je zelf; daarbovenop betaal je ${FEE} per gewerkt uur aan ZekerFlex.`,
      "Geen abonnement, geen inschrijfkosten en geen kosten als er niemand komt.",
      "Liever een uitzendkracht? Dan regelt een aangesloten uitzendbureau het contract en de verloning, tegen het tarief van dat bureau.",
    ],
    stedenKop: sector ? `${inhurenKop(sector)} per stad` : "Per stad",
    steden: sector ? steden.map((c) => ({ href: `/${sector.slug}/${c.slug}`, label: `${sector.label} ${c.name}` })) : [],
    faq,
    verder: [
      ...(sector ? [{ href: `/${sector.slug}`, label: inhurenKop(sector) }] : []),
      { href: functiePad(f), label: `Werk je zelf ${f.als}?` },
      { href: INHUREN_PAD, label: "Alle functies" },
    ],
    klusHref: klusVoor(f),
  };
}

/** De zichtbare tekst in de volgorde van de pagina, voor de meting van gelijkenis (test). */
export function inhuurTekst(p: InhuurPagina): string {
  return [
    p.eyebrow,
    p.i.kop,
    p.i.intro,
    p.takenKop,
    ...p.f.taken,
    p.nodigKop,
    ...p.f.nodig,
    p.wanneerKop,
    p.f.tijden,
    p.stappenKop,
    ...p.stappen.flatMap((s) => [s.titel, s.tekst]),
    p.kostenKop,
    ...p.kosten,
    ...p.faq.flatMap((v) => [v.q, v.a]),
    p.stedenKop,
    ...p.steden.map((l) => l.label),
  ].join("\n");
}

export function inhuurMetadata(i: InhuurFunctie): Metadata {
  const title = `${i.kop} — per dienst, zonder abonnement`;
  const description = `${i.kop}? Plaats zelf een klus en kies wie er komt. Je betaalt het uurtarief plus ${FEE} per gewerkt uur, zonder abonnement.`;
  return {
    title: { absolute: seoTitel(title) },
    description: seoBeschrijving(description),
    keywords: i.zoekwoorden,
    ...canonical(inhuurPad(i.functie), { title, description }),
  };
}

// ---- het overzicht /inhuren -------------------------------------------------

export interface InhuurGroep {
  kop: string;
  links: Link[];
}

export function inhuurGroepen(): InhuurGroep[] {
  const groepen = new Map<string, Link[]>();
  for (const i of INHUUR_FUNCTIES) {
    const f = FUNCTIES.find((x) => x.slug === i.functie);
    const s = f ? sectorVan(f) : undefined;
    const kop = s?.label ?? "Overig";
    groepen.set(kop, [...(groepen.get(kop) ?? []), { href: inhuurPad(i.functie), label: i.kop }]);
  }
  return [...groepen.entries()].map(([kop, links]) => ({ kop, links }));
}

export const INHUREN_HUB = {
  titel: "Personeel inhuren per functie — van orderpicker tot kok",
  kop: "Personeel inhuren per functie",
  intro: `Zoek je een orderpicker voor morgen, een kok voor het weekend of hostesses voor een beurs? Kies de functie, plaats je klus en kies zelf wie er komt. Je betaalt het uurtarief plus ${FEE} per gewerkt uur, zonder abonnement.`,
  beschrijving: `Personeel inhuren per functie: orderpicker, magazijnmedewerker, kok, bediening, schoonmaker, hostess, bezorger. Plaats zelf een klus en betaal het uurtarief plus ${FEE} per gewerkt uur.`,
};

export function inhuurHubMetadata(): Metadata {
  return {
    title: { absolute: seoTitel(INHUREN_HUB.titel) },
    description: seoBeschrijving(INHUREN_HUB.beschrijving),
    keywords: ["personeel inhuren per functie", "medewerkers zoeken", "flexwerker gezocht", "tijdelijk personeel inhuren", "personeel voor één dag"],
    ...canonical(INHUREN_PAD, { title: INHUREN_HUB.titel, description: INHUREN_HUB.beschrijving }),
  };
}

/** Alle adressen voor de sitemap. */
export function inhuurPaden(): string[] {
  return [INHUREN_PAD, ...INHUUR_FUNCTIES.map((i) => inhuurPad(i.functie))];
}
