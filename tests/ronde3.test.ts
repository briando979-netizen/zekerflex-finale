import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BASIS_LOCALES } from "@/lib/i18n/config";
import { RONDE2_TEKSTEN } from "@/lib/i18n/ronde2";
import { RONDE3_TEKSTEN } from "@/lib/i18n/ronde3";
import { RONDE4_TEKSTEN } from "@/lib/i18n/ronde4";
import { RONDE5_TEKSTEN } from "@/lib/i18n/ronde5";
import { FREELANCER_DICTS } from "@/lib/i18n/freelancer";
import { maandRaster, maandenTussen, schuifMaand, tariefSchuifMax } from "@/lib/shifts/ontdekken-kern";
import { ROUTE_KNOPPEN, heeftRoutePlek, routeLink } from "@/lib/geo/route-link";
import { AFZEG_SEINTJE_VOOR_MS, afzegSeintjeAanDeBeurt, afzegSeintjeVenster, afzegSeintjeZichtbaar } from "@/lib/shifts/afzeg-seintje";
import { AUTO_THEMA_SCRIPT, isTheme, isThemaKeuze } from "@/lib/theme/config";

// Ronde 2 en 3 (9 dec 2026): de teksten in vijf talen en de pure kernen van de kalender, de tariefschuif, de routeknoppen,
// het seintje "kosteloos afzeggen kan bijna niet meer" en de weergave "automatisch".

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

/** Alle tekstbladeren met hun pad. */
function bladeren(v: unknown, pad = ""): [string, string][] {
  if (typeof v === "string") return [[pad, v]];
  if (v && typeof v === "object") return Object.entries(v).flatMap(([k, w]) => bladeren(w, pad ? `${pad}.${k}` : k));
  return [];
}
const plaatshouders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("de teksten van ronde 2 en 3 in vijf talen", () => {
  for (const [naam, tabel] of [
    ["ronde2", RONDE2_TEKSTEN],
    ["ronde3", RONDE3_TEKSTEN],
    ["ronde4", RONDE4_TEKSTEN],
    ["ronde5", RONDE5_TEKSTEN],
  ] as const) {
    it(`${naam}: dezelfde sleutels en plaatshouders, niets leeg, echt vertaald`, () => {
      const nl = new Map(bladeren(tabel.nl));
      for (const taal of BASIS_LOCALES) {
        const t = new Map(bladeren(tabel[taal]));
        expect([...t.keys()].sort(), taal).toEqual([...nl.keys()].sort());
        for (const [k, v] of t) {
          expect(v.trim().length, `${taal} ${k}`).toBeGreaterThan(0);
          expect(plaatshouders(v), `${taal} ${k}`).toBe(plaatshouders(nl.get(k) ?? ""));
        }
      }
      // een langere zin staat in een andere taal niet gewoon in het Nederlands
      for (const taal of BASIS_LOCALES.filter((l) => l !== "nl")) {
        const t = new Map(bladeren(tabel[taal]));
        for (const [k, v] of nl) if (v.length > 16) expect(t.get(k), `${taal} ${k}`).not.toBe(v);
      }
    });
  }

  it("geen merknaam van een concurrent in de nieuwe teksten", () => {
    const alles = JSON.stringify([RONDE2_TEKSTEN, RONDE3_TEKSTEN, RONDE4_TEKSTEN, RONDE5_TEKSTEN]);
    expect(alles).not.toMatch(/YoungOnes|Temper|YoungCapital/i);
  });

  it("de werkervaring: opdrachtgevers zien hem wél als de schakelaar aan staat (geen '(nog) niet' meer)", () => {
    for (const taal of BASIS_LOCALES) {
      const tekst = FREELANCER_DICTS[taal].los.ervaring.privacy;
      expect(tekst, taal).not.toMatch(/\(nog\)|\(yet\)|\(jeszcze\)|\(încă\)|\(поки що\)/);
    }
  });
});

describe("de maandkalender op Ontdekken", () => {
  it("december 2026 begint op dinsdag en heeft vijf weken", () => {
    const weken = maandRaster(2026, 12);
    expect(weken).toHaveLength(5);
    expect(weken[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weken[4]).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null, null, null]);
  });

  it("februari 2027 begint op maandag: precies vier weken; een schrikkeljaar heeft 29 februari", () => {
    expect(maandRaster(2027, 2)).toHaveLength(4);
    expect(maandRaster(2027, 2)[0]![0]).toBe("2027-02-01");
    expect(maandRaster(2028, 2).flat()).toContain("2028-02-29");
  });

  it("vorige en volgende maand over de jaargrens", () => {
    expect(schuifMaand(2026, 12, 1)).toEqual({ jaar: 2027, maand: 1 });
    expect(schuifMaand(2027, 1, -1)).toEqual({ jaar: 2026, maand: 12 });
    expect(maandenTussen({ jaar: 2026, maand: 12 }, { jaar: 2027, maand: 2 })).toBe(2);
  });

  it("de tariefschuif loopt tot het hoogste tarief, minstens 40 euro, en nooit onder de huidige keuze", () => {
    expect(tariefSchuifMax([1500, 2250])).toBe(40);
    expect(tariefSchuifMax([1500, 5401])).toBe(55);
    expect(tariefSchuifMax([], 70)).toBe(70);
  });
});

describe("routeknoppen op de klus-pagina", () => {
  it("auto, OV, fiets en lopen, als gewone kaartlink zonder sleutel", () => {
    expect([...ROUTE_KNOPPEN]).toEqual(["driving", "transit", "bicycling", "walking"]);
    const url = new URL(routeLink(53.1424, 7.0353, "bicycling"));
    expect(url.origin).toBe("https://www.google.com");
    expect(url.searchParams.get("destination")).toBe("53.142400,7.035300");
    expect(url.searchParams.get("travelmode")).toBe("bicycling");
    expect(url.searchParams.has("key")).toBe(false);
  });

  it("alleen met een echte plek", () => {
    expect(heeftRoutePlek(53.14, 7.03)).toBe(true);
    expect(heeftRoutePlek(0, 0)).toBe(false);
    expect(heeftRoutePlek(Number.NaN, 7)).toBe(false);
    expect(heeftRoutePlek(120, 7)).toBe(false);
    expect(heeftRoutePlek(undefined, 7)).toBe(false);
  });

  it("de klus-pagina gebruikt ze", () => {
    const pagina = lees("app/dashboard/klussen/[shiftId]/page.tsx");
    expect(pagina).toContain("heeftRoutePlek(s.branchLat, s.branchLng) && (");
    expect(pagina).toContain("href={routeLink(s.branchLat, s.branchLng, m)}");
  });
});

describe("seintje: kosteloos afzeggen kan bijna niet meer", () => {
  const H = 3_600_000;
  const start = new Date("2026-12-12T08:00:00Z");
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-11T03:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("het venster: vanaf 6 uur vóór het einde tot een kwartier ervoor", () => {
    const v = afzegSeintjeVenster({ startsAt: start, annuleerUren: 24 });
    expect(v.deadline.toISOString()).toBe("2026-12-11T08:00:00.000Z");
    expect(v.van.toISOString()).toBe("2026-12-11T02:00:00.000Z");
    expect(v.tot.toISOString()).toBe("2026-12-11T07:45:00.000Z");
    expect(AFZEG_SEINTJE_VOOR_MS).toBe(6 * H);
    expect(afzegSeintjeZichtbaar({ startsAt: start, annuleerUren: 24 }, new Date("2026-12-11T01:59:00Z"))).toBe(false);
    expect(afzegSeintjeZichtbaar({ startsAt: start, annuleerUren: 24 }, new Date("2026-12-11T03:00:00Z"))).toBe(true);
    expect(afzegSeintjeZichtbaar({ startsAt: start, annuleerUren: 24 }, new Date("2026-12-11T07:45:00Z"))).toBe(false);
  });

  it("de termijn van het bedrijf telt; onbekend = 24 uur", () => {
    expect(afzegSeintjeVenster({ startsAt: start, annuleerUren: 168 }).deadline.toISOString()).toBe("2026-12-05T08:00:00.000Z");
    expect(afzegSeintjeVenster({ startsAt: start, annuleerUren: null }).deadline.toISOString()).toBe("2026-12-11T08:00:00.000Z");
    expect(afzegSeintjeVenster({ startsAt: start, annuleerUren: 36 }).deadline.toISOString()).toBe("2026-12-11T08:00:00.000Z");
  });

  it("de push niet vlak na 'je bent uitgekozen'", () => {
    const nu = new Date("2026-12-11T03:00:00Z");
    expect(afzegSeintjeAanDeBeurt({ startsAt: start, annuleerUren: 24, acceptedAt: new Date("2026-12-09T10:00:00Z") }, nu)).toBe(true);
    expect(afzegSeintjeAanDeBeurt({ startsAt: start, annuleerUren: 24, acceptedAt: new Date("2026-12-11T02:30:00Z") }, nu)).toBe(false);
  });

  it("de pushronde en de bel gebruiken het, met de tag van de soort herinneringen", () => {
    const push = lees("lib/notifications/worker-push.ts");
    expect(push).toContain("afzegSeintjeAanDeBeurt(invoer, now)");
    expect(push).toContain("`afzeg-bijna-${r.id}`");
    expect(lees("lib/notifications/feed.ts")).toContain("afzegSeintjeZichtbaar(afzeg, now)");
  });
});

describe("weergave: automatisch", () => {
  it("drie keuzes; een bestaande keuze licht/donker blijft geldig", () => {
    expect(isThemaKeuze("auto")).toBe(true);
    expect(isThemaKeuze("light")).toBe(true);
    expect(isThemaKeuze("dark")).toBe(true);
    expect(isThemaKeuze("roze")).toBe(false);
    // het thema op het scherm blijft licht of donker: "auto" is geen thema
    expect(isTheme("auto")).toBe(false);
  });

  it("het scriptje leest het systeem en faalt stil", () => {
    expect(AUTO_THEMA_SCRIPT).toContain("prefers-color-scheme: dark");
    expect(AUTO_THEMA_SCRIPT.startsWith("try{")).toBe(true);
    const layout = lees("app/dashboard/layout.tsx");
    expect(layout).toContain("dangerouslySetInnerHTML={{ __html: AUTO_THEMA_SCRIPT }}");
    expect(layout).toContain("nonce={nonce}");
    expect(lees("components/app/FreelancerShell.tsx")).toContain("suppressHydrationWarning>");
  });
});
