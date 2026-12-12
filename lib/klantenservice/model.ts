import type { RolTekst } from "@/lib/medewerkers/uitnodiging";

// ---------------------------------------------------------------------------
// De klantenservice-werkplek (/klantenservice) voor medewerkers (12 dec 2026, eigenaar: "een eigen klantenservice-dashboard
// voor medewerkers met uitnodigingslinks"). Het beheer nodigt een medewerker uit per mail (lib/medewerkers); wie op de lijst
// staat, ziet op /klantenservice de zaken, de websitechat, de mailbox van info@, het opzoeken van een account en het
// handboek. Dit bestand is puur (geen KV, geen Prisma): de teksten en de leesregels; het KV-werk staat in store.ts.
// ---------------------------------------------------------------------------

/** KV-sleutel: { [userId]: sinds (ISO) } wie klantenservicemedewerker is */
export const KLANTENSERVICE_SLEUTEL = "systeem:klantenservice";
/** KV-sleutel van de wachtlijst: { [e-mailadres]: MedewerkerUitnodiging } (uitgenodigd, nog geen account) */
export const KLANTENSERVICE_UITNODIGINGEN_SLEUTEL = "systeem:klantenservice-uitnodigingen";

/** Leest de lijst tolerant: een kapotte waarde geeft een lege lijst, rare regels vallen weg. */
export function leesMedewerkerSet(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const uit: Record<string, string> = {};
  for (const [userId, sinds] of Object.entries(raw as Record<string, unknown>)) {
    if (userId && typeof sinds === "string" && sinds) uit[userId] = sinds;
  }
  return uit;
}

export const KLANTENSERVICE_ROL: RolTekst = {
  rol: "klantenservicemedewerker",
  wat:
    "Je helpt werkers en bedrijven die een vraag stellen via de chat op de website, de mail aan info@zekerflex.com of de app. " +
    "Elke vraag is een zaak met een nummer; jij beantwoordt, lost op of geeft door aan ZekerFlex.",
  dashboard: "In je werkplek staan de open zaken, de websitechat, de mailbox, het opzoeken van een account en het handboek met de antwoorden.",
  knopMetAccount: "Naar mijn werkplek",
};

/** De onderdelen van de werkplek, in deze volgorde in het menu. */
export const KLANTENSERVICE_MENU = [
  { href: "/klantenservice", label: "Overzicht" },
  { href: "/klantenservice/zaken", label: "Zaken" },
  { href: "/klantenservice/webchat", label: "Websitechat" },
  { href: "/klantenservice/mail", label: "Mailbox" },
  { href: "/klantenservice/zoeken", label: "Account opzoeken" },
  { href: "/klantenservice/handboek", label: "Handboek" },
] as const;

export interface HandboekAntwoord {
  vraag: string;
  antwoord: string;
}

export interface HandboekDeel {
  titel: string;
  intro?: string;
  punten?: string[];
  antwoorden?: HandboekAntwoord[];
}

/**
 * Het handboek: wat ZekerFlex is, hoe je antwoordt, de vaste antwoorden en wanneer je doorgeeft. Alles wat hier staat, mag een
 * medewerker letterlijk tegen een klant zeggen. Wat niet mag beloven: "zonder risico", een gratis maand voor een bedrijf dat
 * via een verkoper kwam, of uitspraken over een geschil over uren (dat beslist ZekerFlex).
 */
export const HANDBOEK: HandboekDeel[] = [
  {
    titel: "Wat is ZekerFlex",
    intro: "In drie zinnen, zo leg je het uit:",
    punten: [
      "ZekerFlex is een platform waar bedrijven diensten plaatsen en werkers (zzp'ers en flexwerkers) daarop reageren. Het bedrijf kiest wie het wordt.",
      "Na de dienst dient de werker zijn uren in; het bedrijf keurt ze goed. ZekerFlex regelt de uitbetaling aan de werker en de factuur aan het bedrijf.",
      "Geen abonnement en geen vaste kosten: een bedrijf betaalt alleen per gewerkt uur, achteraf. Voor werkers is ZekerFlex gratis.",
    ],
  },
  {
    titel: "Zo werk je een vraag af (vier stappen)",
    punten: [
      "1. Lees eerst de hele vraag en kijk in het gesprek of de mail wat er al is geantwoord. Zoek het account op als het om een bedrijf of werker gaat.",
      "2. Antwoord in gewoon Nederlands, in de taal van de klant als dat Engels is. Eén vraag, één duidelijk antwoord. Noem het zaaknummer als de klant dat heeft.",
      "3. Lukt het niet in één antwoord? Zeg wat je gaat doen en wanneer de klant iets hoort. Beloof niets wat niet in dit handboek staat.",
      "4. Klaar? Zet de zaak op Opgelost. Weet je het niet of gaat het om geld, uren, een geschil of een klacht: escaleer naar ZekerFlex.",
    ],
  },
  {
    titel: "Toon",
    punten: [
      "Vriendelijk, kort en concreet. Begin met het antwoord, niet met een excuus.",
      "Je schrijft 'je' en 'jij'. Geen vakjargon: 'uren goedkeuren', niet 'timesheet approven'.",
      "Boos of ontevreden? Benoem het ('Ik snap dat dit vervelend is'), los op wat je kunt en escaleer de rest.",
    ],
  },
  {
    titel: "Vaste antwoorden",
    antwoorden: [
      { vraag: "Hoe plaats ik als bedrijf een dienst?", antwoord: "Log in op zekerflex.com/werkgever en kies 'Dienst plaatsen'. Vul plaats, datum, tijd en tarief in. Werkers reageren; jij kiest wie het wordt." },
      { vraag: "Wat kost ZekerFlex voor een bedrijf?", antwoord: "Geen abonnement en geen vaste kosten. Je betaalt per gewerkt uur, achteraf op factuur. Het tarief staat bij het plaatsen van de dienst." },
      { vraag: "Wanneer krijg ik als werker mijn geld?", antwoord: "Zodra het bedrijf je uren heeft goedgekeurd, zet ZekerFlex de uitbetaling klaar. Je ziet de stand in de app onder Verdiensten." },
      { vraag: "Het bedrijf keurt mijn uren niet goed.", antwoord: "Vraag het bedrijf om de uren in de app goed te keuren; wij kunnen het bedrijf daar ook aan herinneren. Is er onenigheid over het aantal uren, dan start je in de app een geschil. ZekerFlex beslist daarover; wij doen daar als klantenservice geen uitspraak over." },
      { vraag: "Ik kan niet inloggen.", antwoord: "Gebruik 'Wachtwoord vergeten' op zekerflex.com/login; de mail komt binnen een paar minuten. Niets ontvangen? Kijk in de spam en controleer het e-mailadres. Zoek het account op om te zien welk adres erbij hoort." },
      { vraag: "Ik wil mijn account verwijderen.", antwoord: "Dat kan zelf in de app onder Account → Account verwijderen, of via zekerflex.com/account-verwijderen. ZekerFlex bewaart alleen wat de wet verplicht (zoals facturen)." },
      { vraag: "Mag ik als 16-jarige werken via ZekerFlex?", antwoord: "Ja, vanaf 13 jaar met regels per leeftijd; een ouder geeft toestemming via de link in de app. De regels staan in de app bij het aanmelden." },
      { vraag: "Ik heb een klacht.", antwoord: "Dat vinden we vervelend. Schrijf op wat er is gebeurd; wij geven het meteen door aan ZekerFlex en je hoort zo snel mogelijk van ons. (Escaleer de zaak meteen.)" },
    ],
  },
  {
    titel: "Altijd doorgeven aan ZekerFlex (escaleren)",
    punten: [
      "Alles over geld dat niet klopt: een factuur, een uitbetaling, een terugbetaling.",
      "Een geschil over uren, een klacht over een werker of een bedrijf, of iets wat op fraude lijkt.",
      "Vragen van de pers, van een advocaat, van de politie of van een toezichthouder.",
      "Een verzoek om persoonsgegevens: wij geven nooit gegevens van de één aan de ander.",
    ],
  },
  {
    titel: "Dit beloof je nooit",
    punten: [
      "'Zonder risico' of 'gegarandeerd'. Wel: hoe het werkt en wat de klant zelf kan doen.",
      "Een gratis maand of korting die niet op de site staat.",
      "Een uitkomst van een geschil, of wanneer precies een uitbetaling op de rekening staat.",
    ],
  },
];

// ---------------------------------------------------------------------------
// De inbox (12 dec 2026, eigenaar: één inbox met alle kanalen, zoals bij een grote klantenservice): elk gesprek uit de
// websitechat, de mail aan info@, de telefoon en de chat in de app staat in één lijst. Wat de medewerker erbij zet
// (toewijzing, labels, volgen, uitstellen, notities, gesloten) staat per gesprek in KV (lib/klantenservice/gesprekken.ts).
// ---------------------------------------------------------------------------

export type Kanaal = "webchat" | "mail" | "telefoon" | "app";
export const KANAAL_LABEL: Record<Kanaal, string> = { webchat: "Websitechat", mail: "E-mail", telefoon: "Telefoon", app: "Chat in de app" };

/** De teams (afdelingen) waar een gesprek bij kan horen; een gesprek hoort bij hooguit één team. */
export const TEAMS = ["Support", "Facturen", "Onboarding", "Sales", "Storing"] as const;
export type Team = (typeof TEAMS)[number];

/** De labels (pilletjes) met hun kleur; "Spoed" is rood, "Terugbelverzoek" groen. */
export const LABELS: { naam: string; toon: "rood" | "groen" | "blauw" | "paars" | "grijs" | "oranje" }[] = [
  { naam: "Spoed", toon: "rood" },
  { naam: "Terugbelverzoek", toon: "groen" },
  { naam: "Vraag", toon: "blauw" },
  { naam: "Klacht", toon: "oranje" },
  { naam: "Storing", toon: "paars" },
  { naam: "Factuur", toon: "grijs" },
  { naam: "Uren", toon: "blauw" },
  { naam: "Account", toon: "grijs" },
];
export const LABEL_NAMEN = LABELS.map((l) => l.naam);

export interface GesprekNotitie {
  door: string;
  doorNaam: string;
  tekst: string;
  op: string;
}

/** Wat de medewerkers bij een gesprek zetten; de inhoud van het gesprek zelf staat in het kanaal. */
export interface GesprekMeta {
  /** userId van de medewerker, of null */
  toegewezenAan: string | null;
  team: Team | null;
  labels: string[];
  /** userIds die dit gesprek volgen */
  volgers: string[];
  /** uitgesteld tot (ISO), of null */
  uitgesteldTot: string | null;
  geslotenOp: string | null;
  notities: GesprekNotitie[];
  bijgewerktOp: string;
}

export const LEGE_META = (nu: string): GesprekMeta => ({ toegewezenAan: null, team: null, labels: [], volgers: [], uitgesteldTot: null, geslotenOp: null, notities: [], bijgewerktOp: nu });

/** Het id van een gesprek in de inbox: kanaal plus het id in dat kanaal, bijvoorbeeld "mail:4821" of "webchat:abc…". */
export const gesprekId = (kanaal: Kanaal, bronId: string | number): string => `${kanaal}:${bronId}`;
export function leesGesprekId(id: unknown): { kanaal: Kanaal; bronId: string } | null {
  if (typeof id !== "string") return null;
  const i = id.indexOf(":");
  if (i <= 0) return null;
  const kanaal = id.slice(0, i) as Kanaal;
  const bronId = id.slice(i + 1);
  if (!Object.hasOwn(KANAAL_LABEL, kanaal) || !bronId || bronId.length > 120 || !/^[^\s/\\]+$/.test(bronId)) return null;
  return { kanaal, bronId };
}

/** Leest de meta tolerant: alles wat ontbreekt of kapot is, wordt de lege waarde. */
export function leesGesprekMeta(raw: unknown, nu: string): GesprekMeta {
  const leeg = LEGE_META(nu);
  if (!raw || typeof raw !== "object") return leeg;
  const o = raw as Record<string, unknown>;
  const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
  const team = str(o.team);
  return {
    toegewezenAan: str(o.toegewezenAan),
    team: TEAMS.find((t) => t === team) ?? null,
    labels: Array.isArray(o.labels) ? o.labels.filter((l): l is string => typeof l === "string" && LABEL_NAMEN.includes(l)) : [],
    volgers: Array.isArray(o.volgers) ? o.volgers.filter((v): v is string => typeof v === "string" && !!v) : [],
    uitgesteldTot: str(o.uitgesteldTot),
    geslotenOp: str(o.geslotenOp),
    notities: Array.isArray(o.notities)
      ? o.notities
          .filter((n): n is Record<string, unknown> => !!n && typeof n === "object")
          .map((n) => ({ door: str(n.door) ?? "", doorNaam: str(n.doorNaam) ?? "Medewerker", tekst: str(n.tekst) ?? "", op: str(n.op) ?? nu }))
          .filter((n) => n.tekst)
      : [],
    bijgewerktOp: str(o.bijgewerktOp) ?? nu,
  };
}

/** Een gesprek dat is uitgesteld tot een moment dat nog niet voorbij is, staat niet in de gewone lijst. */
export const isUitgesteld = (m: GesprekMeta, nu: number): boolean => !!m.uitgesteldTot && Date.parse(m.uitgesteldTot) > nu;

/** Hoe lang geleden, kort: "12 sec", "2 min", "3 u", "gisteren", "4 dec". */
export function geledenKort(iso: string | null | undefined, nu: number = Date.now()): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const s = Math.max(0, Math.round((nu - t) / 1000));
  if (s < 60) return `${s} sec`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const u = Math.round(m / 60);
  if (u < 24) return `${u} u`;
  const d = Math.round(u / 24);
  if (d === 1) return "gisteren";
  if (d < 7) return `${d} d`;
  return new Date(t).toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "short" });
}

/** Initialen voor een ronde avatar: "Jan de Vries" → "JV", "info@x.nl" → "I". */
export function initialen(naam: string): string {
  const delen = naam.trim().replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  if (delen.length === 0) return "?";
  const eerste = delen[0]?.[0] ?? "";
  const laatste = delen.length > 1 ? (delen[delen.length - 1]?.[0] ?? "") : "";
  return (eerste + laatste).toUpperCase();
}
