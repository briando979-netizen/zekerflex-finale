import { prisma } from "@/lib/prisma";
import { safe } from "@/lib/admin/period";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { sourceOf } from "@/lib/analytics/live";
import { herkomstSite, leesMeta, teltMee } from "@/lib/analytics/weergaven-kern";
import { eigenAccountIds } from "@/lib/analytics/weergaven";
import { amsterdamToUtc } from "@/lib/time/amsterdam";
import { bepaalBereik, dagVoor, zoekBezoeken, type Bereik, type EigenCijfers, type Periode, type ZoekBezoek } from "@/lib/seo/zoekrapport";

// Onze eigen meting van zoekbezoek (29 dec 2026), uit AnalyticsEvent. Wat meetelt en welke herkomst wat is, komt uit
// dezelfde functies als Verkeer en Weergaven & kliks (teltMee, herkomstSite, sourceOf).

const MAX_RIJEN = 150_000;
const EIGEN_SITES = new Set(["zekerflex.com", "zekerflex.nl"]);
/** Van Google en Yahoo, maar geen zoekmachine: mail, documenten en de AI-assistent. */
const GEEN_ZOEKMACHINE = /^(com\.google\.android\.gm|accounts\.google\.|mail\.|docs\.google\.|drive\.google\.|calendar\.google\.|meet\.google\.|gemini\.google\.)/;

/** "Google" of de naam van de andere zoekmachine; null = geen zoekmachine. */
export function zoekmachineVan(referrerHost: string | null): string | null {
  const ruw = (referrerHost ?? "").toLowerCase();
  if (!ruw || GEEN_ZOEKMACHINE.test(ruw.replace(/^www\./, ""))) return null;
  const site = herkomstSite(ruw, EIGEN_SITES);
  if (!site) return null;
  const soort = sourceOf(`https://${site}`, "zekerflex.com");
  if (soort === "google") return "Google";
  if (soort !== "zoekmachine") return null;
  if (site.includes("bing.")) return "Bing";
  if (site.includes("duckduckgo")) return "DuckDuckGo";
  return site.includes("ecosia") ? "Ecosia" : "Yahoo";
}

const startVan = (dag: string): Date => {
  const [y, m, d] = dag.split("-").map(Number) as [number, number, number];
  return amsterdamToUtc(y, m, d);
};

export interface EigenRapport extends EigenCijfers {
  bereik: Bereik;
  afgekapt: boolean;
}

/** Tot en met gisteren. Null = de cijfers konden niet gelezen worden. */
export async function eigenZoekRapport(dagen: Periode, now = new Date()): Promise<EigenRapport | null> {
  // bezoekstatistiek wordt 13 maanden (395 dagen) bewaard (lib/privacy/retention.ts): 12 maanden is niet te vergelijken
  const bereik = bepaalBereik(dagen, dagVoor(now, 1), 395);
  try {
    const [ruw, users, eigenTest] = await Promise.all([
      prisma.analyticsEvent.findMany({
        where: { type: "PAGEVIEW", referrerHost: { not: null }, createdAt: { gte: startVan(bereik.vorigeStart), lt: startVan(dagVoor(now, 0)) } },
        select: { path: true, sessionId: true, userId: true, meta: true, referrerHost: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: MAX_RIJEN,
      }),
      safe(() => prisma.user.findMany({ select: { id: true, email: true, memberships: { select: { role: true, tenantId: true } } }, take: 20_000 }), []),
      leesEigenTest(),
    ]);
    const eigen = eigenAccountIds(users, eigenTest);
    const rijen: ZoekBezoek[] = [];
    for (const r of ruw) {
      const regel = { type: "PAGEVIEW", path: r.path, sessionId: r.sessionId, userId: r.userId, label: null, referrerHost: r.referrerHost, at: r.createdAt, ...leesMeta(r.meta) };
      if (teltMee(regel, eigen)) rijen.push({ sessie: r.sessionId, machine: zoekmachineVan(r.referrerHost), path: r.path, at: r.createdAt });
    }
    return { bereik, afgekapt: ruw.length >= MAX_RIJEN, ...zoekBezoeken(rijen, bereik) };
  } catch {
    return null;
  }
}
