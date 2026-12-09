// ---------------------------------------------------------------------------
// Gemeten cijfers over een bedrijf in het blok "Over {bedrijf}" op de kluspagina van de werker (9 dec 2026). Tot nu stonden er drie
// vaste zinnen. Puur: alles komt uit gegevens die lib/employer/bedrijf-cijfers.ts ophaalt, zodat de rekenregels te testen zijn.
//   - reageert    = gemiddeld aantal dagen tussen een reactie van een werker en het antwoord van het bedrijf (gekozen of afgewezen);
//   - kiest       = percentage van de geplaatste klussen (afgelopen 12 maanden, al begonnen) waarbij het bedrijf iemand uitkoos;
//   - betaalt     = gemiddeld aantal dagen tussen het uitgeven en het betalen van een factuur van het bedrijf.
// Eerlijkheidsregel: onder MIN_METINGEN metingen is er geen cijfer (null) en blijft de algemene zin staan. Verzin nooit een getal.
// ---------------------------------------------------------------------------

export const DAG_MS = 86_400_000;
/** "de afgelopen 12 maanden" */
export const JAAR_MS = 365 * DAG_MS;
/** zo veel metingen heeft een cijfer minstens nodig; daaronder tonen we het niet */
export const MIN_METINGEN = 3;

/** Een reactie van een werker (lib/offers/store.ts): alleen wat de berekening nodig heeft. */
export interface CijferReactie {
  shiftId: string;
  /** moment van reageren (ISO) */
  at: string;
  /** "accepted" en "declined" zijn een antwoord van het bedrijf; "withdrawn" en "expired" niet */
  status: string;
  /** moment van het antwoord (ISO), of null (nog open, of stil afgehandeld) */
  respondedAt: string | null;
}

/** Een klus van het bedrijf. `toegewezen` telt alle inplanningen, ook die later zijn geannuleerd: het bedrijf koos toen iemand. */
export interface CijferKlus {
  id: string;
  startsAt: Date;
  status: string;
  toegewezen: number;
}

export interface CijferFactuur {
  issuedAt: Date | null;
  paidAt: Date | null;
}

/** Wat de pagina toont; null = te weinig gegevens, dan blijft de algemene zin staan. */
export interface BedrijfCijfers {
  reageertDagen: number | null;
  kiestProcent: number | null;
  betaaltDagen: number | null;
}

export const GEEN_CIJFERS: BedrijfCijfers = { reageertDagen: null, kiestProcent: null, betaaltDagen: null };

/** Het begin van "de afgelopen 12 maanden". */
export function jaarTerug(nu: Date): Date {
  return new Date(nu.getTime() - JAAR_MS);
}

/**
 * Een gemiddelde in milliseconden als hele dagen voor "binnen N dagen": naar boven afgerond (nooit mooier dan het is), minstens 1.
 * Eerst op een tiende dag afgerond, zodat 2,0000001 dag geen 3 wordt.
 */
export function naarHeleDagen(gemiddeldMs: number): number {
  return Math.max(1, Math.ceil(Math.round((gemiddeldMs / DAG_MS) * 10) / 10));
}

/**
 * "Reageert gemiddeld binnen N dagen op een reactie": alleen reacties op klussen in `klusIds` (die van dit bedrijf), vanaf `sinds`,
 * die het bedrijf beantwoordde (gekozen of afgewezen) en waarvan het antwoordmoment bekend is. Een reactie die verliep zonder
 * antwoord, is ingetrokken of stil is afgehandeld, heeft geen antwoordtijd en telt niet mee.
 */
export function gemiddeldeReactieDagen(reacties: readonly CijferReactie[], klusIds: ReadonlySet<string>, sinds: Date): number | null {
  let totaal = 0;
  let n = 0;
  for (const r of reacties) {
    if (!klusIds.has(r.shiftId)) continue;
    if (r.status !== "accepted" && r.status !== "declined") continue;
    if (!r.respondedAt) continue;
    const reageerde = Date.parse(r.at);
    const antwoord = Date.parse(r.respondedAt);
    if (!Number.isFinite(reageerde) || !Number.isFinite(antwoord) || antwoord < reageerde) continue;
    if (reageerde < sinds.getTime()) continue;
    totaal += antwoord - reageerde;
    n += 1;
  }
  return n < MIN_METINGEN ? null : naarHeleDagen(totaal / n);
}

/**
 * "Kiest bij N% van de geplaatste klussen iemand uit": klussen van het bedrijf die al begonnen zijn (de keuze is dan gemaakt of
 * gemist) en vanaf `sinds`; een klus met minstens één inplanning is een klus waarbij het bedrijf iemand uitkoos. Een concept
 * telt niet mee, een geannuleerde klus zonder inplanning ook niet (er was niets uit te kiezen of het bedrijf trok hem zelf in).
 */
export function keuzePercentage(klussen: readonly CijferKlus[], nu: Date, sinds: Date): number | null {
  let geplaatst = 0;
  let gekozen = 0;
  for (const k of klussen) {
    const begin = k.startsAt.getTime();
    if (!(begin >= sinds.getTime() && begin < nu.getTime())) continue;
    if (k.status === "DRAFT") continue;
    if (k.status === "CANCELLED" && k.toegewezen === 0) continue;
    geplaatst += 1;
    if (k.toegewezen > 0) gekozen += 1;
  }
  if (geplaatst < MIN_METINGEN) return null;
  // afronden mag nooit "100%" maken terwijl er een klus zonder keuze bij zat, of "0%" terwijl er wel een keuze was
  return Math.min(gekozen < geplaatst ? 99 : 100, Math.max(gekozen > 0 ? 1 : 0, Math.round((gekozen / geplaatst) * 100)));
}

/** "Betaalt gemiddeld binnen N dagen": betaalde facturen, betaald vanaf `sinds`, van uitgifte tot betaling. */
export function gemiddeldeBetaalDagen(facturen: readonly CijferFactuur[], sinds: Date): number | null {
  let totaal = 0;
  let n = 0;
  for (const f of facturen) {
    if (!f.issuedAt || !f.paidAt) continue;
    const uit = f.issuedAt.getTime();
    const betaald = f.paidAt.getTime();
    if (!Number.isFinite(uit) || !Number.isFinite(betaald) || betaald < uit) continue;
    if (betaald < sinds.getTime()) continue;
    totaal += betaald - uit;
    n += 1;
  }
  return n < MIN_METINGEN ? null : naarHeleDagen(totaal / n);
}
