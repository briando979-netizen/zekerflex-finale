// ---------------------------------------------------------------------------
// Eerder naar huis gestuurd (26 dec 2026, eigenaar): stuurt het bedrijf een kracht eerder naar huis omdat het rustig is
// of er geen werk meer is, dan worden de geplande uren betaald (100%, minus de geplande pauze). Zo staat het al in de
// modelovereenkomst (lib/pdf/documents.ts, artikel 7 lid 5); hier staat de rekenregel.
//
// De spelregels:
//   - het bedrijf stuurt de kracht naar huis (geen werk, rustig, eerder klaar)  → geplande uren, 100%
//   - de kracht kan zich niet legitimeren of mist een vereiste (artikel 7 lid 6) → alleen de gewerkte uren
//   - de kracht gaat zelf eerder weg (ziek, privé)                              → alleen de gewerkte uren
//   - langer gewerkt dan gepland                                               → de gewerkte uren (nooit minder dan gepland
//     als het bedrijf hem naar huis stuurde)
// Puur: geen database, ook de browser (TimesheetSubmitForm) rekent hiermee.
// ---------------------------------------------------------------------------

const MIN = 60_000;

/** Minder dan een kwartier eerder klaar telt niet als "eerder naar huis" (afronden, even napraten). */
export const NAAR_HUIS_MARGE_MIN = 15;

/** Waarom de dienst eerder stopte. "bedrijf": naar huis gestuurd; "zelf": de kracht ging zelf. */
export type EerderWeg = "bedrijf" | "zelf";

/** Wat het bedrijf koos bij "Eerder naar huis sturen". */
export type NaarHuisReden = "geen-werk" | "uitzondering";

/** Wat er over een eerder einde is vastgelegd (KV `timesheet-naar-huis:<id>`). */
export interface NaarHuisMarkering {
  /** wie het meldde: het bedrijf met de knop, of de kracht bij het indienen van de uren */
  door: "bedrijf" | "werker";
  reden: NaarHuisReden;
  /** ISO-tijdstip van de melding */
  op: string;
}

export function naarHuisSleutel(timesheetId: string): string {
  return `timesheet-naar-huis:${timesheetId}`;
}

export function isNaarHuisMarkering(v: unknown): v is NaarHuisMarkering {
  if (!v || typeof v !== "object") return false;
  const m = v as Record<string, unknown>;
  return (m.door === "bedrijf" || m.door === "werker") && (m.reden === "geen-werk" || m.reden === "uitzondering") && typeof m.op === "string";
}

function tijd(d: Date | string | number): number {
  return new Date(d).getTime();
}

/** De geplande betaalde minuten: van geplande begin- tot eindtijd, min de geplande pauze. */
export function geplandeMinuten(p: { scheduledStart: Date | string; scheduledEnd: Date | string; breakMinutes: number }): number {
  return Math.max(0, Math.round((tijd(p.scheduledEnd) - tijd(p.scheduledStart)) / MIN) - Math.max(0, p.breakMinutes));
}

/** Stopte de dienst duidelijk (meer dan een kwartier) vóór de geplande eindtijd? */
export function eerderKlaar(p: { scheduledEnd: Date | string; end: Date | string }): boolean {
  return tijd(p.end) < tijd(p.scheduledEnd) - NAAR_HUIS_MARGE_MIN * MIN;
}

/**
 * De minuten die betaald worden. Gewerkt = begin tot eind min de pauze. Stuurde het bedrijf de kracht eerder naar huis
 * (geen werk, rustig), dan nooit minder dan de geplande minuten.
 */
export function betaaldeMinuten(p: {
  start: Date | string;
  end: Date | string;
  breakMinutes: number;
  scheduledStart: Date | string;
  scheduledEnd: Date | string;
  /** de pauze die bij de klus gepland stond (niet wat de kracht invulde) */
  geplandePauze: number;
  eerderWeg?: EerderWeg | null | undefined;
}): number {
  const gewerkt = Math.max(0, Math.round((tijd(p.end) - tijd(p.start)) / MIN) - Math.max(0, p.breakMinutes));
  if (p.eerderWeg !== "bedrijf" || !eerderKlaar(p)) return gewerkt;
  return Math.max(gewerkt, geplandeMinuten({ scheduledStart: p.scheduledStart, scheduledEnd: p.scheduledEnd, breakMinutes: p.geplandePauze }));
}

/**
 * Wat geldt bij het indienen: een knop van het bedrijf gaat vóór de keuze van de kracht. "Geen werk" van het bedrijf is
 * altijd 100%; een uitzondering van het bedrijf (legitimatie, vereiste) betekent de gewerkte uren, ook als de kracht iets
 * anders kiest (hij kan dat aangeven in zijn toelichting; ZekerFlex kijkt mee). Zonder knop telt de keuze van de kracht.
 */
export function eerderWegVoorIndienen(markering: NaarHuisMarkering | null, keuzeWerker: EerderWeg | undefined): EerderWeg | undefined {
  if (markering?.door === "bedrijf") return markering.reden === "geen-werk" ? "bedrijf" : "zelf";
  return keuzeWerker;
}
