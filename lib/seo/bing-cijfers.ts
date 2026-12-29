import { SITE } from "@/lib/seo";
import { bingWebmasterKey } from "@/lib/seo/bing-webmaster";
import { leesCache, schrijfCache, ZOEK_CACHE_MS } from "@/lib/seo/zoek-cache";
import type { BronUitslag } from "@/lib/seo/search-console";
import {
  bepaalBereik, dagVoor, kort, perDag, telOp, totaalVan, voegSamen,
  type Bereik, type DagCijfer, type DatumRij, type Periode, type Totaal, type Vergelijking,
} from "@/lib/seo/zoekrapport";

// De cijfers van Bing voor Beheer → Zoekprestaties (29 dec 2026): GetRankAndTrafficStats (per dag), GetQueryStats en
// GetPageStats (per week; bij pagina's staat het adres in het veld Query). De sleutel staat in de querystring, dus een
// adres of foutobject van fetch wordt nooit gelogd of getoond.

const BASE = "https://ssl.bing.com/webmaster/api.svc/json";
/** Bing bewaart ongeveer een half jaar. */
const BEWAART_DAGEN = 185;

export interface BingRapport {
  bereik: Bereik;
  totaal: Totaal;
  vorigTotaal: Totaal;
  dagen: DagCijfer[];
  /** de periode van de twee lijsten: die komen per week en lopen achter op de dagcijfers */
  lijstBereik: Bereik;
  zoektermen: Vergelijking[];
  paginas: Vergelijking[];
  opgehaaldOp: string;
}

/** "/Date(1316156400000-0700)/" → de kalenderdag in de zone die Bing meestuurt. Null = onleesbaar. */
export function bingDatum(v: unknown): string | null {
  const m = /\/Date\((-?\d+)([+-]\d{4})?\)\//.exec(typeof v === "string" ? v : "");
  if (!m) return null;
  const zone = m[2] ?? "+0000";
  const minuten = (zone.startsWith("-") ? -1 : 1) * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(3, 5)));
  const d = new Date(Number(m[1]) + minuten * 60_000);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

/** Soepel lezen. `vast` = de sleutel als de regels er zelf geen hebben (de dagcijfers). */
export function bingRijen(d: unknown, vast?: "datum"): DatumRij[] {
  if (!Array.isArray(d)) return [];
  const getal = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const uit: DatumRij[] = [];
  for (const r of d) {
    const o = r && typeof r === "object" ? (r as Record<string, unknown>) : null;
    const datum = bingDatum(o?.Date);
    if (!o || !datum) continue;
    const sleutel = vast ? datum : typeof o.Query === "string" ? o.Query : "";
    if (!sleutel) continue;
    const plek = getal(o.AvgImpressionPosition);
    uit.push({ datum, sleutel, weergaven: getal(o.Impressions), kliks: getal(o.Clicks), plek: plek > 0 ? plek : null });
  }
  return uit;
}

async function haal(fn: string, key: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/${fn}?apikey=${encodeURIComponent(key)}&siteUrl=${encodeURIComponent(`${SITE.url}/`)}`, { signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new Error("Bing is nu niet bereikbaar.");
  }
  const j = (await res.json().catch(() => null)) as { d?: unknown; ErrorCode?: unknown } | null;
  if (!res.ok || !j || j.ErrorCode !== undefined) {
    throw new Error(`Bing weigerde de aanvraag (code ${res.status}). Controleer de Bing-sleutel en of deze site in Bing Webmaster Tools staat.`);
  }
  return j.d;
}

/** Null zonder melding = geen Bing-sleutel. Gooit nooit. */
export async function bingRapport(dagen: Periode, now = new Date()): Promise<BronUitslag<BingRapport>> {
  const key = await bingWebmasterKey().catch(() => null);
  if (!key) return { rapport: null, melding: null };
  const bewaard = await leesCache<BingRapport>("bing", dagen, SITE.url);
  if (bewaard && now.getTime() - bewaard.at < ZOEK_CACHE_MS) return { rapport: bewaard.data, melding: null };
  try {
    const [verkeer, termen, paginas] = await Promise.all([haal("GetRankAndTrafficStats", key), haal("GetQueryStats", key), haal("GetPageStats", key)]);
    const perDatum = bingRijen(verkeer, "datum");
    const eind = perDatum.map((r) => r.datum).sort().at(-1) ?? dagVoor(now, 1);
    const bereik = bepaalBereik(dagen, eind, BEWAART_DAGEN);
    const termRijen = bingRijen(termen);
    const paginaRijen = bingRijen(paginas);
    // weekcijfers lopen achter op de dagcijfers: de lijsten krijgen een eigen einddatum
    const lijstEind = [...termRijen, ...paginaRijen].map((r) => r.datum).sort().at(-1) ?? eind;
    const lijstBereik = bepaalBereik(dagen, lijstEind, BEWAART_DAGEN);
    const lijst = (rijen: DatumRij[]) =>
      kort(voegSamen(telOp(rijen, lijstBereik.start, lijstBereik.eind), lijstBereik.vergelijkbaar ? telOp(rijen, lijstBereik.vorigeStart, lijstBereik.vorigeEind) : []));
    const rapport: BingRapport = {
      bereik,
      totaal: totaalVan(telOp(perDatum, bereik.start, bereik.eind)),
      vorigTotaal: totaalVan(telOp(perDatum, bereik.vorigeStart, bereik.vorigeEind)),
      dagen: perDag(telOp(perDatum, bereik.start, bereik.eind), bereik.start, bereik.eind),
      lijstBereik,
      zoektermen: lijst(termRijen),
      paginas: lijst(paginaRijen),
      opgehaaldOp: now.toISOString(),
    };
    await schrijfCache("bing", dagen, { data: rapport, van: SITE.url, at: now.getTime() });
    return { rapport, melding: null };
  } catch (err) {
    return { rapport: bewaard?.data ?? null, melding: err instanceof Error ? err.message : "Het ophalen bij Bing is mislukt." };
  }
}
