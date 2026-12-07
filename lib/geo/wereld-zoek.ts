import { logger } from "@/lib/logger";
import { isGesanctioneerdLand } from "@/lib/geo/vestiging-land";

// ---------------------------------------------------------------------------
// Een plaats zoeken overal ter wereld, voor "Waar wil je klussen doen?" (7 dec 2026, eigenaar: "overal in de wereld
// moet je kunnen aanmelden"). PDOK (lib/geo/pdok.ts) kent alleen Nederland; dit gaat naar OpenStreetMap (Nominatim),
// gratis en zonder sleutel, met dezelfde spelregels als de thuisbasis (lib/geo/thuisbasis.ts):
//   • alleen de zoekterm gaat naar buiten; nooit wie er zoekt;
//   • één aanvraag per seconde en een eerlijke User-Agent, via de wachtrij van lib/integrations/osm-plaatsen.ts;
//   • Nominatim staat geen zoeken-tijdens-het-typen toe: het scherm zoekt alleen na een druk op de knop;
//   • de zoekterm komt nooit in een log.
// Landen onder sancties (lib/geo/vestiging-land.ts) komen niet in de lijst: werken kan daar niet via ZekerFlex.
// ---------------------------------------------------------------------------

const NOMINATIM_ZOEK = "https://nominatim.openstreetmap.org/search";
const TIMEOUT_MS = 8_000;
const CACHE_MS = 60 * 60_000;
const CACHE_MAX = 200;
const AANTAL = 6;

export interface WereldPlek {
  /** "Paramaribo, Suriname" */
  naam: string;
  lat: number;
  lon: number;
  /** de plaats zelf ("Paramaribo"), of null als OSM er geen noemt */
  plaats: string | null;
  /** ISO-landcode in hoofdletters, of null */
  land: string | null;
}

// Een uur onthouden; gedeeld via globalThis, want Next bundelt elke route apart.
const g = globalThis as unknown as { __zfWereldZoek?: Map<string, { tot: number; plekken: WereldPlek[] }> };
const cache = (g.__zfWereldZoek ??= new Map());

/** Voor tests. */
export function wereldZoekVergeetAlles(): void {
  cache.clear();
}

function getal(v: unknown): number | null {
  const n = typeof v === "string" && v.trim() ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

function tekst(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

/** Het antwoord van Nominatim (jsonv2 met addressdetails) naar plekken; wat geen punt of naam heeft, valt af. */
export function leesWereldPlekken(data: unknown): WereldPlek[] {
  if (!Array.isArray(data)) return [];
  const uit: WereldPlek[] = [];
  for (const rij of data as Record<string, unknown>[]) {
    if (!rij || typeof rij !== "object") continue;
    const lat = getal(rij.lat);
    const lon = getal(rij.lon);
    if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) continue;
    const adres = rij.address && typeof rij.address === "object" ? (rij.address as Record<string, unknown>) : {};
    const land = tekst(adres.country_code)?.toUpperCase() ?? null;
    if (land && isGesanctioneerdLand(land)) continue;
    let plaats: string | null = null;
    for (const k of ["city", "town", "village", "municipality", "hamlet", "suburb", "county", "state"]) {
      plaats = tekst(adres[k]);
      if (plaats) break;
    }
    plaats ??= tekst(rij.name);
    const landNaam = tekst(adres.country);
    const naam = plaats ? [plaats, landNaam].filter(Boolean).join(", ") : tekst(rij.display_name);
    if (!naam) continue;
    // dezelfde plaats niet twee keer (OSM geeft een stad vaak als punt én als gebied)
    if (uit.some((p) => p.naam === naam)) continue;
    uit.push({ naam: naam.slice(0, 120), lat, lon, plaats, land });
  }
  return uit.slice(0, AANTAL);
}

/** Zoekt een plaats overal ter wereld. Een storing of een te korte zoekterm geeft een lege lijst. */
export async function zoekPlekkenWereld(zoekterm: string): Promise<WereldPlek[]> {
  const q = zoekterm.trim().replace(/\s+/g, " ").slice(0, 120);
  if (q.length < 2) return [];
  const sleutel = q.toLowerCase();
  const bewaard = cache.get(sleutel);
  if (bewaard && bewaard.tot > Date.now()) return bewaard.plekken;

  const url = new URL(NOMINATIM_ZOEK);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", String(AANTAL + 2));
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("q", q);
  const osm = await import("@/lib/integrations/osm-plaatsen");
  const plekken = await osm.inDeRij("nominatim", osm.NOMINATIM_PAUZE_MS, async (): Promise<WereldPlek[] | null> => {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": osm.OSM_USER_AGENT, accept: "application/json", "accept-language": "nl,en" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        logger.warn("wereld-zoek: nominatim gaf geen bruikbaar antwoord", { status: res.status });
        return null;
      }
      return leesWereldPlekken((await res.json()) as unknown);
    } catch (err) {
      logger.warn("wereld-zoek: nominatim niet bereikbaar", { fout: (err as Error).message.slice(0, 120) });
      return null;
    }
  });
  if (plekken === null) return [];
  if (cache.size >= CACHE_MAX) {
    const eerste = cache.keys().next().value;
    if (eerste !== undefined) cache.delete(eerste);
  }
  cache.set(sleutel, { tot: Date.now() + CACHE_MS, plekken });
  return plekken;
}

const NOMINATIM_OMGEKEERD = "https://nominatim.openstreetmap.org/reverse";

export interface WereldPunt {
  /** ISO-landcode in hoofdletters */
  land: string;
  /** de postcode zoals OSM hem kent, of null (niet elk land of adres heeft er een) */
  postcode: string | null;
  plaats: string | null;
  /** "1000 Brussel" of alleen de plaats */
  naam: string;
}

/** Het antwoord van Nominatim /reverse (jsonv2) naar land, postcode en plaats; zonder land of in een land onder sancties null. */
export function leesWereldPunt(data: unknown): WereldPunt | null {
  const rij = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  const adres = rij?.address && typeof rij.address === "object" ? (rij.address as Record<string, unknown>) : null;
  if (!adres) return null;
  const land = tekst(adres.country_code)?.toUpperCase() ?? null;
  if (!land || !/^[A-Z]{2}$/.test(land) || isGesanctioneerdLand(land)) return null;
  let plaats: string | null = null;
  for (const k of ["city", "town", "village", "municipality", "hamlet", "suburb", "county"]) {
    plaats = tekst(adres[k]);
    if (plaats) break;
  }
  const postcode = tekst(adres.postcode)?.toUpperCase().slice(0, 12) ?? null;
  const naam = [postcode, plaats].filter(Boolean).join(" ") || tekst(adres.country) || land;
  return { land, postcode, plaats: plaats ? plaats.slice(0, 80) : null, naam: naam.slice(0, 120) };
}

/**
 * Welk land, welke postcode en welke plaats horen bij dit punt? Voor "Gebruik mijn huidige locatie" buiten Nederland
 * (7 dec 2026, eigenaar: "moet dus ook die locatie buiten Nederland weergeven"). Naar OpenStreetMap gaat het punt afgerond
 * op drie decimalen (ongeveer honderd meter), nooit het precieze punt en nooit wie het vraagt; het punt komt in geen log.
 * Alleen na een druk op de knop. Een storing geeft null.
 */
export async function plekBijPuntWereld(lat: number, lon: number): Promise<WereldPunt | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  const url = new URL(NOMINATIM_OMGEKEERD);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("zoom", "18");
  url.searchParams.set("lat", lat.toFixed(3));
  url.searchParams.set("lon", lon.toFixed(3));
  const osm = await import("@/lib/integrations/osm-plaatsen");
  return osm.inDeRij("nominatim", osm.NOMINATIM_PAUZE_MS, async (): Promise<WereldPunt | null> => {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": osm.OSM_USER_AGENT, accept: "application/json", "accept-language": "nl,en" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        logger.warn("wereld-zoek: nominatim (omgekeerd) gaf geen bruikbaar antwoord", { status: res.status });
        return null;
      }
      return leesWereldPunt((await res.json()) as unknown);
    } catch (err) {
      logger.warn("wereld-zoek: nominatim (omgekeerd) niet bereikbaar", { fout: (err as Error).message.slice(0, 120) });
      return null;
    }
  });
}
