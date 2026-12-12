// ---------------------------------------------------------------------------
// Weergaven & kliks (Admin → Mensen & bedrijven, 12 dec 2026, eigenaar: "hoeveel kan je traceren kwa bedrijven,
// pagina's, links, met de weergaven en kliks ervan ... en anders bouw het in"). Dit bestand is puur: het telt de
// gebeurtenissen van de eigen beacon (AnalyticsEvent) die lib/analytics/weergaven.ts ophaalt, per pagina, per link,
// per knop, per herkomst en per bedrijf.
//
// "Bezoeken" zijn sessies: een willekeurige code per tabblad, geen cookie en geen persoon. Wie twee tabbladen opent
// telt twee keer. Zoekmachines, scripts (meta.bot), eigen accounts en de beheerschermen tellen niet mee.
// ---------------------------------------------------------------------------

import { isExternDoel } from "@/lib/analytics/link-doel";

export interface WeergaveRij {
  type: string; // PAGEVIEW | CLICK | INTERACTION | CUSTOM
  path: string;
  sessionId: string;
  userId: string | null;
  label: string | null;
  /** meta.naar: waar de aangeklikte link heen gaat */
  naar: string | null;
  /** meta.bron / meta.campagne: utm_source en utm_campaign van het bezoek */
  bron: string | null;
  campagne: string | null;
  referrerHost: string | null;
  bot: boolean;
  at: Date;
}

const BEHEER = /^\/(admin|studio|os|terminal|api)(\/|$)/;

/** Telt deze gebeurtenis mee: geen script, geen eigen account, geen beheerscherm, geen servergebeurtenis. */
export function teltMee(r: WeergaveRij, eigen: ReadonlySet<string>): boolean {
  if (r.bot || r.sessionId === "server") return false;
  if (r.userId && eigen.has(r.userId)) return false;
  return !BEHEER.test(r.path);
}

export interface PaginaStand {
  path: string;
  weergaven: number;
  bezoeken: number;
  kliks: number;
  /** kliks per 100 weergaven, afgerond; null zonder weergaven */
  klikPer100: number | null;
  laatst: Date | null;
}

const later = (a: Date | null, b: Date): Date => (a && a > b ? a : b);

/** Per pagina: hoe vaak bekeken, door hoeveel bezoeken, en hoeveel kliks erop. Meeste weergaven eerst. */
export function perPagina(rijen: readonly WeergaveRij[]): PaginaStand[] {
  const per = new Map<string, { weergaven: number; sessies: Set<string>; kliks: number; laatst: Date | null }>();
  for (const r of rijen) {
    if (r.type !== "PAGEVIEW" && r.type !== "CLICK") continue;
    const p = per.get(r.path) ?? { weergaven: 0, sessies: new Set<string>(), kliks: 0, laatst: null };
    if (r.type === "PAGEVIEW") {
      p.weergaven += 1;
      p.sessies.add(r.sessionId);
    } else p.kliks += 1;
    p.laatst = later(p.laatst, r.at);
    per.set(r.path, p);
  }
  return [...per.entries()]
    .map(([path, p]) => ({ path, weergaven: p.weergaven, bezoeken: p.sessies.size, kliks: p.kliks, klikPer100: p.weergaven > 0 ? Math.round((p.kliks / p.weergaven) * 100) : null, laatst: p.laatst }))
    .sort((a, b) => b.weergaven - a.weergaven || b.kliks - a.kliks || a.path.localeCompare(b.path));
}

export interface LinkStand {
  doel: string;
  extern: boolean;
  kliks: number;
  bezoeken: number;
  /** de pagina waar het vaakst op deze link geklikt is */
  vanaf: string;
  /** op hoeveel verschillende pagina's op deze link geklikt is */
  paginas: number;
  laatst: Date | null;
}

/** Per link (waar hij heen gaat): hoeveel kliks, door hoeveel bezoeken, en vanaf welke pagina. Meeste kliks eerst. */
export function perLink(rijen: readonly WeergaveRij[]): LinkStand[] {
  const per = new Map<string, { kliks: number; sessies: Set<string>; vanaf: Map<string, number>; laatst: Date | null }>();
  for (const r of rijen) {
    if (r.type !== "CLICK" || !r.naar) continue;
    const l = per.get(r.naar) ?? { kliks: 0, sessies: new Set<string>(), vanaf: new Map<string, number>(), laatst: null };
    l.kliks += 1;
    l.sessies.add(r.sessionId);
    l.vanaf.set(r.path, (l.vanaf.get(r.path) ?? 0) + 1);
    l.laatst = later(l.laatst, r.at);
    per.set(r.naar, l);
  }
  return [...per.entries()]
    .map(([doel, l]) => ({
      doel,
      extern: isExternDoel(doel),
      kliks: l.kliks,
      bezoeken: l.sessies.size,
      vanaf: [...l.vanaf.entries()].sort(([pa, a], [pb, b]) => b - a || pa.localeCompare(pb))[0]?.[0] ?? "",
      paginas: l.vanaf.size,
      laatst: l.laatst,
    }))
    .sort((a, b) => b.kliks - a.kliks || a.doel.localeCompare(b.doel));
}

export interface KnopStand {
  path: string;
  label: string;
  kliks: number;
  bezoeken: number;
}

/** Per knop of linktekst op een pagina: hoeveel kliks. Dit werkt ook voor kliks van vóór 12 dec (zonder linkdoel). */
export function perKnop(rijen: readonly WeergaveRij[], max = 300): KnopStand[] {
  const per = new Map<string, { path: string; label: string; kliks: number; sessies: Set<string> }>();
  for (const r of rijen) {
    if (r.type !== "CLICK" || !r.label) continue;
    const sleutel = `${r.path}\n${r.label}`;
    const k = per.get(sleutel) ?? { path: r.path, label: r.label, kliks: 0, sessies: new Set<string>() };
    k.kliks += 1;
    k.sessies.add(r.sessionId);
    per.set(sleutel, k);
  }
  return [...per.values()]
    .map((k) => ({ path: k.path, label: k.label, kliks: k.kliks, bezoeken: k.sessies.size }))
    .sort((a, b) => b.kliks - a.kliks || a.path.localeCompare(b.path) || a.label.localeCompare(b.label))
    .slice(0, max);
}

export interface HerkomstStand {
  naam: string;
  soort: "campagne" | "site";
  bezoeken: number;
}

/**
 * Tussenstations die geen herkomst zijn (12 dec 2026, gemeten: het inlogscherm van Google stond op plek 2 en de
 * betaalpagina van Stripe op plek 7): iemand komt daar terug van inloggen of betalen, niet van buiten.
 */
const TUSSENSTATION = new Set(["accounts.google.com", "appleid.apple.com", "checkout.stripe.com", "connect.stripe.com", "hooks.stripe.com", "com.zekerflex.app"]);

/**
 * De site van herkomst zoals we hem tellen: zonder www. en zonder de mobiele of doorstuur-voorvoegsels van dezelfde
 * site (m.facebook.com, lm.facebook.com en l.instagram.com horen bij facebook.com en instagram.com). Null voor de
 * eigen site en voor een tussenstation.
 */
export function herkomstSite(host: string | null | undefined, eigenSites: ReadonlySet<string> = new Set()): string | null {
  const ruw = (host ?? "").trim().toLowerCase();
  if (!ruw) return null;
  if (TUSSENSTATION.has(ruw)) return null;
  const site = ruw.replace(/^(www|m|mobile|l|lm)\./, "");
  if (!site || TUSSENSTATION.has(site) || eigenSites.has(site) || eigenSites.has(ruw)) return null;
  return site;
}

/**
 * Waar bezoeken vandaan komen: de campagnecode van een gedeelde link (utm_source, met utm_campaign erachter) en de
 * site waar iemand vandaan kwam. Eén bezoek telt één keer per herkomst. De eigen site en tussenstations (inloggen,
 * betalen, de eigen app) tellen niet als herkomst.
 */
export function perHerkomst(rijen: readonly WeergaveRij[], eigenSites: readonly string[] = []): HerkomstStand[] {
  const eigen = new Set(eigenSites.map((s) => s.toLowerCase().replace(/^www\./, "")));
  const per = new Map<string, { naam: string; soort: "campagne" | "site"; sessies: Set<string> }>();
  const tel = (soort: "campagne" | "site", naam: string, sessie: string) => {
    const sleutel = `${soort}\n${naam}`;
    const h = per.get(sleutel) ?? { naam, soort, sessies: new Set<string>() };
    h.sessies.add(sessie);
    per.set(sleutel, h);
  };
  for (const r of rijen) {
    if (r.type !== "PAGEVIEW") continue;
    if (r.bron) tel("campagne", r.campagne ? `${r.bron} / ${r.campagne}` : r.bron, r.sessionId);
    const site = herkomstSite(r.referrerHost, eigen);
    if (site) tel("site", site, r.sessionId);
  }
  return [...per.values()]
    .map((h) => ({ naam: h.naam, soort: h.soort, bezoeken: h.sessies.size }))
    .sort((a, b) => b.bezoeken - a.bezoeken || a.naam.localeCompare(b.naam));
}

export interface BedrijfActiviteit {
  tenantId: string;
  weergaven: number;
  kliks: number;
  bezoeken: number;
  /** hoeveel accounts van dit bedrijf iets deden */
  accounts: number;
  laatst: Date | null;
}

/**
 * Per bedrijf: wat de accounts van dat bedrijf zelf deden (ingelogd). `leden` zegt bij welk bedrijf een account hoort;
 * een account bij twee bedrijven telt bij allebei.
 */
export function perBedrijf(rijen: readonly WeergaveRij[], leden: ReadonlyMap<string, readonly string[]>): Map<string, BedrijfActiviteit> {
  const per = new Map<string, { weergaven: number; kliks: number; sessies: Set<string>; accounts: Set<string>; laatst: Date | null }>();
  for (const r of rijen) {
    if (!r.userId || (r.type !== "PAGEVIEW" && r.type !== "CLICK")) continue;
    for (const tenantId of leden.get(r.userId) ?? []) {
      const b = per.get(tenantId) ?? { weergaven: 0, kliks: 0, sessies: new Set<string>(), accounts: new Set<string>(), laatst: null };
      if (r.type === "PAGEVIEW") b.weergaven += 1;
      else b.kliks += 1;
      b.sessies.add(r.sessionId);
      b.accounts.add(r.userId);
      b.laatst = later(b.laatst, r.at);
      per.set(tenantId, b);
    }
  }
  return new Map([...per.entries()].map(([tenantId, b]) => [tenantId, { tenantId, weergaven: b.weergaven, kliks: b.kliks, bezoeken: b.sessies.size, accounts: b.accounts.size, laatst: b.laatst }]));
}

export interface Totaal {
  weergaven: number;
  bezoeken: number;
  kliks: number;
  /** kliks waarvan we weten waar de link heen ging (vanaf 12 dec 2026) */
  linkKliks: number;
  /** daarvan naar buiten ZekerFlex */
  externeKliks: number;
}

export function totaal(rijen: readonly WeergaveRij[]): Totaal {
  const sessies = new Set<string>();
  const t: Totaal = { weergaven: 0, bezoeken: 0, kliks: 0, linkKliks: 0, externeKliks: 0 };
  for (const r of rijen) {
    if (r.type === "PAGEVIEW") {
      t.weergaven += 1;
      sessies.add(r.sessionId);
    } else if (r.type === "CLICK") {
      t.kliks += 1;
      if (r.naar) {
        t.linkKliks += 1;
        if (isExternDoel(r.naar)) t.externeKliks += 1;
      }
    }
  }
  t.bezoeken = sessies.size;
  return t;
}

/** Leest naar, bron, campagne en bot uit de meta van een gebeurtenis; alles wat geen tekst is wordt null. */
export function leesMeta(meta: unknown): { naar: string | null; bron: string | null; campagne: string | null; bot: boolean } {
  const m = meta && typeof meta === "object" && !Array.isArray(meta) ? (meta as Record<string, unknown>) : {};
  const tekst = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
  return { naar: tekst(m.naar), bron: tekst(m.bron), campagne: tekst(m.campagne), bot: m.bot === true };
}
