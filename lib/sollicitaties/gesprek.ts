import { amsterdamClock, amsterdamDagLabel, amsterdamDayKey } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Beheer → Sollicitaties → "Gesprekken en medewerkers" (29 dec 2026, eigenaar: "in het dashboard aanmaken voor
// sollicitaties en werknemers, met notities, zodat ik een account kan aanmaken en tijdens het gesprek de vragen kan
// zien en een en ander kan noteren").
//
// Dit bestand is puur (geen prisma, kv, mail of zod): de pagina (server) en het scherm (client) delen het. Het bevat
// de kandidaat zoals hij bewaard wordt, het gespreksscript per functie en de kleine hulpjes eromheen. Het bewaren zelf
// staat in lib/sollicitaties/kandidaten.ts.
//
// Bedragen komen nooit uit dit bestand: de pagina geeft ze mee (MODEL_C uit lib/sales-partners/model.ts en de
// platformkosten uit lib/pricing/tiers.ts), zodat het script niet uit de pas loopt met het belpakket en /werken-bij.
// ---------------------------------------------------------------------------

export type KandidaatFunctie = "verkoper" | "klantenservice" | "anders";
export const FUNCTIES: KandidaatFunctie[] = ["verkoper", "klantenservice", "anders"];
export const FUNCTIE_LABEL: Record<KandidaatFunctie, string> = {
  verkoper: "Verkoper (per lead)",
  klantenservice: "Klantenservice",
  anders: "Andere functie",
};

export type KandidaatStatus = "nieuw" | "gepland" | "gesproken" | "twijfelt" | "aangenomen" | "afgewezen" | "gestopt";
export const STATUSSEN: KandidaatStatus[] = ["nieuw", "gepland", "gesproken", "twijfelt", "aangenomen", "afgewezen", "gestopt"];
export const STATUS_LABEL: Record<KandidaatStatus, string> = {
  nieuw: "Nieuw",
  gepland: "Gesprek gepland",
  gesproken: "Gesproken",
  twijfelt: "Twijfelt nog",
  aangenomen: "Aangenomen",
  afgewezen: "Past niet",
  gestopt: "Gestopt",
};
/** Kleur volgens het vaste kleurensysteem: blauw gepland, amber wacht op jou, groen gedaan, rood probleem. */
export const STATUS_TOON: Record<KandidaatStatus, "neutral" | "plan" | "warn" | "ok" | "crit"> = {
  nieuw: "warn",
  gepland: "plan",
  gesproken: "warn",
  twijfelt: "warn",
  aangenomen: "ok",
  afgewezen: "neutral",
  gestopt: "neutral",
};

/** De drie mappen in de lijst. */
export type KandidaatMap = "kandidaten" | "medewerkers" | "afgerond";
export const MAPPEN: KandidaatMap[] = ["kandidaten", "medewerkers", "afgerond"];
export const MAP_LABEL: Record<KandidaatMap, string> = { kandidaten: "Kandidaten", medewerkers: "Medewerkers", afgerond: "Afgerond" };
export function mapVan(status: KandidaatStatus): KandidaatMap {
  if (status === "aangenomen") return "medewerkers";
  if (status === "afgewezen" || status === "gestopt") return "afgerond";
  return "kandidaten";
}

export interface Notitie {
  id: string;
  /** ISO */
  at: string;
  tekst: string;
}

export interface Kandidaat {
  id: string;
  /** ISO */
  aangemaakt: string;
  /** ISO */
  bijgewerkt: string;
  naam: string;
  email?: string;
  telefoon?: string;
  functie: KandidaatFunctie;
  /** Waar de kandidaat vandaan komt, bijvoorbeeld "Indeed" of "Website". */
  bron: string;
  status: KandidaatStatus;
  /** ISO: het moment van het gesprek. */
  afspraak?: string;
  /** Wat je per vraag opschreef: vraag-id → tekst. */
  antwoorden: Record<string, string>;
  /** Aangevinkte rode vlaggen (id's uit het script). */
  vlaggen: string[];
  /** Losse notities, de nieuwste bovenaan. */
  notities: Notitie[];
  /** ISO: het moment dat de uitnodiging voor een account is gemaild. */
  uitgenodigdOp?: string;
  /** Id van de open sollicitatie op de site waar deze kandidaat uit komt. */
  sollicitatieId?: string;
}

export const MAX_NAAM = 120;
export const MAX_BRON = 60;
export const MAX_ANTWOORD = 2000;
export const MAX_NOTITIE = 4000;
export const MAX_NOTITIES = 200;
export const MAX_KANDIDATEN = 500;

/** Sollicitatiegegevens bewaren we zes maanden (zelfde termijn als de open sollicitatie op de site). */
export const BEWAAR_MAANDEN = 6;

/** Zoveel minuten vóór een gesprek krijgen de beheerders een melding (lib/sollicitaties/herinnering.ts). */
export const HERINNER_MINUTEN = 30;

/** Mag deze kandidaat weg? Alleen wie niet is aangenomen, zes maanden na de laatste wijziging. */
export function bewaartermijnVoorbij(k: Pick<Kandidaat, "status" | "bijgewerkt">, nu: Date): boolean {
  if (k.status === "aangenomen") return false;
  const d = new Date(k.bijgewerkt);
  if (Number.isNaN(d.getTime())) return false;
  const grens = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + BEWAAR_MAANDEN, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()));
  return nu.getTime() > grens.getTime();
}

/** "dinsdag 30 december, 11:30" in Nederlandse tijd; "" zonder afspraak. */
export function afspraakLabel(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${amsterdamDagLabel(amsterdamDayKey(d))}, ${amsterdamClock(d)}`;
}

/** "29 dec, 14:05" voor bij een notitie. */
export function momentKort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dag = d.toLocaleDateString("nl-NL", { day: "numeric", month: "short", timeZone: "Europe/Amsterdam" });
  return `${dag}, ${amsterdamClock(d)}`;
}

export const voornaamVan = (naam: string): string => naam.trim().split(/\s+/)[0] ?? "";

/** Volgorde in de lijst: eerst wie een afspraak heeft (de eerste bovenaan), daarna de laatst gewijzigde. */
export function sorteerKandidaten(lijst: Kandidaat[]): Kandidaat[] {
  return [...lijst].sort((a, b) => {
    if (a.afspraak && b.afspraak) return a.afspraak < b.afspraak ? -1 : a.afspraak > b.afspraak ? 1 : 0;
    if (a.afspraak) return -1;
    if (b.afspraak) return 1;
    return a.bijgewerkt < b.bijgewerkt ? 1 : a.bijgewerkt > b.bijgewerkt ? -1 : 0;
  });
}

// ---------------------------------------------------------------------------
// Het script
// ---------------------------------------------------------------------------

export interface ScriptVraag {
  id: string;
  vraag: string;
  /** Waarom je dit vraagt, of waar je op let. */
  hint?: string;
}

export interface ScriptVlag {
  id: string;
  tekst: string;
}

export interface ScriptBlok {
  id: string;
  titel: string;
  /** Zinnen die je zo kunt uitspreken. */
  zeg?: string[];
  /** Punten om te noemen of te onthouden. */
  punten?: string[];
  /** Vragen met een eigen notitieveld. */
  vragen?: ScriptVraag[];
  /** Aan te vinken: dan past het niet. */
  vlaggen?: ScriptVlag[];
  /** Niet hardop zeggen: alleen voor wie het gesprek voert. */
  alleenVoorJou?: boolean;
}

/** Wat het script van buiten krijgt; de pagina vult het in. */
export interface ScriptGegevens {
  /** Voornaam van de kandidaat; leeg mag. */
  voornaam: string;
  /** Voornaam van wie het gesprek voert; leeg mag. */
  gespreksleider: string;
  /** Waar de kandidaat vandaan komt ("Indeed", "Website"); leeg mag. */
  bron: string;
  /** "€ 30" */
  bedragPerLead: string;
  /** 8 */
  urenVoorLead: number;
  /** "€ 3,50" */
  platformkostenPerUur: string;
  /** "€ 300" (10 leads) */
  voorbeeldTien: string;
  /** "€ 900" (30 leads) */
  voorbeeldDertig: string;
  /** uitzendbureau@zekerflex.com */
  factuurAdres: string;
}

const OVER_JEZELF: ScriptVraag = { id: "over-jezelf", vraag: "Kun je iets over jezelf vertellen?", hint: "Laat hem of haar eerst praten. Wat doet de kandidaat nu, en waarom reageerde hij op de vacature?" };

function opening(g: ScriptGegevens, metVerdienen = true): ScriptBlok {
  const naam = g.voornaam ? `Hoi ${g.voornaam}` : "Hoi";
  const ik = g.gespreksleider ? `met ${g.gespreksleider} van ZekerFlex` : "je spreekt met ZekerFlex";
  const via = /indeed/i.test(g.bron) ? "Je reageerde op onze vacature op Indeed." : "Je hebt bij ons gesolliciteerd.";
  return {
    id: "opening",
    titel: "1. Opening",
    zeg: [
      `${naam}, ${ik}. Fijn dat je even tijd hebt vrijgemaakt.`,
      `${via} Ik vertel je zo wat voor werk het is${metVerdienen ? " en wat je ermee verdient" : ""}.`,
      "Maar eerst ben ik benieuwd naar jou. Kun je iets over jezelf vertellen?",
    ],
  };
}

function watIsZekerFlex(g: ScriptGegevens): ScriptBlok {
  return {
    id: "zekerflex",
    titel: "3. Wat ZekerFlex is",
    zeg: [
      "ZekerFlex is een app waarin bedrijven losse diensten plaatsen. Werkers reageren erop, het bedrijf kiest wie het wordt en keurt na afloop de uren goed.",
      `Het bedrijf betaalt geen abonnement. Alleen ${g.platformkostenPerUur} per gewerkt uur aan ZekerFlex, plus het tarief van de werker, en pas na het werk.`,
      "ZekerFlex bemiddelt alleen: wij brengen bedrijven en werkers bij elkaar. De werker is niet bij ons in dienst.",
    ],
  };
}

function scriptVerkoper(g: ScriptGegevens): ScriptBlok[] {
  return [
    opening(g),
    {
      id: "vragen",
      titel: "2. Jouw vragen",
      vragen: [
        OVER_JEZELF,
        { id: "woonplaats", vraag: "Waar woon je, en in welke steden wil je bedrijven benaderen?", hint: "Het gaat om de bedrijven die hij belt of bezoekt, niet om waar hij zelf werkt. Onze werkers zitten vooral in Amsterdam en Rotterdam: een bedrijf daar krijgt zijn dienst het snelst gevuld, dus daar verdient hij het snelst." },
        { id: "kvk", vraag: "Sta je als zzp'er ingeschreven bij de KvK?", hint: "We werken alleen met zzp'ers. Geen KvK? Inschrijven kost ongeveer € 85, eenmalig." },
        { id: "ervaring", vraag: "Heb je eerder verkocht, of bedrijven gebeld?", hint: "Ervaring is mooi meegenomen, maar geen eis." },
        { id: "netwerk", vraag: "Ken je ondernemers in de horeca, logistiek, evenementen of schoonmaak?", hint: "Met een eigen netwerk heeft hij het snelst zijn eerste lead." },
        { id: "tijd", vraag: "Hoeveel tijd per week wil je erin steken?", hint: "Er is geen target, maar zo kun je samen eerlijk rekenen wat het oplevert." },
        { id: "per-lead", vraag: "Vind je het goed om per lead te verdienen, zonder vast loon?", hint: "De belangrijkste vraag. Zoekt iemand zekerheid of een uurloon, dan past het niet." },
        { id: "start", vraag: "Wanneer kun je beginnen?" },
      ],
    },
    watIsZekerFlex(g),
    {
      id: "werk",
      titel: "4. Zo werkt het: vier stappen",
      zeg: ["Het werk gaat in vier stappen. Die staan ook in je eigen dashboard."],
      punten: [
        "Vinden: je zoekt bedrijven die nu mensen nodig hebben. Je registreert het bedrijf eerst in je dashboard, daarna bel je of loop je binnen.",
        "Gesprek: je vraagt naar een echte dienst. Welke dag, hoeveel mensen, van hoe laat tot hoe laat?",
        "Uitnodigen: met één knop in je dashboard krijgt het bedrijf een mail met een link. Meldt het zich via die link aan, dan staat het op jouw naam.",
        `De eerste ${g.urenVoorLead} uur: je belt na de eerste dienst. Bij ${g.urenVoorLead} goedgekeurde uren is de lead geldig.`,
        "Goede branches: horeca, logistiek en magazijn, evenementen en schoonmaak. Beveiliging doen we niet.",
      ],
    },
    {
      id: "geld",
      titel: "5. Wat je verdient",
      zeg: [
        `Je krijgt ${g.bedragPerLead} per bedrijf dat jij aanbrengt. Dat is eenmalig, zodra dat bedrijf ${g.urenVoorLead} uur heeft laten werken en die uren heeft goedgekeurd.`,
        "Er is geen uurloon, geen reiskostenvergoeding en geen vaste vergoeding. Daar staat tegenover: geen target, en beginnen kost je niets.",
        `Een rekenvoorbeeld: 10 geldige leads in een maand is ${g.voorbeeldTien}, 30 leads is ${g.voorbeeldDertig}.`,
        `Aan het eind van de maand mail je je factuur naar ${g.factuurAdres}. Binnen 14 dagen staat het op je rekening.`,
      ],
      punten: ["Alle bedragen zijn exclusief btw.", `De ${g.urenVoorLead} uur mogen verdeeld zijn over meer diensten.`],
    },
    {
      id: "eerlijk",
      titel: "6. Eerlijk over hoe het nu staat",
      zeg: [
        "We zijn net begonnen. Er staan veel werkers in de app, maar nog weinig bedrijven. Daarom zoeken we verkopers: jij haalt de eerste bedrijven binnen.",
        `Hoe snel je je eerste ${g.bedragPerLead} hebt, hangt af van wanneer het bedrijf zijn eerste dienst plant. Reken op een paar weken.`,
      ],
      punten: ["Vraagt de kandidaat hoeveel bedrijven het nu gebruiken? Zeg eerlijk dat jullie net gestart zijn. Noem geen aantal."],
    },
    {
      id: "verwachten",
      titel: "7. Wat je van de verkoper verwacht",
      punten: [
        "Hij werkt als zzp'er, met een KvK-nummer.",
        "Hij registreert elk bedrijf in het dashboard vóór het eerste contact.",
        "Hij belt of loopt binnen. Geen massamail en geen berichten aan mensen die hij niet kent.",
        "Hij belooft alleen wat op zekerflex.com staat: geen korting, geen gratis maand en geen garantie dat elke dienst gevuld wordt.",
        "Hij belt het bedrijf na de eerste dienst.",
        "Wil hij een eigen bedrijf, of een bedrijf van familie of huisgenoten aanbrengen, dan meldt hij dat eerst. Zonder ons akkoord per mail vooraf telt het niet.",
        "Had het bedrijf al een account bij ZekerFlex, of had een andere verkoper het al geregistreerd, dan telt het niet.",
      ],
    },
    {
      id: "vlaggen",
      titel: "8. Dan past het niet",
      vlaggen: [
        { id: "vast-loon", tekst: "Wil een vast loon, uurloon of voorschot" },
        { id: "geen-kvk", tekst: "Wil zich niet inschrijven bij de KvK" },
        { id: "lijst", tekst: "Wil eerst een lijst met werkers of bedrijven" },
        { id: "massamail", tekst: "Wil massaal mailen of appen" },
        { id: "tientallen", tekst: "Belooft meteen tientallen bedrijven" },
      ],
    },
    {
      id: "afsluiten",
      titel: "9. Afsluiten",
      zeg: [
        "Zegt de kandidaat ja: \"Mooi! Ik stuur je vandaag een mail met het contract, een formulier voor je gegevens en een uitleg over hoe je start. Stuur het formulier en het getekende contract terug, dan zet ik je dashboard aan.\"",
        "Twijfelt de kandidaat: \"Geen probleem. Ik stuur je de uitleg per mail, dan kun je het rustig lezen. Ik bel je over een paar dagen terug.\"",
      ],
    },
    {
      id: "voor-jou",
      titel: "Alleen voor jou",
      alleenVoorJou: true,
      punten: [
        "Eerste klus gratis: op de site staat dat de eerste klus van een bedrijf geen platformkosten kost. Een bedrijf dat via een verkoper komt, krijgt die korting niet. Vraagt de kandidaat ernaar, zeg dan: \"Die actie geldt niet als een bedrijf via jou komt.\"",
        "Vraag geen kopie van een paspoort en geen BSN. Voor een zzp'er met KvK is dat niet nodig.",
        "Het contract is een voorbeeld in gewone taal. Er heeft geen jurist naar gekeken.",
        "Schrijf in de notities alleen op wat met het werk te maken heeft.",
      ],
    },
  ];
}

function scriptAlgemeen(g: ScriptGegevens, functie: KandidaatFunctie): ScriptBlok[] {
  const klantenservice = functie === "klantenservice";
  return [
    opening(g, !klantenservice),
    {
      id: "vragen",
      titel: "2. Jouw vragen",
      vragen: [
        OVER_JEZELF,
        { id: "ervaring", vraag: klantenservice ? "Heb je eerder klanten geholpen, per telefoon, mail of chat?" : "Welke ervaring heb je die bij dit werk past?" },
        { id: "tijd", vraag: "Hoeveel uur per week ben je beschikbaar, en op welke dagen?" },
        { id: "taal", vraag: "Welke talen spreek en schrijf je goed?", ...(klantenservice ? { hint: "Nederlands is nodig; Engels, Pools, Roemeens of Oekraïens is een pluspunt." } : {}) },
        { id: "vorm", vraag: "Werk je als zzp'er, of zoek je iets in loondienst?", hint: "Beloof niets over een contract of een vast aantal uren voordat je het zeker weet." },
        { id: "start", vraag: "Wanneer kun je beginnen?" },
      ],
    },
    watIsZekerFlex(g),
    {
      id: "werk",
      titel: "4. Het werk",
      punten: klantenservice
        ? [
            "Je helpt werkers en bedrijven in één inbox: chat op de site, mail, telefoon en de chat in de app.",
            "Je werkt vanuit huis, met een eigen inlog op zekerflex.com/klantenservice.",
            "Er is een handboek met vaste antwoorden. Weet je iets niet, dan zet je het door.",
          ]
        : ["Vertel in je eigen woorden wat het werk is, hoeveel uur het is en wat het oplevert."],
    },
    {
      id: "afsluiten",
      titel: "5. Afsluiten",
      zeg: ["Dank je voor het gesprek. Ik laat je uiterlijk over een paar dagen weten hoe we verder gaan."],
    },
    {
      id: "voor-jou",
      titel: "Alleen voor jou",
      alleenVoorJou: true,
      punten: ["Vraag geen kopie van een paspoort en geen BSN in dit gesprek.", "Schrijf in de notities alleen op wat met het werk te maken heeft."],
    },
  ];
}

/** Het script voor het gesprek met deze kandidaat. */
export function gesprekScript(functie: KandidaatFunctie, g: ScriptGegevens): ScriptBlok[] {
  return functie === "verkoper" ? scriptVerkoper(g) : scriptAlgemeen(g, functie);
}

/** Alle vraag-id's en vlag-id's die in een van de scripts voorkomen (de server neemt alleen die aan). */
export function scriptSleutels(): { vragen: Set<string>; vlaggen: Set<string> } {
  const leeg: ScriptGegevens = { voornaam: "", gespreksleider: "", bron: "", bedragPerLead: "", urenVoorLead: 0, platformkostenPerUur: "", voorbeeldTien: "", voorbeeldDertig: "", factuurAdres: "" };
  const vragen = new Set<string>();
  const vlaggen = new Set<string>();
  for (const functie of FUNCTIES) {
    for (const blok of gesprekScript(functie, leeg)) {
      for (const v of blok.vragen ?? []) vragen.add(v.id);
      for (const v of blok.vlaggen ?? []) vlaggen.add(v.id);
    }
  }
  return { vragen, vlaggen };
}

/** Waar "Account aanmaken" heen gaat: de bestaande uitnodiging per mail van Beheer. null = geen eigen werkplek. */
export function uitnodigApi(functie: KandidaatFunctie): { api: string; werkplek: string } | null {
  if (functie === "verkoper") return { api: "/api/admin/sales-partners", werkplek: "zekerflex.com/partner" };
  if (functie === "klantenservice") return { api: "/api/admin/klantenservice", werkplek: "zekerflex.com/klantenservice" };
  return null;
}
