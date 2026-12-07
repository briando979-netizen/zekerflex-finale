// ---------------------------------------------------------------------------
// "Hey! Wie ben jij?": de pure regels van het stappenscherm voor een nieuwe
// werker (naam, geboortedatum, telefoon, de stappen zelf). Geen prisma/kv, dus
// ook in de browser en los te testen (tests/wie-ben-jij.test.ts). De server
// (lib/onboarding/wie-ben-jij-opslag.ts) controleert met dezelfde functies.
// ---------------------------------------------------------------------------

import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { normaliseerTelefoon, TELEFOON_OPMAAK } from "@/lib/spoed/regels";

// --- naam -------------------------------------------------------------------

const TUSSENVOEGSELS = new Set([
  "van", "de", "der", "den", "ten", "ter", "het", "'t", "’t", "op", "aan", "in", "te", "von", "el", "al", "bin", "ben", "du", "la", "le", "da", "di", "dos",
]);

/**
 * User.fullName in voornaam en achternaam: de achternaam is het laatste woord met de
 * tussenvoegsels ervoor ("Jan van der Berg" geeft "Jan" en "van der Berg"). Het eerste
 * woord blijft altijd de voornaam. Eén woord geeft alleen een voornaam.
 */
export function splitNaam(volledig: string | null | undefined): { voornaam: string; achternaam: string } {
  const woorden = (volledig ?? "").trim().split(/\s+/).filter(Boolean);
  if (woorden.length === 0) return { voornaam: "", achternaam: "" };
  if (woorden.length === 1) return { voornaam: woorden[0] ?? "", achternaam: "" };
  let begin = woorden.length - 1;
  while (begin > 1 && TUSSENVOEGSELS.has((woorden[begin - 1] ?? "").toLowerCase())) begin -= 1;
  return { voornaam: woorden.slice(0, begin).join(" "), achternaam: woorden.slice(begin).join(" ") };
}

/** De twee velden samen als User.fullName (spaties opgeschoond). */
export function voegNaam(voornaam: string, achternaam: string): string {
  return `${voornaam} ${achternaam}`.trim().replace(/\s+/g, " ");
}

// --- geboortedatum ------------------------------------------------------------

export function dagenInMaand(jaar: number, maand: number): number {
  return new Date(Date.UTC(jaar, maand, 0)).getUTCDate();
}

const pad = (n: number) => String(n).padStart(2, "0");

export function maakDatum(jaar: number, maand: number, dag: number): string {
  return `${jaar}-${pad(maand)}-${pad(dag)}`;
}

/** "2001-04-09" naar delen, of null als het geen bestaande datum is. */
export function leesDatum(s: string | null | undefined): { jaar: number; maand: number; dag: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s ?? "").trim());
  if (!m) return null;
  const jaar = Number(m[1]);
  const maand = Number(m[2]);
  const dag = Number(m[3]);
  if (maand < 1 || maand > 12 || dag < 1 || dag > dagenInMaand(jaar, maand)) return null;
  return { jaar, maand, dag };
}

/** Is de geboortedatum (YYYY-MM-DD) minstens 18 jaar geleden, naar de Nederlandse dag van `nu`? */
export function isMeerderjarig(geboortedatum: string, nu: Date = new Date()): boolean {
  const d = leesDatum(geboortedatum);
  if (!d) return false;
  // tekstvergelijking werkt; wie op 29 februari is geboren, wordt in een gewoon jaar een dag later 18
  return maakDatum(d.jaar + 18, d.maand, d.dag) <= amsterdamDayKey(nu);
}

/** Is iemand met deze geboortedatum minstens `jaren` jaar, naar de Nederlandse dag van `nu`? */
export function isMinstens(geboortedatum: string, jaren: number, nu: Date = new Date()): boolean {
  const d = leesDatum(geboortedatum);
  if (!d) return false;
  return maakDatum(d.jaar + jaren, d.maand, d.dag) <= amsterdamDayKey(nu);
}

/** De gewone ondergrens; met de vlag `jongeren-werk` (lib/jongeren/vlag.ts) geeft de server 13 door. */
export const MIN_LEEFTIJD = 18;
export const MIN_LEEFTIJD_JONGEREN = 13;

export type DatumFout = "leeg" | "ongeldig" | "onder18";

/**
 * Sleutel van de fout bij een geboortedatum, of null als hij goed is (bestaat, niet in de toekomst, niet ouder dan 110,
 * minstens `minLeeftijd` jaar). De fout heet "onder18", ook als de ondergrens 13 is.
 */
export function controleerGeboortedatum(s: string | null | undefined, nu: Date = new Date(), minLeeftijd: number = MIN_LEEFTIJD): DatumFout | null {
  if (!s || !s.trim()) return "leeg";
  const d = leesDatum(s);
  if (!d) return "ongeldig";
  const vandaag = amsterdamDayKey(nu);
  const nuJaar = Number(vandaag.slice(0, 4));
  if (s > vandaag || d.jaar < nuJaar - 110) return "ongeldig";
  return isMinstens(s, minLeeftijd, nu) ? null : "onder18";
}

// --- telefoon -----------------------------------------------------------------

/**
 * Landnummers. Eerst Europa (de landen van de thuisbasis, lib/geo/thuisland.ts), daarna de rest van de wereld (7 dec 2026,
 * eigenaar: aanmelden kan overal). Eén land per nummer (+1 staat bij de Verenigde Staten, ook voor Canada; +7 bij
 * Kazachstan) en geen nummer is het begin van een ander: zo herkent herkenLandnummer het land zodra het nummer compleet is.
 * Landen onder sancties (lib/geo/vestiging-land.ts) staan er niet in. Het formulier zet de lijst op alfabet.
 */
export const LANDNUMMERS: readonly { land: string; nummer: string }[] = [
  { land: "NL", nummer: "+31" }, { land: "BE", nummer: "+32" }, { land: "DE", nummer: "+49" }, { land: "LU", nummer: "+352" },
  { land: "FR", nummer: "+33" }, { land: "AT", nummer: "+43" }, { land: "CH", nummer: "+41" }, { land: "LI", nummer: "+423" },
  { land: "DK", nummer: "+45" }, { land: "SE", nummer: "+46" }, { land: "NO", nummer: "+47" }, { land: "FI", nummer: "+358" },
  { land: "IS", nummer: "+354" }, { land: "IE", nummer: "+353" }, { land: "GB", nummer: "+44" }, { land: "PL", nummer: "+48" },
  { land: "CZ", nummer: "+420" }, { land: "SK", nummer: "+421" }, { land: "HU", nummer: "+36" }, { land: "SI", nummer: "+386" },
  { land: "HR", nummer: "+385" }, { land: "RO", nummer: "+40" }, { land: "BG", nummer: "+359" }, { land: "LT", nummer: "+370" },
  { land: "LV", nummer: "+371" }, { land: "EE", nummer: "+372" }, { land: "ES", nummer: "+34" }, { land: "PT", nummer: "+351" },
  { land: "IT", nummer: "+39" }, { land: "MT", nummer: "+356" }, { land: "GR", nummer: "+30" }, { land: "CY", nummer: "+357" },
  { land: "TR", nummer: "+90" }, { land: "UA", nummer: "+380" }, { land: "RS", nummer: "+381" }, { land: "BA", nummer: "+387" },
  { land: "MK", nummer: "+389" }, { land: "AL", nummer: "+355" }, { land: "MD", nummer: "+373" }, { land: "GE", nummer: "+995" },
  { land: "MA", nummer: "+212" }, { land: "ZA", nummer: "+27" }, { land: "US", nummer: "+1" }, { land: "AE", nummer: "+971" },
  { land: "AD", nummer: "+376" }, { land: "AM", nummer: "+374" }, { land: "AZ", nummer: "+994" }, { land: "ME", nummer: "+382" },
  { land: "XK", nummer: "+383" }, { land: "MC", nummer: "+377" }, { land: "SM", nummer: "+378" }, { land: "GI", nummer: "+350" },
  { land: "FO", nummer: "+298" }, { land: "GL", nummer: "+299" }, { land: "MX", nummer: "+52" }, { land: "BR", nummer: "+55" },
  { land: "AR", nummer: "+54" }, { land: "CL", nummer: "+56" }, { land: "CO", nummer: "+57" }, { land: "PE", nummer: "+51" },
  { land: "VE", nummer: "+58" }, { land: "EC", nummer: "+593" }, { land: "BO", nummer: "+591" }, { land: "PY", nummer: "+595" },
  { land: "UY", nummer: "+598" }, { land: "SR", nummer: "+597" }, { land: "GY", nummer: "+592" }, { land: "CW", nummer: "+599" },
  { land: "AW", nummer: "+297" }, { land: "GF", nummer: "+594" }, { land: "CR", nummer: "+506" }, { land: "PA", nummer: "+507" },
  { land: "GT", nummer: "+502" }, { land: "HN", nummer: "+504" }, { land: "SV", nummer: "+503" }, { land: "NI", nummer: "+505" },
  { land: "BZ", nummer: "+501" }, { land: "HT", nummer: "+509" }, { land: "DZ", nummer: "+213" }, { land: "TN", nummer: "+216" },
  { land: "LY", nummer: "+218" }, { land: "EG", nummer: "+20" }, { land: "SD", nummer: "+249" }, { land: "ET", nummer: "+251" },
  { land: "ER", nummer: "+291" }, { land: "SO", nummer: "+252" }, { land: "KE", nummer: "+254" }, { land: "TZ", nummer: "+255" },
  { land: "UG", nummer: "+256" }, { land: "RW", nummer: "+250" }, { land: "BI", nummer: "+257" }, { land: "NG", nummer: "+234" },
  { land: "GH", nummer: "+233" }, { land: "CI", nummer: "+225" }, { land: "SN", nummer: "+221" }, { land: "ML", nummer: "+223" },
  { land: "BF", nummer: "+226" }, { land: "NE", nummer: "+227" }, { land: "TG", nummer: "+228" }, { land: "BJ", nummer: "+229" },
  { land: "GM", nummer: "+220" }, { land: "GN", nummer: "+224" }, { land: "SL", nummer: "+232" }, { land: "LR", nummer: "+231" },
  { land: "CM", nummer: "+237" }, { land: "GA", nummer: "+241" }, { land: "CG", nummer: "+242" }, { land: "CD", nummer: "+243" },
  { land: "AO", nummer: "+244" }, { land: "ZM", nummer: "+260" }, { land: "ZW", nummer: "+263" }, { land: "MZ", nummer: "+258" },
  { land: "MW", nummer: "+265" }, { land: "NA", nummer: "+264" }, { land: "BW", nummer: "+267" }, { land: "MG", nummer: "+261" },
  { land: "MU", nummer: "+230" }, { land: "CV", nummer: "+238" }, { land: "IL", nummer: "+972" }, { land: "PS", nummer: "+970" },
  { land: "JO", nummer: "+962" }, { land: "LB", nummer: "+961" }, { land: "IQ", nummer: "+964" }, { land: "SA", nummer: "+966" },
  { land: "KW", nummer: "+965" }, { land: "QA", nummer: "+974" }, { land: "BH", nummer: "+973" }, { land: "OM", nummer: "+968" },
  { land: "YE", nummer: "+967" }, { land: "AF", nummer: "+93" }, { land: "PK", nummer: "+92" }, { land: "IN", nummer: "+91" },
  { land: "BD", nummer: "+880" }, { land: "LK", nummer: "+94" }, { land: "NP", nummer: "+977" }, { land: "CN", nummer: "+86" },
  { land: "HK", nummer: "+852" }, { land: "TW", nummer: "+886" }, { land: "JP", nummer: "+81" }, { land: "KR", nummer: "+82" },
  { land: "MN", nummer: "+976" }, { land: "TH", nummer: "+66" }, { land: "VN", nummer: "+84" }, { land: "MY", nummer: "+60" },
  { land: "SG", nummer: "+65" }, { land: "ID", nummer: "+62" }, { land: "PH", nummer: "+63" }, { land: "KH", nummer: "+855" },
  { land: "LA", nummer: "+856" }, { land: "MM", nummer: "+95" }, { land: "KZ", nummer: "+7" }, { land: "UZ", nummer: "+998" },
  { land: "KG", nummer: "+996" }, { land: "TJ", nummer: "+992" }, { land: "TM", nummer: "+993" }, { land: "AU", nummer: "+61" },
  { land: "NZ", nummer: "+64" }, { land: "FJ", nummer: "+679" }, { land: "PG", nummer: "+675" },
];

export const STANDAARD_LANDNUMMER = "+31";

export function isLandnummer(v: unknown): v is string {
  return typeof v === "string" && LANDNUMMERS.some((l) => l.nummer === v);
}

/**
 * Landnummer en nummer (zoals ingetypt) naar E.164 ("+31612345678"), of null als het niet klopt.
 * Een nummer dat zelf met "+" of "00" begint, houdt zijn eigen land. Een voorloopnul ("06…") valt weg.
 * Een Nederlands nummer heeft precies negen cijfers na de 0.
 */
export function telefoonNaarE164(landnummer: string, invoer: string): string | null {
  const kaal = invoer.replace(TELEFOON_OPMAAK, "");
  if (!kaal || !/^\+?\d+$/.test(kaal)) return null;
  const landDigits = landnummer.replace(/\D/g, "");
  if (!landDigits) return null;
  let kandidaat: string;
  if (kaal.startsWith("+")) kandidaat = kaal;
  else if (kaal.startsWith("00")) kandidaat = `+${kaal.slice(2)}`;
  else kandidaat = `+${landDigits}${kaal.replace(/^0+/, "")}`;
  if (kandidaat.startsWith("+31") && !/^\+31[1-9]\d{8}$/.test(kandidaat)) return null;
  return normaliseerTelefoon(kandidaat);
}

/**
 * Staat het landnummer al in wat iemand typt, plakt of automatisch laat invullen ("+30 694…" of "0030 694…")? Dan het
 * land en de rest van het nummer los (7 dec 2026, eigenaar: "automatisch naar de landcode in plaats van handmatig").
 * Zonder "+" of "00" vooraan, of met een landnummer dat we niet kennen: null, het veld blijft zoals het is.
 */
export function herkenLandnummer(invoer: string): { landnummer: string; nummer: string } | null {
  const kaal = invoer.replace(TELEFOON_OPMAAK, "");
  const metPlus = kaal.startsWith("+") ? kaal : kaal.startsWith("00") ? `+${kaal.slice(2)}` : null;
  if (!metPlus || !/^\+\d+$/.test(metPlus)) return null;
  const land = LANDNUMMERS.find((l) => metPlus.startsWith(l.nummer));
  if (!land) return null;
  const rest = metPlus.slice(land.nummer.length);
  return { landnummer: land.nummer, nummer: land.nummer === "+31" && rest && !rest.startsWith("0") ? `0${rest}` : rest };
}

/** Een opgeslagen nummer terug in landnummer en nummer voor het formulier; een nummer dat we niet kennen komt ongewijzigd in het nummerveld. */
export function splitTelefoon(opgeslagen: string | null | undefined): { landnummer: string; nummer: string } {
  const t = normaliseerTelefoon(opgeslagen);
  if (!t) return { landnummer: STANDAARD_LANDNUMMER, nummer: (opgeslagen ?? "").trim() };
  const lang = [...LANDNUMMERS].sort((a, b) => b.nummer.length - a.nummer.length).find((l) => t.startsWith(l.nummer));
  if (!lang) return { landnummer: STANDAARD_LANDNUMMER, nummer: t };
  const rest = t.slice(lang.nummer.length);
  return { landnummer: lang.nummer, nummer: lang.nummer === "+31" ? `0${rest}` : rest };
}

// --- de gegevens van stap 1 ----------------------------------------------------

export interface PersoonGegevens {
  voornaam: string;
  achternaam: string;
  geboortedatum: string;
  landnummer: string;
  telefoon: string;
}

export type PersoonVeld = "voornaam" | "achternaam" | "geboortedatum" | "telefoon";
export type PersoonFout = "voornaam" | "achternaam" | "datum" | "onder18" | "telefoon";

/** Alle fouten van stap 1 per veld (leeg object = goed). */
export function controleerPersoon(g: PersoonGegevens, nu: Date = new Date(), minLeeftijd: number = MIN_LEEFTIJD): Partial<Record<PersoonVeld, PersoonFout>> {
  const uit: Partial<Record<PersoonVeld, PersoonFout>> = {};
  if (g.voornaam.trim().length < 1) uit.voornaam = "voornaam";
  if (g.achternaam.trim().length < 1 || voegNaam(g.voornaam, g.achternaam).length > 120) uit.achternaam = "achternaam";
  const d = controleerGeboortedatum(g.geboortedatum, nu, minLeeftijd);
  if (d === "onder18") uit.geboortedatum = "onder18";
  else if (d) uit.geboortedatum = "datum";
  // het nummer hoort sinds 7 dec 2026 bij "Account aanmaken"; hier telt het alleen nog mee als er iets is ingevuld
  if (g.telefoon.trim() && !telefoonNaarE164(g.landnummer, g.telefoon)) uit.telefoon = "telefoon";
  return uit;
}

/** Is stap 1 af? Zo ja, dan begint iemand die terugkomt bij de volgende stap. */
export function persoonKlaar(g: PersoonGegevens, nu: Date = new Date(), minLeeftijd: number = MIN_LEEFTIJD): boolean {
  return Object.keys(controleerPersoon(g, nu, minLeeftijd)).length === 0;
}

// --- de stappen -----------------------------------------------------------------

export type WieStap = "persoon" | "woon" | "id";

/** De stappen van deze werker: een identiteit die al is bevestigd, vraagt geen ID-check meer. */
export function stappenVoor(f: { idKlaar: boolean }): WieStap[] {
  return f.idKlaar ? ["persoon", "woon"] : ["persoon", "woon", "id"];
}

/** Waar iemand verdergaat: de eerste stap die nog niet af is. */
export function beginStap(f: { persoonKlaar: boolean; woonKlaar: boolean; idKlaar: boolean }): WieStap {
  if (!f.persoonKlaar) return "persoon";
  if (!f.woonKlaar) return "woon";
  return f.idKlaar ? "woon" : "id";
}
