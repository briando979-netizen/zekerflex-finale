// Ontdekken (de klussenlijst van de werker, components/app/MarketplaceView.tsx), 9 dec 2026: de sortering "Aanbevolen"
// en het filter "Jouw beschikbare dagen". Puur (geen prisma/kv/klok): de lijst draait in de browser en de tests
// rekenen het na (tests/ontdekken-kern.test.ts).

/** Wat de aanbevolen volgorde van een klus nodig heeft (een deel van MarketplaceShift). */
export interface AanbevolenKlus {
  startsAt: Date | string;
  /** de matchscore 0..1 (alleen met een thuisadres; lib/dashboard/marketplace.ts) */
  match?: { score: number; belowDesiredRate?: boolean } | null;
  /** het bedrijf heeft jou als favoriet: daar maak je de meeste kans */
  favorietBijBedrijf?: boolean;
  /** je volgt dit bedrijf */
  followed?: boolean;
  /** hoe vaak je hier al werkte */
  workedHereBefore?: number;
  /** overlapt met werk dat je al hebt: daarop reageren kan niet */
  busy?: boolean;
}

/**
 * Hoe goed een klus bij je past, voor "Aanbevolen": de matchscore (zonder thuisadres een neutrale 0,5), plus een
 * duwtje voor bedrijven waar je favoriet bent, die je volgt of waar je al werkte; een klus die met je eigen werk
 * overlapt zakt naar onderen, een tarief onder je wens iets omlaag.
 */
export function aanbevolenScore(s: AanbevolenKlus): number {
  const score = s.match && Number.isFinite(s.match.score) ? Math.min(1, Math.max(0, s.match.score)) : 0.5;
  let uit = score;
  if (s.favorietBijBedrijf) uit += 0.3;
  if (s.followed) uit += 0.2;
  if ((s.workedHereBefore ?? 0) > 0) uit += 0.1;
  if (s.match?.belowDesiredRate) uit -= 0.25;
  if (s.busy) uit -= 1;
  return uit;
}

const tijd = (d: Date | string): number => {
  const t = new Date(d).getTime();
  return Number.isFinite(t) ? t : Number.MAX_SAFE_INTEGER;
};

/** Sorteerfunctie voor "Aanbevolen": hoogste score eerst; bij gelijke score de klus die het eerst begint. */
export function vergelijkAanbevolen(a: AanbevolenKlus, b: AanbevolenKlus): number {
  const verschil = aanbevolenScore(b) - aanbevolenScore(a);
  if (Math.abs(verschil) > 1e-9) return verschil;
  return tijd(a.startsAt) - tijd(b.startsAt);
}

/** De weekdagen in de volgorde van het scherm: maandag tot en met zondag (0 = zondag, zoals Date#getDay). */
export const WEEKDAGEN_MA_ZO = [1, 2, 3, 4, 5, 6, 0] as const;

/**
 * De weekdagen waarop de werker in zijn voorkeuren beschikbaar is (prefs.availability: weekdag → dagdelen). Een dag
 * zonder dagdelen telt niet; niets ingevuld geeft een lege lijst (dan is er geen "Mijn beschikbaarheid"-knop).
 */
export function beschikbareWeekdagen(availability: unknown): number[] {
  if (!availability || typeof availability !== "object") return [];
  const uit: number[] = [];
  for (const dag of WEEKDAGEN_MA_ZO) {
    const delen = (availability as Record<string, unknown>)[String(dag)];
    if (Array.isArray(delen) && delen.length > 0) uit.push(dag);
  }
  return uit;
}

/** Past een klus op deze weekdag bij het filter? Een leeg filter laat alles door. */
export function pastBijWeekdagen(weekdag: number, gekozen: ReadonlySet<number>): boolean {
  return gekozen.size === 0 || gekozen.has(weekdag);
}

// ── De maandkalender bij Dagen (ronde 3, 9 dec 2026) ────────────────────────

const twee = (n: number) => String(n).padStart(2, "0");

/** De dagsleutel zoals amsterdamDayKey hem maakt: "2026-12-09". */
export const dagSleutel = (jaar: number, maand: number, dag: number): string => `${jaar}-${twee(maand)}-${twee(dag)}`;

/**
 * Eén maand als weken van maandag tot en met zondag. Elke plek is een dagsleutel, of null vóór de eerste en na de laatste
 * dag van de maand. Rekent in kalenderdagen (UTC-datums), dus zonder last van zomer- of wintertijd.
 */
export function maandRaster(jaar: number, maand: number): (string | null)[][] {
  const eerste = new Date(Date.UTC(jaar, maand - 1, 1));
  const aantal = new Date(Date.UTC(jaar, maand, 0)).getUTCDate();
  const voor = (eerste.getUTCDay() + 6) % 7; // maandag = 0
  const plekken: (string | null)[] = Array.from({ length: voor }, () => null);
  for (let d = 1; d <= aantal; d += 1) plekken.push(dagSleutel(jaar, maand, d));
  while (plekken.length % 7 !== 0) plekken.push(null);
  const weken: (string | null)[][] = [];
  for (let i = 0; i < plekken.length; i += 7) weken.push(plekken.slice(i, i + 7));
  return weken;
}

/** Een maand verder of terug (over de jaargrens heen). */
export function schuifMaand(jaar: number, maand: number, stap: number): { jaar: number; maand: number } {
  const d = new Date(Date.UTC(jaar, maand - 1 + stap, 1));
  return { jaar: d.getUTCFullYear(), maand: d.getUTCMonth() + 1 };
}

/** Hoeveel maanden b na a ligt (negatief als eerder). */
export function maandenTussen(a: { jaar: number; maand: number }, b: { jaar: number; maand: number }): number {
  return (b.jaar - a.jaar) * 12 + (b.maand - a.maand);
}

/** De hoogste stand van de tariefschuif in hele euro's: het hoogste tarief in de lijst (naar boven), minstens 40. */
export function tariefSchuifMax(tarievenInCenten: readonly number[], huidig = 0): number {
  let max = 40;
  for (const c of tarievenInCenten) if (Number.isFinite(c)) max = Math.max(max, Math.ceil(c / 100));
  return Math.max(max, Math.ceil(huidig));
}
