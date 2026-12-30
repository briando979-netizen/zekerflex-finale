import { amsterdamParts } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// "Jouw jaar" (9 dec 2026): het jaaroverzicht in dia's voor de werker (app/dashboard/jaar, components/app/JaarVerhaal.tsx).
// Dit is de pure rekenkern: platte rijen erin (één per goedgekeurde dienst), cijfers eruit. Geen prisma en geen klok:
// elke dag, weekdag en maand is een Amsterdamse kalenderdag (lib/time/amsterdam.ts), want de server draait in UTC.
// De rijen haalt lib/worker/jaar-in-cijfers.ts op; de teksten staan in lib/i18n/jaar.ts.
// ---------------------------------------------------------------------------

/** Uitbetaald binnen zoveel dagen na goedkeuring telt als snel (de dia Betaling). */
export const JAAR_BETAAL_DAGEN = 3;

/** Vanaf deze dag in december staat "Jouw jaar" in de app, tot en met 31 december; op 1 januari is het weer weg. */
export const JAAR_KAART_VANAF_DAG = 15;

/** Een redelijke ondergrens voor ?jaar= (een jaar daarvoor is altijd leeg). */
export const JAAR_VANAF = 2020;

const DAG_MS = 86_400_000;

/** Eén goedgekeurde of betaalde dienst. */
export interface JaarRij {
  /** begin van de dienst (Timesheet.scheduledStart) */
  start: Date;
  /** goedgekeurde minuten (Timesheet.billableMinutes) */
  minuten: number;
  /** uurtarief in centen (Timesheet.hourlyRateCents) */
  tariefCents: number;
  /** wie de klus gaf (de tenant van de vestiging): telt voor "verschillende opdrachtgevers" */
  opdrachtgever: string;
  /** de functie zoals het bedrijf de klus noemde (Shift.title): telt voor "meest gevraagde functie" */
  functie: string;
  /** goedgekeurd op (of anders ingediend op); null = onbekend */
  goedgekeurdOp: Date | null;
  /** het geld stond bij de werker (Payment.settledAt); null = nog niet uitbetaald */
  uitbetaaldOp: Date | null;
}

/** De cijfers van één jaar: alleen getallen (geen Date), zodat de pagina ze zo aan het clientscherm geeft. */
export interface JaarCijfers {
  jaar: number;
  klussen: number;
  opdrachtgevers: number;
  minuten: number;
  /** uren met één decimaal, zoals het jaaroverzicht voor de aangifte (lib/worker/annual-summary.ts) */
  uren: number;
  /** bruto: minuten × uurtarief, per dienst afgerond (zoals de kluspagina zonder factuur) */
  verdiendCents: number;
  /** 0 = zondag … 6 = zaterdag (zoals amsterdamParts): de dag met de meeste diensten; null in een leeg jaar */
  favorieteWeekdag: number | null;
  /** 1 = januari … 12 = december: de maand met de meeste gewerkte minuten; null in een leeg jaar */
  topMaand: number | null;
  /** de meeste kalenderdagen achter elkaar met minstens één dienst */
  langsteReeks: number;
  /** het aantal verschillende kalenderdagen met minstens één dienst */
  gewerkteDagen: number;
  /** de functie met de meeste diensten (dan de meeste minuten); null in een leeg jaar of zonder functienamen */
  topFunctie: { naam: string; klussen: number } | null;
  /** gewogen naar de gewerkte minuten; null in een leeg jaar */
  gemiddeldTariefCents: number | null;
  /** deel (0-100) van de uitbetaalde uren dat binnen `dagen` na goedkeuring binnen was; null zonder uitbetaalde uren */
  betaling: { procent: number; dagen: number } | null;
}

/** Dagnummer van een kalenderdag (dagen sinds 1-1-1970): opeenvolgende dagen schelen precies 1, ook rond de zomertijd. */
function dagNummer(p: { year: number; month: number; day: number }): number {
  return Math.round(Date.UTC(p.year, p.month - 1, p.day) / DAG_MS);
}

/** De langste rij opeenvolgende dagnummers. */
function langsteRij(dagen: Iterable<number>): number {
  const lijst = [...new Set(dagen)].sort((a, b) => a - b);
  let langste = 0;
  let huidig = 0;
  let vorige: number | null = null;
  for (const d of lijst) {
    huidig = vorige !== null && d === vorige + 1 ? huidig + 1 : 1;
    if (huidig > langste) langste = huidig;
    vorige = d;
  }
  return langste;
}

// Bij gelijkspel wint de eerste dag van de week (maandag), zoals de Nederlandse kalender.
const WEEK_VOLGORDE = [1, 2, 3, 4, 5, 6, 0] as const;

/**
 * Rekent de cijfers van `jaar` uit. Alleen diensten met een begin in dat Amsterdamse jaar en met gewerkte minuten tellen;
 * de rest (een ander jaar, nul minuten) wordt overgeslagen.
 */
export function jaarCijfers(rijen: readonly JaarRij[], jaar: number): JaarCijfers {
  const perWeekdag = Array.from({ length: 7 }, () => ({ klussen: 0, minuten: 0 }));
  const perMaand = Array.from({ length: 12 }, () => 0);
  const dagen: number[] = [];
  const opdrachtgevers = new Set<string>();
  // sleutel = de functie zonder hoofdletters en dubbele spaties; naam = zoals hij de eerste keer geschreven stond
  const perFunctie = new Map<string, { naam: string; klussen: number; minuten: number }>();
  let klussen = 0;
  let minuten = 0;
  let verdiendCents = 0;
  let tariefMaalMinuten = 0;
  let betaaldeMinuten = 0;
  let snelleMinuten = 0;

  for (const r of rijen) {
    if (!(r.minuten > 0)) continue;
    const p = amsterdamParts(r.start);
    if (p.year !== jaar) continue;
    klussen += 1;
    minuten += r.minuten;
    verdiendCents += Math.round((r.minuten / 60) * r.tariefCents);
    tariefMaalMinuten += r.minuten * r.tariefCents;
    opdrachtgevers.add(r.opdrachtgever);
    dagen.push(dagNummer(p));
    const naam = r.functie.trim().replace(/\s+/g, " ");
    if (naam) {
      const sleutel = naam.toLocaleLowerCase("nl");
      const f = perFunctie.get(sleutel) ?? { naam, klussen: 0, minuten: 0 };
      f.klussen += 1;
      f.minuten += r.minuten;
      perFunctie.set(sleutel, f);
    }
    const wd = perWeekdag[p.weekday];
    if (wd) {
      wd.klussen += 1;
      wd.minuten += r.minuten;
    }
    perMaand[p.month - 1] = (perMaand[p.month - 1] ?? 0) + r.minuten;
    // dezelfde rekensom als de kluspagina (indienen → uitbetaling, hele dagen), maar vanaf de goedkeuring
    if (r.uitbetaaldOp && r.goedgekeurdOp) {
      betaaldeMinuten += r.minuten;
      const d = Math.max(0, Math.round((r.uitbetaaldOp.getTime() - r.goedgekeurdOp.getTime()) / DAG_MS));
      if (d <= JAAR_BETAAL_DAGEN) snelleMinuten += r.minuten;
    }
  }

  let favorieteWeekdag: number | null = null;
  let besteDag = { klussen: 0, minuten: 0 };
  for (const d of WEEK_VOLGORDE) {
    const w = perWeekdag[d] ?? { klussen: 0, minuten: 0 };
    if (w.klussen > besteDag.klussen || (w.klussen === besteDag.klussen && w.minuten > besteDag.minuten)) {
      favorieteWeekdag = d;
      besteDag = w;
    }
  }

  let topMaand: number | null = null;
  let besteMaand = 0;
  for (let i = 0; i < perMaand.length; i++) {
    const m = perMaand[i] ?? 0;
    if (m > besteMaand) {
      topMaand = i + 1;
      besteMaand = m;
    }
  }

  // bij gelijkspel: de meeste minuten, daarna het alfabet (altijd dezelfde uitkomst)
  let topFunctie: { naam: string; klussen: number } | null = null;
  let besteFunctie: { naam: string; klussen: number; minuten: number } | null = null;
  for (const [, f] of [...perFunctie.entries()].sort(([a], [b]) => a.localeCompare(b, "nl"))) {
    if (!besteFunctie || f.klussen > besteFunctie.klussen || (f.klussen === besteFunctie.klussen && f.minuten > besteFunctie.minuten)) {
      besteFunctie = f;
      topFunctie = { naam: f.naam, klussen: f.klussen };
    }
  }

  return {
    jaar,
    klussen,
    opdrachtgevers: opdrachtgevers.size,
    minuten,
    uren: Math.round((minuten / 60) * 10) / 10,
    verdiendCents,
    favorieteWeekdag,
    topMaand,
    langsteReeks: langsteRij(dagen),
    gewerkteDagen: new Set(dagen).size,
    topFunctie,
    gemiddeldTariefCents: minuten > 0 ? Math.round(tariefMaalMinuten / minuten) : null,
    betaling: betaaldeMinuten > 0 ? { procent: Math.round((snelleMinuten / betaaldeMinuten) * 100), dagen: JAAR_BETAAL_DAGEN } : null,
  };
}

/** Nog geen gewerkte uren in dit jaar: dan krijgt de werker de korte versie. */
export function leegJaar(c: JaarCijfers): boolean {
  return c.klussen === 0;
}

/**
 * "Jouw jaar" (de kaart én de pagina) staat elk jaar van 15 tot en met 31 december (Amsterdamse tijd) in de app en is op
 * 1 januari vanzelf weg (eigenaar, 30 dec 2026). Daarbuiten stuurt /dashboard/jaar door naar de klussen.
 */
export function jaarKaartZichtbaar(nu: Date): boolean {
  const { month, day } = amsterdamParts(nu);
  return month === 12 && day >= JAAR_KAART_VANAF_DAG;
}

/** Het jaar waar de kaart over gaat: in januari het jaar dat net voorbij is, anders het lopende jaar. */
export function jaarVoorKaart(nu: Date): number {
  const p = amsterdamParts(nu);
  return p.month === 1 ? p.year - 1 : p.year;
}

/** Het jaar uit ?jaar=2026: vier cijfers, van JAAR_VANAF tot en met het lopende jaar. Anders null (dan geldt jaarVoorKaart). */
export function leesJaar(waarde: string | readonly string[] | undefined, nu: Date): number | null {
  const w = typeof waarde === "string" ? waarde : waarde?.[0];
  if (!w || !/^\d{4}$/.test(w)) return null;
  const jaar = Number(w);
  return jaar >= JAAR_VANAF && jaar <= amsterdamParts(nu).year ? jaar : null;
}
