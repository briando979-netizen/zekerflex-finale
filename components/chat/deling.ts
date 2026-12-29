// Delen vanuit een andere app naar de chat, zoals bij WhatsApp (29 dec 2026). De service worker (public/sw.js) zet wat er
// gedeeld werd in de browsercache "zf-delen"; de chat (InboxPage, ?delen=1) leest het hier en laat de gebruiker een gesprek
// kiezen. Niets gaat naar de server voordat er een gesprek gekozen is. Een deling van meer dan een uur oud telt niet meer.

export const DELEN_CACHE = "zf-delen";
const MAX_OUD_MS = 60 * 60_000;

export interface Deling {
  tekst: string;
  bestanden: File[];
}

export async function leesDeling(nu: number = Date.now()): Promise<Deling | null> {
  if (typeof caches === "undefined") return null;
  try {
    const cache = await caches.open(DELEN_CACHE);
    const meta = await cache.match("/__delen/meta");
    if (!meta) return null;
    const m = (await meta.json()) as { tekst?: unknown; bestanden?: unknown; op?: unknown };
    if (typeof m.op !== "number" || nu - m.op > MAX_OUD_MS) {
      await wisDeling();
      return null;
    }
    const bestanden: File[] = [];
    const lijst = (Array.isArray(m.bestanden) ? m.bestanden : []) as { pad?: unknown; naam?: unknown; type?: unknown }[];
    for (const b of lijst) {
      if (typeof b.pad !== "string" || !b.pad.startsWith("/__delen/")) continue;
      const r = await cache.match(b.pad);
      if (!r) continue;
      const naam = typeof b.naam === "string" && b.naam ? b.naam : "bestand";
      bestanden.push(new File([await r.blob()], naam, { type: typeof b.type === "string" ? b.type : "" }));
    }
    const tekst = typeof m.tekst === "string" ? m.tekst.slice(0, 4000) : "";
    return tekst || bestanden.length ? { tekst, bestanden } : null;
  } catch {
    return null;
  }
}

export async function wisDeling(): Promise<void> {
  try {
    if (typeof caches !== "undefined") await caches.delete(DELEN_CACHE);
  } catch {
    /* niets te wissen */
  }
}
