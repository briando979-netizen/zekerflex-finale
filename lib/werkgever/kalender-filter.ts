// ---------------------------------------------------------------------------
// Zoeken en filteren in de kalender van de werkgever (9 dec 2026): de week (app/werkgever/week) en de maand
// (app/werkgever/kalender) krijgen een zoekveld en een statusfilter in de URL (?q=&status=open|bezet|klaar|concept, naast
// ?w= en ?m=), zodat de pagina's servercomponenten blijven en vorige/volgende het filter vasthouden. Puur (geen React,
// geen server): de pagina's, het kluskaartje in de week (components/werkgever/WeekKlusVenster.tsx) en de test
// (tests/kalender-filter.test.ts) delen dezelfde regels.
// De statusgroepen volgen de kleuren die de kalender al had: amber = wacht nog op mensen (open), blauw = bezet (gepland),
// grijs = afgerond of concept. Geannuleerde klussen haalt de kalender niet op (lib/dashboard/employer-calendar.ts).
// ---------------------------------------------------------------------------

export const KALENDER_GROEPEN = ["open", "bezet", "klaar", "concept"] as const;
export type KalenderGroep = (typeof KALENDER_GROEPEN)[number];

/** De kleur van een kaartje per groep: één kleur = één betekenis (AGENTS.md), dezelfde klassen als de kalender al gebruikte. */
const GROEP_TOON: Readonly<Record<KalenderGroep, string>> = {
  open: "bg-warn/10 text-warn",
  bezet: "bg-plan-soft text-plan-ink",
  klaar: "bg-paper-soft text-neutralx-500",
  concept: "bg-paper-soft text-neutralx-500",
};
const ONBEKEND_TOON = "bg-paper-soft text-neutralx-500";

const GROEP_VAN_STATUS: Readonly<Record<string, KalenderGroep>> = {
  OPEN: "open",
  MATCHING: "open",
  PARTIALLY_FILLED: "open",
  FILLED: "bezet",
  IN_PROGRESS: "bezet",
  COMPLETED: "klaar",
  DRAFT: "concept",
};

/** De groep van een klusstatus (ShiftStatus); null voor wat de kalender niet kent (CANCELLED, of iets onbekends). */
export function groepVanStatus(status: string): KalenderGroep | null {
  return Object.hasOwn(GROEP_VAN_STATUS, status) ? (GROEP_VAN_STATUS[status] ?? null) : null;
}

/** De kleurklassen van een kaartje met deze status. */
export function toonVanStatus(status: string): string {
  const groep = groepVanStatus(status);
  return groep ? GROEP_TOON[groep] : ONBEKEND_TOON;
}

/** Zolang de klus nog open is, kan hij bewerkt worden (dezelfde lijst als app/werkgever/diensten/[shiftId]/bewerken/page.tsx). */
export function klusBewerkbaar(status: string): boolean {
  return status === "DRAFT" || status === "OPEN" || status === "MATCHING" || status === "PARTIALLY_FILLED";
}

export interface KalenderFilter {
  /** de zoektekst (zonder spaties aan de randen, hoogstens 80 tekens); "" = niet zoeken */
  q: string;
  /** de statusgroep; null = alle */
  status: KalenderGroep | null;
}

export const GEEN_FILTER: KalenderFilter = { q: "", status: null };

/** Het langste zoekwoord dat we lezen (zoals het zoekveld van Klussen). */
export const ZOEK_MAX = 80;

type Param = string | string[] | undefined;
const eerste = (v: Param): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

/** Leest ?q= en ?status= uit de querystring; een onbekende status (ook "constructor") telt als geen filter. */
export function leesKalenderFilter(sp: { q?: Param; status?: Param }): KalenderFilter {
  const q = eerste(sp.q).trim().slice(0, ZOEK_MAX);
  const s = eerste(sp.status).trim().toLowerCase();
  return { q, status: Object.hasOwn(GROEP_TOON, s) ? (s as KalenderGroep) : null };
}

export function filterActief(f: KalenderFilter): boolean {
  return f.q !== "" || f.status !== null;
}

/** Wat het filter van een klus nodig heeft (CalShift uit lib/dashboard/employer-calendar.ts past hierin). */
export interface KalenderKlus {
  title: string;
  /** de naam van de vestiging */
  branch: string;
  /** de plaats van de vestiging, als bekend */
  city?: string | undefined;
  status: string;
}

/** Past de klus bij het filter: de statusgroep klopt en de zoektekst staat in de titel, de vestiging of de plaats (hoofdletters tellen niet). */
export function pastInKalenderFilter(s: KalenderKlus, f: KalenderFilter): boolean {
  if (f.status !== null && groepVanStatus(s.status) !== f.status) return false;
  const zoek = f.q.toLowerCase();
  if (!zoek) return true;
  return s.title.toLowerCase().includes(zoek) || s.branch.toLowerCase().includes(zoek) || (s.city ?? "").toLowerCase().includes(zoek);
}

export function filterKlussen<T extends KalenderKlus>(klussen: readonly T[], f: KalenderFilter): T[] {
  return klussen.filter((s) => pastInKalenderFilter(s, f));
}

/**
 * Een adres in de kalender met de vaste parameters (?w= of ?m=) en het filter erbij, zodat vorige/volgende het filter
 * vasthouden. Lege delen vallen weg; met GEEN_FILTER is het de "wissen"-link.
 */
export function kalenderHref(pad: string, vast: Record<string, string>, f: KalenderFilter): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(vast)) if (v) p.set(k, v);
  if (f.q) p.set("q", f.q);
  if (f.status) p.set("status", f.status);
  const qs = p.toString();
  return qs ? `${pad}?${qs}` : pad;
}
