import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De klikbare voorbeeld-app in de telefoon bij "De app" (components/marketing/AppDemo.tsx, 27 dec 2026, eigenaar: "echt het
// dashboard van de werknemer laten zien, met de chat, het overzicht, je account … voorbeeldklussen waar ze op kunnen klikken
// … zonder een echte gebeurtenis"). Alles hier is verzonnen: geen echte bedrijven, geen echte klussen, niets gaat naar de
// server. Puur bestand: het clientonderdeel importeert het, en de pagina geeft de zinnen via <SiteZinnen> vertaald mee
// (vt("…") is het merkteken voor het zoekscript van de vertaalmotor).
// ---------------------------------------------------------------------------

export type DemoTab = "ontdekken" | "mijn" | "uren" | "chat" | "account";

/** De vijf tabbladen onderin, met de namen uit de echte werker-app (lib/i18n/freelancer.ts, nav). */
export const DEMO_TABS: { id: DemoTab; naam: string; titel: string }[] = [
  { id: "ontdekken", naam: vt("Ontdekken"), titel: vt("Vind jouw klus") },
  { id: "mijn", naam: vt("Mijn klussen"), titel: vt("Mijn klussen") },
  { id: "uren", naam: vt("Uren invullen"), titel: vt("Uren invullen") },
  { id: "chat", naam: vt("Chat"), titel: vt("Chat") },
  { id: "account", naam: vt("Account"), titel: vt("Account") },
];

export type KlusSoort = "freelance" | "uitzend";

export interface DemoKlus {
  id: string;
  /** verzonnen naam, wordt niet vertaald */
  bedrijf: string;
  functie: string;
  foto: string;
  dag: string;
  tijd: string;
  /** gewerkte minuten zonder pauze */
  minuten: number;
  pauze: number;
  plaats: string;
  km: number;
  tariefCent: number;
  soort: KlusSoort;
  voorJou?: boolean;
  adres: string;
  plekken: number;
  kleding: string;
  omschrijving: string;
  /** het gesprek met dit bedrijf, en het eerste bericht zodra het bedrijf jou kiest */
  chat: string;
  welkom: string;
}

/** De open klussen op Ontdekken. Het eerste voorbeeld klopt met "Zo werkt het": 8 uur × € 17,50 = € 140. */
export const DEMO_OPEN: DemoKlus[] = [
  {
    id: "kade",
    bedrijf: "Café De Kade",
    functie: vt("Bediening"),
    foto: "/shifts/campagne-horeca.jpg",
    dag: vt("Zaterdag"),
    tijd: "14:00 - 22:30",
    minuten: 480,
    pauze: 30,
    plaats: "Amsterdam",
    km: 3,
    tariefCent: 1750,
    soort: "freelance",
    voorJou: true,
    adres: "Kadijk 12, Amsterdam",
    plekken: 2,
    kleding: vt("Zwarte broek en zwarte schoenen"),
    omschrijving: vt("Je neemt bestellingen op, serveert aan tafel en op het terras en helpt mee met afruimen. Ervaring in de bediening is fijn, maar geen must."),
    chat: "c-kade",
    welkom: vt("Hoi Sam! Je bent gekozen voor zaterdag. Meld je om 13:45 bij de bar, dan krijg je een korte uitleg."),
  },
  {
    id: "dc",
    bedrijf: "Distributiecentrum West",
    functie: vt("Orderpicker"),
    foto: "/shifts/campagne-logistiek.jpg",
    dag: vt("Maandag"),
    tijd: "07:00 - 15:30",
    minuten: 480,
    pauze: 30,
    plaats: "Amsterdam",
    km: 9,
    tariefCent: 1600,
    soort: "uitzend",
    adres: "Transportweg 4, Amsterdam",
    plekken: 6,
    kleding: vt("Werkschoenen, een hesje krijg je van ons"),
    omschrijving: vt("Je verzamelt bestellingen met een handscanner en zet ze klaar voor verzending. Je krijgt een korte rondleiding voordat je begint."),
    chat: "c-dc",
    welkom: vt("Hoi Sam! Je staat maandag ingepland. Meld je om 06:50 bij de receptie."),
  },
  {
    id: "koffie",
    bedrijf: "Koffiebar Oost",
    functie: vt("Barista"),
    foto: "/marketing/foto/campagne-barista.jpg",
    dag: vt("Zondag"),
    tijd: "09:00 - 15:30",
    minuten: 360,
    pauze: 30,
    plaats: "Amsterdam",
    km: 5,
    tariefCent: 1650,
    soort: "freelance",
    adres: "Javaplein 3, Amsterdam",
    plekken: 1,
    kleding: vt("Eigen kleding, een schort krijg je van ons"),
    omschrijving: vt("Je zet koffie, helpt gasten aan de toonbank en houdt de bar netjes. Je werkt samen met één vaste barista."),
    chat: "c-koffie",
    welkom: vt("Hoi Sam! Leuk dat je zondag komt. We openen om 09:00, kom je om 08:45?"),
  },
  {
    id: "podium",
    bedrijf: "Podium Noord",
    functie: vt("Hulp bij evenement"),
    foto: "/shifts/campagne-evenement.jpg",
    dag: vt("Vrijdag"),
    tijd: "18:00 - 00:30",
    minuten: 360,
    pauze: 30,
    plaats: "Amsterdam",
    km: 7,
    tariefCent: 1900,
    soort: "freelance",
    adres: "Werfstraat 20, Amsterdam",
    plekken: 4,
    kleding: vt("Zwarte kleding"),
    omschrijving: vt("Je helpt bij de ingang en de garderobe tijdens een concert. Na afloop help je kort mee met opruimen."),
    chat: "c-podium",
    welkom: vt("Hoi Sam! Je bent gekozen voor vrijdag. Meld je om 17:45 bij de artiesteningang."),
  },
];

/** De klus die al van jou is (Mijn klussen → Uitgekozen). */
export const DEMO_GEKOZEN: DemoKlus = {
  id: "brasserie",
  bedrijf: "Brasserie Zuid",
  functie: vt("Bediening"),
  foto: "/marketing/foto/campagne-bediening.jpg",
  dag: vt("Donderdag"),
  tijd: "17:00 - 23:30",
  minuten: 360,
  pauze: 30,
  plaats: "Amsterdam",
  km: 4,
  tariefCent: 1700,
  soort: "freelance",
  adres: "Beethovenstraat 8, Amsterdam",
  plekken: 1,
  kleding: vt("Zwarte broek en zwarte schoenen"),
  omschrijving: vt("Je werkt in de bediening tijdens het diner. Je loopt mee met een vaste collega."),
  chat: "c-brasserie",
  welkom: "",
};

/** De klus van gisteren: de uren staan klaar om in te vullen (de GPS-tijden van het in- en uitchecken staan erbij). */
export const DEMO_UREN_KLUS: DemoKlus = {
  id: "magazijn",
  bedrijf: "Magazijn Sloterdijk",
  functie: vt("Magazijnmedewerker"),
  foto: "/marketing/foto/campagne-inpakken.jpg",
  dag: vt("Gisteren"),
  tijd: "07:00 - 15:30",
  minuten: 480,
  pauze: 30,
  plaats: "Amsterdam",
  km: 6,
  tariefCent: 1675,
  soort: "freelance",
  adres: "Kabelweg 30, Amsterdam",
  plekken: 3,
  kleding: vt("Werkschoenen"),
  omschrijving: vt("Je pakt bestellingen in en maakt ze klaar voor de bezorger."),
  chat: "c-magazijn",
  welkom: "",
};

/** In- en uitchecken van gisteren, als minuten na middernacht (06:56 en 15:47). */
export const DEMO_GPS = { in: 6 * 60 + 56, uit: 15 * 60 + 47 } as const;

/** Een klus van vorige week die al betaald is (Mijn klussen → Gearchiveerd). */
export const DEMO_ARCHIEF: DemoKlus = {
  id: "festival",
  bedrijf: "Festival Noord",
  functie: vt("Hulp bij opbouw"),
  foto: "/marketing/foto/campagne-festival-crew.jpg",
  dag: vt("Vorige week"),
  tijd: "08:00 - 16:30",
  minuten: 480,
  pauze: 30,
  plaats: "Amsterdam",
  km: 8,
  tariefCent: 1800,
  soort: "freelance",
  adres: "NDSM-plein 1, Amsterdam",
  plekken: 10,
  kleding: vt("Werkschoenen"),
  omschrijving: vt("Je helpt mee met het opbouwen van het festivalterrein."),
  chat: "c-festival",
  welkom: "",
};

export interface DemoBericht {
  van: "ik" | "zij";
  tekst: string;
  tijd: string;
  /** zelf getypt in de demo: blijft zoals het is (niet door de vertaler) */
  eigen?: boolean;
}

export interface DemoGesprek {
  id: string;
  naam: string;
  berichten: DemoBericht[];
  ongelezen: number;
  /** wat de ander terugzegt als jij iets stuurt (om de beurt) */
  antwoorden: string[];
}

/** De gesprekken waarmee de demo begint. De gesprekken met de open klussen komen erbij zodra een bedrijf jou kiest. */
export const DEMO_GESPREKKEN: DemoGesprek[] = [
  {
    id: "c-brasserie",
    naam: "Brasserie Zuid",
    berichten: [
      { van: "zij", tekst: vt("Hoi Sam! Fijn dat je donderdag komt. Meld je om 16:45 bij de achteringang."), tijd: "10:12" },
      { van: "ik", tekst: vt("Top, ik ben er!"), tijd: "10:20" },
      { van: "zij", tekst: vt("Neem je zwarte schoenen mee? Dan zie ik je donderdag."), tijd: "10:21" },
    ],
    ongelezen: 1,
    antwoorden: [vt("Super, tot donderdag! 👍"), vt("Vraag bij binnenkomst naar Ilse, zij legt alles uit.")],
  },
  {
    id: "c-support",
    naam: "ZekerFlex",
    berichten: [{ van: "zij", tekst: vt("Welkom bij ZekerFlex, Sam! Heb je een vraag over een klus of je uren? Stel hem hier."), tijd: "09:00" }],
    ongelezen: 0,
    antwoorden: [vt("Dank je voor je bericht! In de echte app helpt ons team je hier verder.")],
  },
  {
    id: "c-festival",
    naam: "Festival Noord",
    berichten: [{ van: "zij", tekst: vt("Bedankt voor je hulp vorige week, top gedaan! ⭐"), tijd: "16:40" }],
    ongelezen: 0,
    antwoorden: [vt("Graag gedaan! Tot de volgende keer 😊")],
  },
];

/** Antwoord van een bedrijf dat jou net koos, als jij terugschrijft. */
export const DEMO_ANTWOORD_NIEUW = [vt("Fijn! Tot dan 😊"), vt("Mooi, dan zien we je daar.")];

export const DEMO_TEKSTEN = {
  voorbeeld: vt("Voorbeeld van de app"),
  probeer: vt("Probeer het zelf: tik op een klus, reageer of stuur een bericht. Alles is verzonnen, er gaat niets echt de deur uit."),
  opnieuw: vt("Opnieuw beginnen"),
  // Ontdekken
  zoek: vt("Zoek op functie of plaats"),
  sorteer: vt("Sorteer"),
  snel: vt("Snelle filters"),
  uurtarief: vt("Uurtarief"),
  inDeBuurt: vt("Klussen bij jou in de buurt"),
  allesGedaan: vt("Je hebt op alle klussen gereageerd. Kijk bij Mijn klussen hoe het ervoor staat."),
  voorJou: vt("Speciaal voor jou"),
  freelance: vt("Freelance"),
  uitzend: vt("Uitzenden"),
  perUur: vt("/ uur"),
  verdien: vt("Verdien ~ {bedrag}"),
  uurKort: vt("{uren} u"),
  // klus
  terug: vt("Terug"),
  bewaar: vt("Bewaren"),
  tegenbodMogelijk: vt("Tegenbod mogelijk"),
  vastLoon: vt("Vast uurloon"),
  pauze: vt("{min} minuten pauze"),
  geenPauze: vt("Je krijgt geen pauze"),
  plekken: vt("We zoeken {aantal} mensen"),
  overKlus: vt("Over deze klus"),
  reacties: vt("Er zijn {aantal} reacties op deze klus"),
  reageer: vt("Reageer"),
  reactieVerstuurd: vt("Reactie verstuurd · in afwachting"),
  jouwKlus: vt("Dit is jouw klus! 🎉"),
  idMee: vt("Vergeet niet je ID-kaart mee te nemen."),
  // reageren
  reageerKop: vt("Reageer op deze klus"),
  letOp: vt("Let op! Reageer alleen als je zeker weet dat je kunt."),
  beschikbaar: vt("Jouw beschikbaarheid"),
  volledig: vt("Volledige dienst"),
  flexibel: vt("Flexibel"),
  jouwTarief: vt("Jouw uurtarief"),
  tegenbod: vt("Dit wordt een tegenbod. Het bedrijf beslist."),
  uitzendLoon: vt("Bij uitzenden krijg je het vaste uurloon van het uitzendbureau."),
  akkoordOvereenkomst: vt("Ik ga akkoord met de modelovereenkomst"),
  akkoordKleding: vt("Ik houd me aan de kledingvoorschriften"),
  bevestig: vt("Bevestig je reactie"),
  annuleer: vt("Annuleren"),
  vinkAan: vt("Vink eerst allebei de vakjes aan."),
  // meldingen
  verstuurd: vt("Reactie verstuurd. Je hoort het zodra het bedrijf kiest."),
  gekozen: vt("🎉 {bedrijf} heeft jou gekozen!"),
  ingediend: vt("Uren ingediend. Het bedrijf keurt ze nu goed."),
  goedgekeurd: vt("Je uren zijn goedgekeurd 🎉"),
  alleenVoorbeeld: vt("Dit is een voorbeeld: in de echte app vind je hier je eigen gegevens."),
  uitloggenVoorbeeld: vt("Dit is een voorbeeld: uitloggen kan hier niet."),
  // Mijn klussen
  afwachting: vt("In afwachting"),
  uitgekozen: vt("Uitgekozen"),
  archief: vt("Gearchiveerd"),
  leegAfwachting: vt("Nog geen reacties. Kies een klus bij Ontdekken."),
  naarOntdekken: vt("Naar Ontdekken"),
  leegGekozen: vt("Nog geen klussen waarvoor je bent gekozen."),
  wachtOpBedrijf: vt("Het bedrijf kiest binnenkort"),
  betaald: vt("Je bent betaald 💸"),
  vulUrenIn: vt("Vul je uren in →"),
  urenIngediend: vt("Je uren zijn ingediend ✅"),
  urenGoedgekeurd: vt("Je uren zijn goedgekeurd · {bedrag} naar je eigen rekening"),
  // Uren invullen
  urenUitleg: vt("Pas alleen aan wat afwijkt van je in- en uitchecktijden."),
  invullen: vt("Invullen"),
  geenUren: vt("Je hebt geen uren meer in te vullen."),
  gps: vt("Ingecheckt {in} · uitgecheckt {uit}"),
  begin: vt("Begintijd"),
  eind: vt("Eindtijd"),
  pauzeKort: vt("Pauze"),
  minKort: vt("{min} min"),
  gewerkt: vt("Gewerkt"),
  bedrag: vt("Bedrag (excl. btw)"),
  indienen: vt("Uren indienen"),
  urenDuur: vt("{uren} u {min} min"),
  // Chat
  typ: vt("Typ een bericht…"),
  stuur: vt("Versturen"),
  typt: vt("typt…"),
  // Account
  beoordelingen: vt("{aantal} beoordelingen"),
  zesMaanden: vt("Jouw klussen over de laatste 6 maanden"),
  gematcht: vt("Gematchte klussen"),
  nietVoltooid: vt("Niet voltooide klussen"),
  vervanging: vt("Vervanging geregeld"),
  persoonlijk: vt("Persoonlijke gegevens"),
  zakelijk: vt("Zakelijke gegevens"),
  verzekering: vt("Verzekering"),
  facturen: vt("Facturenoverzicht"),
  pushmeldingen: vt("Pushmeldingen"),
  taal: vt("Taal"),
  taalNu: vt("Nederlands"),
  vraag: vt("Ik heb een vraag"),
  uitloggen: vt("Uitloggen"),
  meldingen: vt("Meldingen"),
} as const;

/** De naam van het voorbeeldaccount (verzonnen) en zijn cijfers. */
export const DEMO_ACCOUNT = { naam: "Sam de Vries", letters: "SV", sterren: "4,9", beoordelingen: 23, gematcht: 18, nietVoltooid: 0, vervanging: 1 } as const;

const klusZinnen = (k: DemoKlus) => [k.functie, k.dag, k.kleding, k.omschrijving, ...(k.welkom ? [k.welkom] : [])];

/** Alle zinnen van de voorbeeld-app, voor <SiteZinnen>. */
export const APP_DEMO_ZINNEN: readonly string[] = [
  ...DEMO_TABS.flatMap((t) => [t.naam, t.titel]),
  ...[...DEMO_OPEN, DEMO_GEKOZEN, DEMO_UREN_KLUS, DEMO_ARCHIEF].flatMap(klusZinnen),
  ...DEMO_GESPREKKEN.flatMap((g) => [...g.berichten.map((b) => b.tekst), ...g.antwoorden]),
  ...DEMO_ANTWOORD_NIEUW,
  ...Object.values(DEMO_TEKSTEN),
];
