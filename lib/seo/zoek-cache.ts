import { kvDelete, kvGet, kvSet } from "@/lib/storage/kv";
import { PERIODEN, type Periode } from "@/lib/seo/zoekrapport";

// Cache van de zoekrapportage (29 dec 2026): 6 uur per bron en periode, in KV en in het geheugen (globalThis, want Next
// bundelt routes apart). Eén sleutel per periode, nooit per gebruiker. Een storing in de opslag houdt niets tegen.

export const ZOEK_CACHE_MS = 6 * 3_600_000;

export interface Bewaard<T> {
  data: T;
  /** waar de cijfers van zijn (eigendom en account): wisselt dat, dan telt de cache niet */
  van: string;
  at: number;
}

type Bron = "gsc" | "bing";
const g = globalThis as unknown as { zfZoekCache?: Map<string, Bewaard<unknown>> };
const geheugen = (): Map<string, Bewaard<unknown>> => (g.zfZoekCache ??= new Map());
const sleutel = (bron: Bron, dagen: Periode) => `${bron}:rapport:${dagen}`;

export async function leesCache<T>(bron: Bron, dagen: Periode, van: string): Promise<Bewaard<T> | null> {
  const k = sleutel(bron, dagen);
  let e = geheugen().get(k);
  if (!e) e = (await kvGet<Bewaard<unknown>>(k).catch(() => null)) ?? undefined;
  if (!e || e.van !== van || !e.data) return null;
  geheugen().set(k, e);
  return e as Bewaard<T>;
}

export async function schrijfCache<T>(bron: Bron, dagen: Periode, waarde: Bewaard<T>): Promise<void> {
  const k = sleutel(bron, dagen);
  geheugen().set(k, waarde);
  await kvSet(k, waarde).catch(() => undefined);
}

/** "Ververs nu": alles als oud merken. De oude cijfers blijven als vangnet staan. */
export async function verouderCache(): Promise<void> {
  for (const bron of ["gsc", "bing"] as const) {
    for (const dagen of PERIODEN) {
      const k = sleutel(bron, dagen);
      const e = geheugen().get(k) ?? (await kvGet<Bewaard<unknown>>(k).catch(() => null));
      if (!e) continue;
      const oud = { ...e, at: 0 };
      geheugen().set(k, oud);
      await kvSet(k, oud).catch(() => undefined);
    }
  }
}

/** Helemaal weg (bij het weghalen van een koppeling). */
export async function wisCache(bron: Bron): Promise<void> {
  for (const dagen of PERIODEN) {
    const k = sleutel(bron, dagen);
    geheugen().delete(k);
    await kvDelete(k).catch(() => undefined);
  }
}
