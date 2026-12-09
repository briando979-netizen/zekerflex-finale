// ---------------------------------------------------------------------------
// Zaken van de klantenservice (9 dec 2026, eigenaar: "hetzelfde principe als een grote klantenservice: een zaaknummer,
// de analyse van vraag en oplossing, hoe snel er is geantwoord, of het klopte en vriendelijk was, en escalatie naar
// ZekerFlex"). Elke vraag in de supportchat, elk geschil over uren en elk telefoongesprek krijgt één zaak met een nummer
// en een stand. Na afloop meet ZekerFlex de reactietijd en beoordeelt de assistent het antwoord (lib/zaken/analyse.ts);
// de klant geeft een cijfer van 0 tot 10 (NPS). Puur bestand: geen opslag, ook de schermen importeren dit.
// ---------------------------------------------------------------------------

export type ZaakBron = "chat" | "geschil" | "telefoon" | "mail";
export type ZaakStatus = "open" | "geescaleerd" | "opgelost";

export const BRON_LABEL: Record<ZaakBron, string> = { chat: "Chat", geschil: "Geschil over uren", telefoon: "Telefoon", mail: "E-mail" };
export const STATUS_LABEL: Record<ZaakStatus, string> = { open: "Open", geescaleerd: "Bij ZekerFlex (geëscaleerd)", opgelost: "Opgelost" };

/** De stemming van de klant, zoals de assistent die uit het gesprek leest. */
export type Stemming = "tevreden" | "neutraal" | "ontevreden" | "boos";
export const STEMMINGEN: readonly Stemming[] = ["tevreden", "neutraal", "ontevreden", "boos"];
export const STEMMING_LABEL: Record<Stemming, string> = { tevreden: "Tevreden", neutraal: "Neutraal", ontevreden: "Ontevreden", boos: "Boos" };

/** Een stemming uit het antwoord van het model; iets onbekends is geen stemming (undefined), nooit een gok. */
export function leesStemming(v: unknown): Stemming | undefined {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  return STEMMINGEN.find((x) => x === s);
}

/** Het oordeel van de assistent over de afhandeling. Cijfers van 1 (slecht) tot 5 (uitstekend). */
export interface ZaakAnalyse {
  op: string;
  /** de vraag van de klant in één zin */
  vraag: string;
  /** wat er is geantwoord of besloten, in één zin */
  oplossing: string;
  /** klopte het antwoord met de regels en de kennisbank van ZekerFlex */
  juist: number;
  empathie: number;
  duidelijk: number;
  /** is de vraag volgens de assistent echt beantwoord */
  beantwoord: boolean;
  /** wat de volgende keer beter kan, één of twee zinnen */
  beter: string;
  /** hoe een goed, klantgericht antwoord eruit had gezien */
  voorbeeld: string;
  /** de stemming van de klant aan het begin en aan het einde van het gesprek (9 dec 2026; ontbreekt bij oudere oordelen) */
  stemmingBegin?: Stemming | undefined;
  stemmingEinde?: Stemming | undefined;
}

/** Wat de klok zegt, los van het oordeel. Seconden; null = niet te meten (bijvoorbeeld nog geen antwoord). */
export interface ZaakMeting {
  eersteReactieSec: number | null;
  eersteMensSec: number | null;
  doorlooptijdSec: number | null;
  berichtenKlant: number;
  berichtenZekerflex: number;
  door: "assistent" | "medewerker" | "beide" | "niemand";
}

export interface Zaak {
  id: string;
  /** ZF-26-000123: voor de klant en voor de medewerker hetzelfde nummer */
  nummer: string;
  bron: ZaakBron;
  /** het gesprek (threadId), het geschil (disputeId), het telefoongesprek (callId) of de mail (Message-ID) */
  bronId: string;
  status: ZaakStatus;
  /** wie de vraag stelde (userId); null bij een beller zonder account */
  eigenaarId: string | null;
  /** het bedrijf waar de zaak bij hoort, als dat er is */
  tenantId: string | null;
  onderwerp: string;
  aangemaaktOp: string;
  bijgewerktOp: string;
  // de velden hieronder mogen ook uitdrukkelijk undefined zijn: zo wist werkZaakBij ze bij heropenen
  opgelostOp?: string | undefined;
  /** userId van de medewerker, of "automatisch" / "assistent" */
  opgelostDoor?: string | undefined;
  /** wanneer de klant om een cijfer is gevraagd, en het cijfer (0-10) */
  npsGevraagdOp?: string | undefined;
  nps?: { score: number; op: string } | undefined;
  meting?: ZaakMeting | undefined;
  analyse?: ZaakAnalyse | undefined;
  /** hoe vaak de beoordeling is geprobeerd (na drie keer stopt de ronde) */
  analysePogingen?: number | undefined;
  /** bij een mail: de afzender, gemaskeerd ("j***@gmail.com"); het volledige adres staat alleen in de mailbox */
  afzender?: string | undefined;
  /** interne notitie van een medewerker */
  notitie?: string | undefined;
}

export function zaakNummer(volgnummer: number, nu: Date = new Date()): string {
  return `ZF-${String(nu.getUTCFullYear()).slice(-2)}-${String(volgnummer).padStart(6, "0")}`;
}

export const isZaakNummer = (s: string): boolean => /^ZF-\d{2}-\d{6,}$/.test(s);

/** Zo lang na "opgelost" gaat een nieuw bericht nog bij dezelfde zaak verder (heropenen) in plaats van een nieuwe. */
export const HEROPEN_MS = 24 * 3_600_000;
/** Zo lang stil in de chat: de zaak sluit vanzelf. */
export const VANZELF_DICHT_MS = 72 * 3_600_000;
/** Zo lang na de vraag telt een los cijfer in de chat nog als antwoord op "welk cijfer geef je ons". */
export const NPS_VENSTER_MS = 7 * 86_400_000;

/** Is dit bericht alleen een cijfer van 0 tot 10? Dan is het het antwoord op de vraag om een cijfer. */
export function leesNpsCijfer(tekst: string): number | null {
  const m = /^\s*(10|[0-9])\s*[.!]?\s*$/.exec(tekst);
  return m ? Number(m[1]) : null;
}

/** Het onderwerp van een zaak: het begin van de vraag, op één regel. */
export function onderwerpUit(tekst: string, max = 90): string {
  const t = tekst.replace(/\s+/g, " ").trim();
  if (!t) return "Vraag aan ZekerFlex";
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

export interface MeetBericht {
  at: string;
  /** klant = wie de vraag stelde · assistent = de AI · mens = een medewerker */
  wie: "klant" | "assistent" | "mens";
}

/**
 * De klok van een zaak uit de berichten binnen de zaak (oud naar nieuw): hoe snel kwam het eerste antwoord, hoe snel de
 * eerste medewerker, en hoe lang duurde het tot "opgelost".
 */
export function meet(berichten: readonly MeetBericht[], begin: string, einde: string | null): ZaakMeting {
  const t0 = Date.parse(begin);
  const eersteVraag = berichten.find((b) => b.wie === "klant");
  const start = eersteVraag ? Date.parse(eersteVraag.at) : t0;
  const na = berichten.filter((b) => Date.parse(b.at) >= start);
  const eersteAntwoord = na.find((b) => b.wie !== "klant");
  const eersteMens = na.find((b) => b.wie === "mens");
  const sec = (b: MeetBericht | undefined) => (b ? Math.max(0, Math.round((Date.parse(b.at) - start) / 1000)) : null);
  const ai = berichten.some((b) => b.wie === "assistent");
  const mens = berichten.some((b) => b.wie === "mens");
  const eind = einde ? Date.parse(einde) : NaN;
  return {
    eersteReactieSec: sec(eersteAntwoord),
    eersteMensSec: sec(eersteMens),
    doorlooptijdSec: Number.isFinite(eind) ? Math.max(0, Math.round((eind - t0) / 1000)) : null,
    berichtenKlant: berichten.filter((b) => b.wie === "klant").length,
    berichtenZekerflex: berichten.filter((b) => b.wie !== "klant").length,
    door: ai && mens ? "beide" : mens ? "medewerker" : ai ? "assistent" : "niemand",
  };
}

/** 95 → "1 min 35 s", 5400 → "1 u 30 min", null → "–". */
export function duurTekst(sec: number | null | undefined): string {
  if (sec === null || sec === undefined) return "–";
  if (sec < 60) return `${sec} s`;
  if (sec < 3600) return `${Math.floor(sec / 60)} min${sec % 60 ? ` ${sec % 60} s` : ""}`;
  if (sec < 86_400) return `${Math.floor(sec / 3600)} u${Math.floor((sec % 3600) / 60) ? ` ${Math.floor((sec % 3600) / 60)} min` : ""}`;
  return `${Math.floor(sec / 86_400)} d ${Math.floor((sec % 86_400) / 3600)} u`;
}

/** Een cijfer van het model: altijd een heel getal van 1 tot 5 (iets anders wordt 3: geen oordeel). */
export function cijfer(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(",", ".")) : NaN;
  return Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : 3;
}

/** Het oordeel uit het JSON van het model; null als de kern (vraag en oplossing) ontbreekt. */
export function leesAnalyse(raw: unknown, nu: Date = new Date()): ZaakAnalyse | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const vraag = str(r.vraag, 300);
  const oplossing = str(r.oplossing, 400);
  if (!vraag || !oplossing) return null;
  return {
    op: nu.toISOString(),
    vraag,
    oplossing,
    juist: cijfer(r.juist),
    empathie: cijfer(r.empathie),
    duidelijk: cijfer(r.duidelijk),
    beantwoord: r.beantwoord === true || r.beantwoord === "ja",
    beter: str(r.beter, 500),
    voorbeeld: str(r.voorbeeld, 900),
    ...(leesStemming(r.stemmingBegin) ? { stemmingBegin: leesStemming(r.stemmingBegin) } : {}),
    ...(leesStemming(r.stemmingEinde) ? { stemmingEinde: leesStemming(r.stemmingEinde) } : {}),
  };
}

export interface ZakenCijfers {
  totaal: number;
  open: number;
  geescaleerd: number;
  opgelost: number;
  /** mediaan van de eerste reactie in seconden (alle zaken met een meting) */
  eersteReactieSec: number | null;
  eersteMensSec: number | null;
  doorlooptijdSec: number | null;
  /** gemiddelden van 1 tot 5 over de beoordeelde zaken */
  juist: number | null;
  empathie: number | null;
  duidelijk: number | null;
  beoordeeld: number;
  /** aandeel beoordeelde zaken waarin de vraag echt is beantwoord (0-100) */
  beantwoordPct: number | null;
  /** NPS: % promotors (9-10) min % criticasters (0-6), van -100 tot 100 */
  nps: number | null;
  npsAantal: number;
  /** aandeel opgeloste chatzaken dat de assistent alleen afhandelde (0-100) */
  alleenAssistentPct: number | null;
  /** hoe vaak de klant aan het einde van het gesprek in welke stemming was (alleen zaken met een gelezen stemming) */
  stemmingEinde: Record<Stemming, number>;
  /** klanten die ontevreden of boos begonnen, en hoeveel daarvan tevreden of neutraal eindigden */
  begonNegatief: number;
  gekeerd: number;
}

const NEGATIEF: readonly Stemming[] = ["ontevreden", "boos"];
/** Ontevreden of boos. */
export const isNegatief = (s: Stemming | undefined): boolean => s !== undefined && NEGATIEF.includes(s);

function mediaan(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2);
}

const gemiddeld = (xs: number[]): number | null => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

/** De NPS uit losse cijfers van 0 tot 10. */
export function npsScore(cijfers: readonly number[]): number | null {
  if (cijfers.length === 0) return null;
  const promotors = cijfers.filter((c) => c >= 9).length;
  const critici = cijfers.filter((c) => c <= 6).length;
  return Math.round(((promotors - critici) / cijfers.length) * 100);
}

export function zakenCijfers(zaken: readonly Zaak[]): ZakenCijfers {
  const getal = (f: (z: Zaak) => number | null | undefined) => zaken.map(f).filter((v): v is number => typeof v === "number");
  const beoordeeld = zaken.filter((z) => z.analyse);
  const npsCijfers = getal((z) => z.nps?.score);
  const chatDicht = zaken.filter((z) => z.bron === "chat" && z.status === "opgelost" && z.meting);
  return {
    totaal: zaken.length,
    open: zaken.filter((z) => z.status === "open").length,
    geescaleerd: zaken.filter((z) => z.status === "geescaleerd").length,
    opgelost: zaken.filter((z) => z.status === "opgelost").length,
    eersteReactieSec: mediaan(getal((z) => z.meting?.eersteReactieSec)),
    eersteMensSec: mediaan(getal((z) => z.meting?.eersteMensSec)),
    doorlooptijdSec: mediaan(getal((z) => z.meting?.doorlooptijdSec)),
    juist: gemiddeld(beoordeeld.map((z) => z.analyse!.juist)),
    empathie: gemiddeld(beoordeeld.map((z) => z.analyse!.empathie)),
    duidelijk: gemiddeld(beoordeeld.map((z) => z.analyse!.duidelijk)),
    beoordeeld: beoordeeld.length,
    beantwoordPct: beoordeeld.length ? Math.round((beoordeeld.filter((z) => z.analyse!.beantwoord).length / beoordeeld.length) * 100) : null,
    nps: npsScore(npsCijfers),
    npsAantal: npsCijfers.length,
    alleenAssistentPct: chatDicht.length ? Math.round((chatDicht.filter((z) => z.meting!.door === "assistent").length / chatDicht.length) * 100) : null,
    stemmingEinde: Object.fromEntries(STEMMINGEN.map((s) => [s, beoordeeld.filter((z) => z.analyse!.stemmingEinde === s).length])) as Record<Stemming, number>,
    begonNegatief: beoordeeld.filter((z) => isNegatief(z.analyse!.stemmingBegin)).length,
    gekeerd: beoordeeld.filter((z) => isNegatief(z.analyse!.stemmingBegin) && z.analyse!.stemmingEinde !== undefined && !isNegatief(z.analyse!.stemmingEinde)).length,
  };
}

/**
 * Wat een salespartner van een zaak mag zien: alleen van de bedrijven die hij zelf aanbracht, en alleen nummer, soort,
 * stand en data. Nooit de inhoud van het gesprek en nooit zaken van werkers.
 */
export interface ZaakVoorPartner {
  nummer: string;
  bron: ZaakBron;
  status: ZaakStatus;
  aangemaaktOp: string;
  opgelostOp: string | null;
  tenantId: string;
}

export function voorPartner(zaken: readonly Zaak[], tenantIds: ReadonlySet<string>): ZaakVoorPartner[] {
  return zaken
    .filter((z): z is Zaak & { tenantId: string } => z.tenantId !== null && tenantIds.has(z.tenantId))
    .map((z) => ({ nummer: z.nummer, bron: z.bron, status: z.status, aangemaaktOp: z.aangemaaktOp, opgelostOp: z.opgelostOp ?? null, tenantId: z.tenantId }));
}
