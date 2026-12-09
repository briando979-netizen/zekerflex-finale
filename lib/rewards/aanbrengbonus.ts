import { normaliseerTelefoon } from "@/lib/introducties/regels";
import { isInternAdres } from "@/lib/admin/eigen-test-regel";
import { zakelijkDomein } from "@/lib/sales/vrije-maildomeinen";

// ---------------------------------------------------------------------------
// Aanbrengbonus (10 dec 2026, besluit eigenaar): een werker die een NIEUW bedrijf aanbrengt krijgt € 30 zodra dat bedrijf
// minstens 8 goedgekeurde uren via ZekerFlex heeft. Eén bonus per aangebracht bedrijf. ZekerFlex maakt het bedrag met de
// hand over (Beheer → Aanbrengbonus, "markeer als uitbetaald"); de app verplaatst zelf geen geld en raakt de bank niet.
//
// De weg: de werker deelt zijn persoonlijke link /tip/<code> (de code is die van het oude doorverwijzen,
// lib/rewards/referral.ts codeFor). Die link zet een cookie (zf_tip, 30 dagen) en stuurt naar Klus plaatsen. Meldt zich
// daarna een bedrijf aan, dan legt de registratie de eerste werker vast (lib/rewards/aanbrengbonus-server.ts); daarna
// verandert dat niet meer. Na elke goedkeuring van uren (en elke dag als vangnet) telt ZekerFlex de goedgekeurde uren.
//
// Puur bestand: de regels, de drempel en de statussen; de tests en het scherm delen het. Geen prisma, kv of zod.
// ---------------------------------------------------------------------------

/** De vlag (lib/flags): uit = geen link, geen vastleggen bij aanmelden, geen toekenning. Standaard aan. */
export const AANBRENGBONUS_VLAG = "aanbrengbonus";
/** De bonus per aangebracht bedrijf, in centen. */
export const AANBRENGBONUS_CENTEN = 3000;
/** Zoveel goedgekeurde minuten moet het bedrijf hebben (8 uur). */
export const DREMPEL_MINUTEN = 8 * 60;
/** Binnen zoveel dagen na het verdienen maakt ZekerFlex het bedrag over (de voorwaarden op het scherm). */
export const UITBETAAL_DAGEN = 30;
/** De cookie die de link zet, en hoe lang hij blijft (30 dagen; /cookiebeleid, lib/privacy/cookies.ts). */
export const TIP_COOKIE = "zf_tip";
export const TIP_COOKIE_SECONDEN = 30 * 86_400;
/** Het pad van de persoonlijke link: /tip/<code>. */
export const TIP_PAD = "/tip/";
/** Het werkerscherm. */
export const AANBRENG_PAGINA = "/dashboard/aanbrengbonus";
/** De tag van de push (lib/notifications/push-soort.ts). */
export const AANBRENG_PUSH_TAG = "aanbrengbonus";
/** Een bedrijf telt als nieuw als het account niet ouder is dan dit bij het vastleggen (de registratie zelf). */
export const NIEUW_BINNEN_MS = 60 * 60 * 1000;

/** Een code zoals codeFor (lib/rewards/referral.ts) hem maakt; ook de oude codes van /r/ passen. */
export function geldigeCode(code: string | null | undefined): code is string {
  return typeof code === "string" && /^[A-Z0-9x]{4,10}$/i.test(code);
}

/** De waarde van een cookie uit een Cookie-kop ("a=1; zf_tip=ABC123"), of null. */
export function cookieWaarde(kop: string | null | undefined, naam: string): string | null {
  for (const deel of (kop ?? "").split(";")) {
    const d = deel.trim();
    if (!d.startsWith(`${naam}=`)) continue;
    try {
      return decodeURIComponent(d.slice(naam.length + 1)) || null;
    } catch {
      return null;
    }
  }
  return null;
}

/** "abc123" → "ABC123"; null als het geen code is. */
export function normaliseerCode(code: string | null | undefined): string | null {
  const c = (code ?? "").trim();
  return geldigeCode(c) ? c.toUpperCase() : null;
}

export type AanbrengStatus = "aangemeld" | "beoordelen" | "verdiend" | "uitbetaald" | "afgewezen";

/** Waarom een aanbreng niet (vanzelf) telt. */
export type AanbrengReden =
  // afgewezen: het eigen bedrijf, een testbedrijf of geen nieuw bedrijf
  | "lid-van-bedrijf"
  | "zelfde-email"
  | "zelfde-domein"
  | "zelfde-iban"
  | "testbedrijf"
  | "geen-nieuw-bedrijf"
  // handmatig beoordelen: bij twijfel kijkt een mens
  | "zelfde-telefoon"
  | "zelfde-naam"
  | "zelfde-toestel"
  | "naam-bestaat-al"
  | "interne-werker"
  | "werker-uit"
  | "ook-introductie"
  | "uren-zelfde-iban"
  | "controle-mislukt"
  // door beheer afgewezen
  | "beheer";

export const AFWIJS_REDENEN: readonly AanbrengReden[] = [
  "lid-van-bedrijf",
  "zelfde-email",
  "zelfde-domein",
  "zelfde-iban",
  "testbedrijf",
  "geen-nieuw-bedrijf",
  "beheer",
];

/** De redenen in gewone woorden, voor Beheer (Nederlands; het werkerscherm noemt ze niet). */
export const REDEN_NL: Record<AanbrengReden, string> = {
  "lid-van-bedrijf": "de werker is zelf beheerder of medewerker van dit bedrijf",
  "zelfde-email": "hetzelfde e-mailadres als iemand van het bedrijf",
  "zelfde-domein": "hetzelfde zakelijke maildomein als iemand van het bedrijf",
  "zelfde-iban": "hetzelfde rekeningnummer als iemand van het bedrijf",
  testbedrijf: "testbedrijf of intern adres",
  "geen-nieuw-bedrijf": "het bedrijf bestond al",
  "zelfde-telefoon": "hetzelfde telefoonnummer als iemand van het bedrijf",
  "zelfde-naam": "dezelfde naam als iemand van het bedrijf",
  "zelfde-toestel": "hetzelfde toestel als iemand van het bedrijf",
  "naam-bestaat-al": "er stond al een bedrijf met deze naam op ZekerFlex",
  "interne-werker": "de werker hoort bij ZekerFlex zelf",
  "werker-uit": "het account van de werker staat uit",
  "ook-introductie": "het bedrijf kwam ook binnen via Introduceer een bedrijf (bol-tegoed)",
  "uren-zelfde-iban": "uren van een werker met hetzelfde rekeningnummer als de aanbrenger",
  "controle-mislukt": "een controle kon niet worden gedaan",
  beheer: "afgewezen door beheer",
};

/** Eén persoon: de werker of iemand van het bedrijf. */
export interface AanbrengPersoon {
  userId: string;
  email: string | null;
  telefoon?: string | null | undefined;
  naam?: string | null | undefined;
  /** het uitbetaalrekeningnummer (FreelancerProfile.payoutIban); alleen om te vergelijken, nooit om te tonen of te loggen */
  iban?: string | null | undefined;
}

/** Alles wat de regels nodig hebben; de server haalt het op (lib/rewards/aanbrengbonus-server.ts). */
export interface AanbrengFeiten {
  werker: AanbrengPersoon & {
    /** beheer, verkoop of support van ZekerFlex, of een intern adres */
    intern: boolean;
    uitgeschakeld: boolean;
  };
  bedrijf: {
    tenantId: string;
    naam: string;
    /** wie er lid van is (beheerders en medewerkers), met de werkers onder hen */
    leden: readonly AanbrengPersoon[];
    /** testbedrijf (naam "Test …") of in Beheer gemarkeerd als eigen test */
    test: boolean;
    /** bij het vastleggen: het bedrijf is net aangemaakt (de registratie zelf) */
    nieuw: boolean;
    /** er bestond al een ander bedrijf met dezelfde naam (misschien hetzelfde bedrijf met een nieuw account) */
    naamBestaatAl?: boolean | undefined;
  };
  /** de werker deelt een toestel met iemand van het bedrijf (DeviceFingerprint) */
  zelfdeToestel: boolean;
  /** het bedrijf kwam ook binnen via "Introduceer een bedrijf" (dubbele beloning) */
  ookIntroductie: boolean;
  /** een opzoeking faalde: liever een mens dan een fout besluit */
  controleMislukt: boolean;
}

export type Uitkomst = "ok" | "handmatig" | "afgewezen";

export interface Beoordeling {
  uitkomst: Uitkomst;
  redenen: AanbrengReden[];
}

/** "Jan.Bakker+zf@Bakkerij.NL " → "jan.bakker@bakkerij.nl" (het +label telt niet als ander adres). */
export function normaliseerAdres(email: string | null | undefined): string | null {
  const e = (email ?? "").trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (at <= 0) return null;
  return `${e.slice(0, at).replace(/\+.*$/, "")}${e.slice(at)}`;
}

/** "nl91 abna 0417 1643 00" → "NL91ABNA0417164300"; null als het leeg is. */
export function normaliseerIban(iban: string | null | undefined): string | null {
  const i = (iban ?? "").replace(/[\s.-]/g, "").toUpperCase();
  return i.length >= 8 ? i : null;
}

/** Voor- en achternaam zonder hoofdletters, accenten en dubbele spaties; null als er geen twee woorden zijn. */
export function normaliseerNaam(naam: string | null | undefined): string | null {
  const n = (naam ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return n.split(" ").length >= 2 ? n : null;
}

/** "Jan de Vries" → "Jan"; het bedrijf ziet nooit meer dan de voornaam van de werker. */
export function voornaam(naam: string | null | undefined): string | null {
  const v = (naam ?? "").trim().split(/\s+/)[0] ?? "";
  return v.length > 0 ? v.slice(0, 40) : null;
}

const uniek = (r: AanbrengReden[]) => [...new Set(r)];

/**
 * De misbruikregels. Afgewezen: het eigen bedrijf (de werker is er zelf lid van, zelfde e-mailadres, zelfde zakelijke
 * maildomein, zelfde rekeningnummer), een testbedrijf of intern adres, of een bedrijf dat al bestond. Handmatig: alles waar een
 * mens naar moet kijken (zelfde telefoon, naam of toestel, een bedrijfsnaam die al op ZekerFlex stond, een werker van ZekerFlex
 * zelf, een uitgeschakeld account, het bedrijf kwam ook via een introductie binnen, of een controle die niet lukte). Anders ok.
 */
export function beoordeelAanbreng(f: AanbrengFeiten): Beoordeling {
  const af: AanbrengReden[] = [];
  const hand: AanbrengReden[] = [];
  const w = f.werker;
  const wAdres = normaliseerAdres(w.email);
  const wDomein = w.email ? zakelijkDomein(w.email) : null;
  const wIban = normaliseerIban(w.iban);
  const wTel = normaliseerTelefoon(w.telefoon);
  const wNaam = normaliseerNaam(w.naam);

  for (const lid of f.bedrijf.leden) {
    if (lid.userId === w.userId) af.push("lid-van-bedrijf");
    const adres = normaliseerAdres(lid.email);
    if (wAdres && adres && wAdres === adres) af.push("zelfde-email");
    const domein = lid.email ? zakelijkDomein(lid.email) : null;
    if (wDomein && domein && wDomein === domein) af.push("zelfde-domein");
    const iban = normaliseerIban(lid.iban);
    if (wIban && iban && wIban === iban) af.push("zelfde-iban");
    const tel = normaliseerTelefoon(lid.telefoon);
    if (wTel && tel && wTel === tel) hand.push("zelfde-telefoon");
    const naam = normaliseerNaam(lid.naam);
    if (wNaam && naam && wNaam === naam) hand.push("zelfde-naam");
  }
  if (f.bedrijf.test || f.bedrijf.leden.some((l) => isInternAdres(l.email))) af.push("testbedrijf");
  if (!f.bedrijf.nieuw) af.push("geen-nieuw-bedrijf");

  if (f.zelfdeToestel) hand.push("zelfde-toestel");
  if (f.bedrijf.naamBestaatAl) hand.push("naam-bestaat-al");
  if (w.intern || isInternAdres(w.email)) hand.push("interne-werker");
  if (w.uitgeschakeld) hand.push("werker-uit");
  if (f.ookIntroductie) hand.push("ook-introductie");
  if (f.controleMislukt) hand.push("controle-mislukt");

  if (af.length > 0) return { uitkomst: "afgewezen", redenen: uniek(af) };
  if (hand.length > 0) return { uitkomst: "handmatig", redenen: uniek(hand) };
  return { uitkomst: "ok", redenen: [] };
}

/** Eén blok goedgekeurde uren bij het aangebrachte bedrijf. */
export interface UrenRegel {
  /** de werker die het werk deed (User.id) */
  userId: string;
  minuten: number;
  /** een testklus (lib/shifts/testklus.ts) telt nooit */
  testklus: boolean;
  iban?: string | null | undefined;
}

export interface UrenTelling {
  /** wat meetelt voor de drempel */
  minuten: number;
  /** wat de aanbrenger daar zelf werkte (telt niet) */
  eigenMinuten: number;
  /** uren van een andere werker met hetzelfde rekeningnummer als de aanbrenger (telt niet, en een mens kijkt) */
  verdachteMinuten: number;
}

/** Telt de goedgekeurde uren; de eigen uren van de aanbrenger en testklussen tellen niet. */
export function telUren(regels: readonly UrenRegel[], werkerId: string, werkerIban: string | null | undefined): UrenTelling {
  const iban = normaliseerIban(werkerIban);
  let minuten = 0;
  let eigenMinuten = 0;
  let verdachteMinuten = 0;
  for (const r of regels) {
    const m = Number.isFinite(r.minuten) && r.minuten > 0 ? Math.round(r.minuten) : 0;
    if (m === 0 || r.testklus) continue;
    if (r.userId === werkerId) eigenMinuten += m;
    else if (iban && normaliseerIban(r.iban) === iban) verdachteMinuten += m;
    else minuten += m;
  }
  return { minuten, eigenMinuten, verdachteMinuten };
}

/** Wat ZekerFlex met een aanbreng doet na het tellen. */
export type Besluit = "niets" | "wachten" | "afwijzen" | "beoordelen" | "verdienen";

/**
 * Het besluit na een goedkeuring of in de dagronde. Eenmaal verdiend, uitbetaald of afgewezen verandert niets meer (zo telt
 * een tweede goedkeuring niet dubbel). Onder de drempel: wachten (ook een twijfelgeval: pas bij 8 uur gaat het om geld). Op de
 * drempel: verdienen, of een mens laten beoordelen.
 */
export function besluit(status: AanbrengStatus, b: Beoordeling, t: UrenTelling): Besluit {
  if (status === "verdiend" || status === "uitbetaald" || status === "afgewezen") return "niets";
  if (b.uitkomst === "afgewezen") return "afwijzen";
  if (t.minuten < DREMPEL_MINUTEN) return "wachten";
  if (b.uitkomst === "handmatig" || t.verdachteMinuten > 0) return status === "beoordelen" ? "niets" : "beoordelen";
  return "verdienen";
}

/** Wat de werker per bedrijf ziet. */
export type WerkerWeergave = "aangemeld" | "bezig" | "beoordelen" | "verdiend" | "uitbetaald" | "telt-niet";

/** De weergave op het werkerscherm: de status plus de uren die al tellen (afgerond op hele uren, hooguit 8). */
export function werkerWeergave(status: AanbrengStatus, minuten: number): { weergave: WerkerWeergave; uren: number } {
  const uren = Math.min(DREMPEL_MINUTEN / 60, Math.max(0, Math.floor(minuten / 60)));
  if (status === "uitbetaald") return { weergave: "uitbetaald", uren: DREMPEL_MINUTEN / 60 };
  if (status === "verdiend") return { weergave: "verdiend", uren: DREMPEL_MINUTEN / 60 };
  if (status === "afgewezen") return { weergave: "telt-niet", uren: 0 };
  if (status === "beoordelen") return { weergave: "beoordelen", uren };
  return { weergave: minuten > 0 ? "bezig" : "aangemeld", uren };
}

/** De uiterste datum om over te maken: 30 dagen na het verdienen (ISO-tijd). */
export function uiterlijkUitbetalen(verdiendOp: string): string {
  return new Date(new Date(verdiendOp).getTime() + UITBETAAL_DAGEN * 86_400_000).toISOString();
}

/** "€ 30" (of "€ 30,50"), zonder Intl: het scherm en de push delen het. */
export function bedragTekst(centen: number = AANBRENGBONUS_CENTEN): string {
  const euro = Math.floor(centen / 100);
  const rest = centen % 100;
  return rest === 0 ? `€ ${euro}` : `€ ${euro},${String(rest).padStart(2, "0")}`;
}
