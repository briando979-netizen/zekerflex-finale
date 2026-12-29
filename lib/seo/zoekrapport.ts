import { amsterdamDayKey } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Beheer → Overzicht → Zoekprestaties (29 dec 2026): alle rekenregels van de
// zoekrapportage. Puur (geen prisma, geen kv, geen netwerk), 'nu' komt als
// parameter binnen; getest in tests/zoekrapport.test.ts.
//
// Plek: lager is beter. Een verschil in plek rekenen we daarom als "vorige min
// nu": positief = we zijn gestegen.
// ---------------------------------------------------------------------------

export const PERIODEN = [7, 28, 90, 365] as const;
export type Periode = (typeof PERIODEN)[number];

export const PERIODE_LABEL: Record<Periode, string> = { 7: "7 dagen", 28: "28 dagen", 90: "90 dagen", 365: "12 maanden" };

export function leesPeriode(raw: string | null | undefined): Periode {
  const n = Number(raw);
  return (PERIODEN as readonly number[]).includes(n) ? (n as Periode) : 28;
}

/** "2026-12-29" plus n kalenderdagen (ook negatief). */
export function plusDagen(dag: string, n: number): string {
  const [y, m, d] = dag.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Alle dagen van start tot en met eind. */
export function dagenTussen(start: string, eind: string): string[] {
  const uit: string[] = [];
  for (let dag = start; dag <= eind && uit.length < 800; dag = plusDagen(dag, 1)) uit.push(dag);
  return uit;
}

/** De Nederlandse kalenderdag `terug` dagen vóór nu. */
export const dagVoor = (now: Date, terug: number): string => plusDagen(amsterdamDayKey(now), -terug);

export interface Bereik {
  dagen: Periode;
  start: string;
  eind: string;
  vorigeStart: string;
  vorigeEind: string;
  /** false = de bron bewaart de vorige periode niet helemaal: dan tonen we geen verschillen */
  vergelijkbaar: boolean;
}

/** De periode die op `eind` eindigt en de even lange periode direct ervoor. `bewaart` = hoeveel dagen de bron terug kan. */
export function bepaalBereik(dagen: Periode, eind: string, bewaart = Number.POSITIVE_INFINITY): Bereik {
  const start = plusDagen(eind, -(dagen - 1));
  const vorigeEind = plusDagen(start, -1);
  return { dagen, start, eind, vorigeStart: plusDagen(vorigeEind, -(dagen - 1)), vorigeEind, vergelijkbaar: dagen * 2 <= bewaart };
}

export interface Rij {
  sleutel: string;
  weergaven: number;
  kliks: number;
  /** gemiddelde plek; null = onbekend */
  plek: number | null;
}

export interface Totaal {
  weergaven: number;
  kliks: number;
  /** doorklik als deel van 1; null zonder weergaven */
  ctr: number | null;
  plek: number | null;
}

export const ctrVan = (kliks: number, weergaven: number): number | null => (weergaven > 0 ? kliks / weergaven : null);

/** Optellen: de plek weegt mee naar het aantal weergaven. */
export function totaalVan(rijen: readonly Rij[]): Totaal {
  let weergaven = 0;
  let kliks = 0;
  let som = 0;
  let gewicht = 0;
  for (const r of rijen) {
    weergaven += r.weergaven;
    kliks += r.kliks;
    if (r.plek !== null && r.weergaven > 0) {
      som += r.plek * r.weergaven;
      gewicht += r.weergaven;
    }
  }
  return { weergaven, kliks, ctr: ctrVan(kliks, weergaven), plek: gewicht > 0 ? som / gewicht : null };
}

// "+ 0" maakt van -0 gewoon 0, anders staat er "-0" op het scherm
const een = (n: number) => Math.round(n * 10) / 10 + 0;

/** Verschil in procenten; null als er vorige periode niets was. */
export const procent = (nu: number, voor: number): number | null => (voor > 0 ? Math.round(((nu - voor) / voor) * 100) + 0 : null);

/** Verschil in plekken, positief = beter (hoger in de resultaten). */
export const plekWinst = (nu: number | null, voor: number | null): number | null => (nu === null || voor === null ? null : een(voor - nu));

export interface Vergelijking {
  sleutel: string;
  weergaven: number;
  kliks: number;
  ctr: number | null;
  plek: number | null;
  vorigeWeergaven: number;
  vorigeKliks: number;
  vorigePlek: number | null;
  /** meer (+) of minder (-) weergaven dan vorige periode */
  dWeergaven: number;
  /** positief = gestegen */
  dPlek: number | null;
  nieuw: boolean;
  verdwenen: boolean;
}

/** Zet nu en vorige periode naast elkaar. Meeste weergaven (nu) eerst, daarna wat verdwenen is. */
export function voegSamen(nu: readonly Rij[], vorige: readonly Rij[]): Vergelijking[] {
  const oud = new Map(vorige.map((r) => [r.sleutel, r]));
  const gezien = new Set<string>();
  const uit: Vergelijking[] = [];
  const maak = (sleutel: string, n: Rij | undefined, v: Rij | undefined): Vergelijking => ({
    sleutel,
    weergaven: n?.weergaven ?? 0,
    kliks: n?.kliks ?? 0,
    ctr: ctrVan(n?.kliks ?? 0, n?.weergaven ?? 0),
    plek: n?.plek ?? null,
    vorigeWeergaven: v?.weergaven ?? 0,
    vorigeKliks: v?.kliks ?? 0,
    vorigePlek: v?.plek ?? null,
    dWeergaven: (n?.weergaven ?? 0) - (v?.weergaven ?? 0),
    dPlek: plekWinst(n?.plek ?? null, v?.plek ?? null),
    nieuw: Boolean(n) && !v,
    verdwenen: !n && Boolean(v),
  });
  for (const r of nu) {
    gezien.add(r.sleutel);
    uit.push(maak(r.sleutel, r, oud.get(r.sleutel)));
  }
  for (const r of vorige) if (!gezien.has(r.sleutel)) uit.push(maak(r.sleutel, undefined, r));
  return uit.sort((a, b) => b.weergaven - a.weergaven || b.vorigeWeergaven - a.vorigeWeergaven || a.sleutel.localeCompare(b.sleutel));
}

/** Niet meer dan `max` regels die er nu staan, plus `maxWeg` verdwenen regels. */
export function kort(lijst: readonly Vergelijking[], max = 1000, maxWeg = 200): Vergelijking[] {
  return [...lijst.filter((r) => !r.verdwenen).slice(0, max), ...lijst.filter((r) => r.verdwenen).slice(0, maxWeg)];
}

export const PLEKVAKKEN = [
  { id: "1-3", label: "Plek 1–3", uitleg: "helemaal bovenaan", tot: 3 },
  { id: "4-10", label: "Plek 4–10", uitleg: "de rest van de eerste pagina", tot: 10 },
  { id: "11-20", label: "Plek 11–20", uitleg: "tweede pagina", tot: 20 },
  { id: "21-50", label: "Plek 21–50", uitleg: "pagina 3 tot 5", tot: 50 },
  { id: "51+", label: "Plek 51 en lager", uitleg: "zo goed als onzichtbaar", tot: Number.POSITIVE_INFINITY },
] as const;
export type PlekVak = (typeof PLEKVAKKEN)[number]["id"];

/** Het vak van een gemiddelde plek, op hele plekken afgerond (10,4 is nog de eerste pagina). */
export function plekVak(plek: number | null): PlekVak | null {
  if (plek === null) return null;
  const p = Math.round(plek);
  return PLEKVAKKEN.find((v) => p <= v.tot)?.id ?? "51+";
}

export interface VerdelingRij {
  id: PlekVak;
  label: string;
  uitleg: string;
  nu: number;
  vorige: number;
}

export function plekVerdeling(lijst: readonly Vergelijking[]): VerdelingRij[] {
  return PLEKVAKKEN.map((v) => ({
    id: v.id,
    label: v.label,
    uitleg: v.uitleg,
    nu: lijst.filter((r) => !r.verdwenen && plekVak(r.plek) === v.id).length,
    vorige: lijst.filter((r) => !r.nieuw && plekVak(r.vorigePlek) === v.id).length,
  }));
}

/** Onder dit aantal weergaven zegt een stijging of daling niets (één toevallige bezoeker verschuift de plek al). */
export const DREMPEL: Record<Periode, number> = { 7: 5, 28: 10, 90: 20, 365: 50 };

export interface Bewegers {
  plekOmhoog: Vergelijking[];
  plekOmlaag: Vergelijking[];
  weergavenOmhoog: Vergelijking[];
  weergavenOmlaag: Vergelijking[];
}

export function bewegers(lijst: readonly Vergelijking[], drempel: number, max = 10): Bewegers {
  // voor de plek moeten beide perioden genoeg weergaven hebben; voor weergaven is één van de twee genoeg
  const metPlek = lijst.filter((r) => r.dPlek !== null && Math.min(r.weergaven, r.vorigeWeergaven) >= drempel);
  const metAantal = lijst.filter((r) => Math.max(r.weergaven, r.vorigeWeergaven) >= drempel);
  return {
    plekOmhoog: metPlek.filter((r) => (r.dPlek ?? 0) > 0).sort((a, b) => (b.dPlek ?? 0) - (a.dPlek ?? 0) || b.weergaven - a.weergaven).slice(0, max),
    plekOmlaag: metPlek.filter((r) => (r.dPlek ?? 0) < 0).sort((a, b) => (a.dPlek ?? 0) - (b.dPlek ?? 0) || b.weergaven - a.weergaven).slice(0, max),
    weergavenOmhoog: metAantal.filter((r) => r.dWeergaven > 0).sort((a, b) => b.dWeergaven - a.dWeergaven).slice(0, max),
    weergavenOmlaag: metAantal.filter((r) => r.dWeergaven < 0).sort((a, b) => a.dWeergaven - b.dWeergaven).slice(0, max),
  };
}

export const KANS_MAX_CTR = 0.03;

export interface Kans extends Vergelijking {
  advies: string;
}

/** Plek 4–20, veel weergaven en weinig kliks: daar is het makkelijkst iets te winnen. */
export function kansen(lijst: readonly Vergelijking[], drempel: number, max = 15): Kans[] {
  return lijst
    .filter((r) => {
      if (r.plek === null || r.weergaven < drempel) return false;
      const p = Math.round(r.plek);
      return p >= 4 && p <= 20 && (r.ctr ?? 0) < KANS_MAX_CTR;
    })
    .sort((a, b) => b.weergaven - a.weergaven)
    .slice(0, max)
    .map((r) => ({
      ...r,
      advies:
        Math.round(r.plek ?? 0) <= 10
          ? "Staat al op de eerste pagina maar bijna niemand klikt: een duidelijkere titel en omschrijving kan meer bezoek opleveren."
          : "Staat op de tweede pagina: de pagina uitbreiden en er vaker naar verwijzen kan hem naar de eerste pagina brengen.",
    }));
}

export interface DagCijfer {
  datum: string;
  weergaven: number;
  kliks: number;
  plek: number | null;
}

/** Elke dag van de periode, ook de dagen zonder cijfers. De sleutel van de rij is de datum. */
export function perDag(rijen: readonly Rij[], start: string, eind: string): DagCijfer[] {
  const per = new Map<string, Rij[]>();
  for (const r of rijen) per.set(r.sleutel, [...(per.get(r.sleutel) ?? []), r]);
  return dagenTussen(start, eind).map((datum) => {
    const t = totaalVan(per.get(datum) ?? []);
    return { datum, weergaven: t.weergaven, kliks: t.kliks, plek: t.plek === null ? null : een(t.plek) };
  });
}

export interface DatumRij extends Rij {
  datum: string;
}

/** Telt losse regels (met datum) binnen start..eind op per sleutel. */
export function telOp(rijen: readonly DatumRij[], start: string, eind: string): Rij[] {
  const per = new Map<string, Rij[]>();
  for (const r of rijen) {
    if (r.datum < start || r.datum > eind) continue;
    const lijst = per.get(r.sleutel);
    if (lijst) lijst.push(r);
    else per.set(r.sleutel, [r]);
  }
  return [...per.entries()].map(([sleutel, lijst]) => {
    const t = totaalVan(lijst);
    return { sleutel, weergaven: t.weergaven, kliks: t.kliks, plek: t.plek };
  });
}

const LANDEN: Record<string, string> = {
  nld: "Nederland", bel: "België", deu: "Duitsland", fra: "Frankrijk", gbr: "Verenigd Koninkrijk", usa: "Verenigde Staten",
  pol: "Polen", rou: "Roemenië", ukr: "Oekraïne", bgr: "Bulgarije", esp: "Spanje", ita: "Italië", prt: "Portugal",
  tur: "Turkije", mar: "Marokko", sur: "Suriname", ind: "India", chn: "China", irl: "Ierland", aut: "Oostenrijk",
  che: "Zwitserland", dnk: "Denemarken", swe: "Zweden", nor: "Noorwegen", grc: "Griekenland", hun: "Hongarije",
  ltu: "Litouwen", lva: "Letland", cze: "Tsjechië", svk: "Slowakije", can: "Canada", bra: "Brazilië", idn: "Indonesië",
  pak: "Pakistan", egy: "Egypte", nga: "Nigeria", cuw: "Curaçao", abw: "Aruba", zaf: "Zuid-Afrika", aus: "Australië",
};
export const landNaam = (code: string): string => LANDEN[code.toLowerCase()] ?? (code.toUpperCase() || "Onbekend");

const APPARATEN: Record<string, string> = { mobile: "Telefoon", desktop: "Computer", tablet: "Tablet" };
export const apparaatNaam = (code: string): string => APPARATEN[code.toLowerCase()] ?? (code || "Onbekend");

/** Getal met een komma, zoals Excel in het Nederlands het verwacht. */
const csvGetal = (n: number | null, decimalen = 0): string => (n === null ? "" : n.toFixed(decimalen).replace(".", ","));

/** Zorgt dat een cel in Excel niet als formule wordt uitgevoerd (zoektermen typt een vreemde). */
export function csvCel(s: string): string {
  const veilig = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\r\n]/.test(veilig) ? `"${veilig.replace(/"/g, '""')}"` : veilig;
}

export function csvVan(lijst: readonly Vergelijking[], eersteKolom: string, vergelijkbaar: boolean): string {
  const kop = [eersteKolom, "Weergaven", "Kliks", "Doorklik %", "Plek"];
  if (vergelijkbaar) kop.push("Weergaven vorige periode", "Kliks vorige periode", "Plek vorige periode", "Verschil weergaven", "Plekken gestegen");
  const regels = lijst.map((r) => {
    const cel = [csvCel(r.sleutel), csvGetal(r.weergaven), csvGetal(r.kliks), csvGetal(r.ctr === null ? null : r.ctr * 100, 2), csvGetal(r.plek, 1)];
    if (vergelijkbaar) {
      // verschillen zijn getallen (een min ervoor is hier geen formule)
      cel.push(csvGetal(r.vorigeWeergaven), csvGetal(r.vorigeKliks), csvGetal(r.vorigePlek, 1), csvGetal(r.dWeergaven), csvGetal(r.dPlek, 1));
    }
    return cel.join(";");
  });
  return `\uFEFF${[kop.join(";"), ...regels].join("\r\n")}\r\n`;
}

export interface ZoekBezoek {
  sessie: string;
  /** naam van de zoekmachine; null = geen zoekbezoek */
  machine: string | null;
  path: string;
  at: Date;
}

export interface EigenCijfers {
  totaal: number;
  vorigTotaal: number;
  dagen: { datum: string; sessies: number }[];
  binnenkomst: { path: string; sessies: number; vorige: number }[];
  machines: { naam: string; sessies: number }[];
}

/** Eén zoekbezoek = één sessie: de eerste pagina die via een zoekmachine binnenkwam, op de Nederlandse dag daarvan. */
export function zoekBezoeken(rijen: readonly ZoekBezoek[], bereik: Bereik): EigenCijfers {
  const eerste = new Map<string, ZoekBezoek>();
  for (const r of rijen) {
    if (!r.machine) continue;
    const e = eerste.get(r.sessie);
    if (!e || r.at < e.at) eerste.set(r.sessie, r);
  }
  const perDagTel = new Map<string, number>(dagenTussen(bereik.start, bereik.eind).map((d) => [d, 0]));
  const paden = new Map<string, { sessies: number; vorige: number }>();
  const machines = new Map<string, number>();
  let totaal = 0;
  let vorigTotaal = 0;
  for (const r of eerste.values()) {
    const dag = amsterdamDayKey(r.at);
    const nu = dag >= bereik.start && dag <= bereik.eind;
    if (!nu && !(dag >= bereik.vorigeStart && dag <= bereik.vorigeEind)) continue;
    const p = paden.get(r.path) ?? { sessies: 0, vorige: 0 };
    if (nu) {
      totaal += 1;
      p.sessies += 1;
      perDagTel.set(dag, (perDagTel.get(dag) ?? 0) + 1);
      machines.set(r.machine ?? "", (machines.get(r.machine ?? "") ?? 0) + 1);
    } else {
      vorigTotaal += 1;
      p.vorige += 1;
    }
    paden.set(r.path, p);
  }
  return {
    totaal,
    vorigTotaal,
    dagen: [...perDagTel.entries()].map(([datum, sessies]) => ({ datum, sessies })),
    binnenkomst: [...paden.entries()]
      .map(([path, p]) => ({ path, ...p }))
      .filter((p) => p.sessies > 0)
      .sort((a, b) => b.sessies - a.sessies || a.path.localeCompare(b.path))
      .slice(0, 25),
    machines: [...machines.entries()].map(([naam, sessies]) => ({ naam, sessies })).sort((a, b) => b.sessies - a.sessies),
  };
}

export interface GoogleRapport {
  bereik: Bereik;
  totaal: Totaal;
  vorigTotaal: Totaal;
  dagen: DagCijfer[];
  zoektermen: Vergelijking[];
  paginas: Vergelijking[];
  landen: Vergelijking[];
  apparaten: Vergelijking[];
  verdeling: VerdelingRij[];
  bewegers: Bewegers;
  kansen: Kans[];
  opgehaaldOp: string;
}

export interface Ruw {
  datums: Rij[];
  zoektermen: Rij[];
  paginas: Rij[];
  landen: Rij[];
  apparaten: Rij[];
}

/** Van de ruwe rijen (nu en vorige) naar het rapport. Verdeling, bewegers en kansen rekenen op álle zoektermen. */
export function maakRapport(bereik: Bereik, nu: Ruw, vorige: Ruw, opgehaaldOp: Date): GoogleRapport {
  // niet te vergelijken = de vorige periode is onvolledig: dan komt er niets van in de lijsten (geen "verdwenen" regels)
  const oud: Ruw = bereik.vergelijkbaar ? vorige : { datums: vorige.datums, zoektermen: [], paginas: [], landen: [], apparaten: [] };
  const alle = voegSamen(nu.zoektermen, oud.zoektermen);
  const drempel = DREMPEL[bereik.dagen];
  return {
    bereik,
    // de totalen komen uit de dagcijfers: bij de zoektermen laat Google zeldzame zoekopdrachten weg
    totaal: totaalVan(nu.datums),
    vorigTotaal: totaalVan(vorige.datums),
    dagen: perDag(nu.datums, bereik.start, bereik.eind),
    zoektermen: kort(alle),
    paginas: kort(voegSamen(nu.paginas, oud.paginas)),
    landen: voegSamen(nu.landen, oud.landen).slice(0, 10),
    apparaten: voegSamen(nu.apparaten, oud.apparaten),
    verdeling: plekVerdeling(alle),
    bewegers: bewegers(alle, drempel),
    kansen: kansen(alle, drempel),
    opgehaaldOp: opgehaaldOp.toISOString(),
  };
}
