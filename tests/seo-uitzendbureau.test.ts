import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CITIES, type City } from "@/lib/seo-cities";
import { gelijkenis, woorden } from "@/lib/seo-stad";
import { BESCHRIJVING_MAX, TITEL_MAX } from "@/lib/seo-tekst";
import {
  UITZEND_BRANCHES,
  brancheVanStad,
  uitzendBranchePagina,
  uitzendBrancheMetadata,
  uitzendPaden,
  uitzendStadMetadata,
  uitzendStadPagina,
  uitzendStadTekst,
} from "@/lib/seo-uitzendbureau";

// "Uitzendbureau <stad>" en "<branche> uitzendbureau" (28 dec 2026, lib/seo-uitzendbureau.ts). Search Console: 128
// zoekwoorden met "uitzend" rond plek 40 zonder eigen pagina. Bewaakt: geen botsende adressen, titels op Google-lengte,
// elke stadspagina echt anders (zelfde meting als tests/seo-stad-gelijkenis.test.ts), en het eerlijke antwoord dat
// ZekerFlex zelf geen uitzendbureau is.

const titelVan = (m: { title?: unknown }) => (m.title as { absolute: string }).absolute;

describe("uitzendbureau-pagina's", () => {
  it("de adressen botsen niet: geen branche heet als een stad, alles uniek", () => {
    const paden = uitzendPaden();
    expect(paden).toHaveLength(CITIES.length + UITZEND_BRANCHES.length);
    expect(new Set(paden).size).toBe(paden.length);
    for (const b of UITZEND_BRANCHES) expect(CITIES.some((c) => c.slug === b.slug), b.slug).toBe(false);
  });

  it("titels en beschrijvingen op Google-lengte en uniek; de stad staat in de titel", () => {
    const metas = [...CITIES.map(uitzendStadMetadata), ...UITZEND_BRANCHES.map(uitzendBrancheMetadata)];
    for (const m of metas) {
      expect(titelVan(m).length, titelVan(m)).toBeLessThanOrEqual(TITEL_MAX);
      expect(String(m.description).length, titelVan(m)).toBeLessThanOrEqual(BESCHRIJVING_MAX);
      expect(titelVan(m)).toMatch(/uitzendbureau/i);
    }
    const titels = metas.map(titelVan);
    expect(new Set(titels).size).toBe(titels.length);
    for (const c of CITIES) expect(titelVan(uitzendStadMetadata(c))).toContain(c.name);
    expect(titelVan(uitzendStadMetadata(CITIES.find((c) => c.slug === "tilburg")!))).toBe("Uitzendbureau in Tilburg? Zo vind je uitzendwerk | ZekerFlex");
  });

  it("de branches van een stad komen uit lib/seo-cities.ts", () => {
    const stad = (s: string) => CITIES.find((c) => c.slug === s)!;
    expect(brancheVanStad(stad("amsterdam")).map((s) => s.key)).toEqual(["horeca", "evenementen", "logistiek"]);
    expect(brancheVanStad(stad("zaanstad")).map((s) => s.key)).toEqual(["productie", "logistiek", "schoonmaak"]);
    for (const c of CITIES) expect(brancheVanStad(c).length, c.slug).toBeGreaterThan(0);
  });

  it("elk paar steden is onder de 40% gelijk, met genoeg tekst om te meten", () => {
    const teksten = CITIES.map((c: City) => [c.slug, uitzendStadTekst(uitzendStadPagina(c))] as const);
    let slechtst = { g: 0, paar: "" };
    for (let i = 0; i < teksten.length; i++) {
      for (let j = i + 1; j < teksten.length; j++) {
        const a = teksten[i]!;
        const b = teksten[j]!;
        const g = gelijkenis(a[1], b[1]);
        if (g > slechtst.g) slechtst = { g, paar: `${a[0]}/${b[0]}` };
      }
    }
    expect(slechtst.g, slechtst.paar).toBeLessThan(0.4);
    for (const [slug, t] of teksten) expect(woorden(t).length, slug).toBeGreaterThan(400);
  });

  it("zegt eerlijk dat ZekerFlex geen uitzendbureau is en belooft niets over snelheid", () => {
    for (const c of CITIES) {
      const p = uitzendStadPagina(c);
      expect(p.intro).toContain("aangesloten uitzendbureau");
      expect(p.faq[0]?.a).toContain("ZekerFlex is zelf geen uitzendbureau");
    }
    for (const b of UITZEND_BRANCHES) {
      expect(b.intro).toContain("ZekerFlex is zelf geen uitzendbureau");
      expect(uitzendBranchePagina(b).faq.some((f) => f.a.includes("ZekerFlex is zelf geen uitzendbureau"))).toBe(true);
    }
    for (const f of ["lib/seo-uitzendbureau.ts", "components/marketing/UitzendbureauLanding.tsx"]) {
      const s = readFileSync(path.join(process.cwd(), f), "utf8");
      expect(s, f).not.toMatch(/dezelfde dag|binnen uren|snel uitbetaald|word snel|gegarandeerd/i);
      // de platformkosten komen uit lib/pricing/tiers.ts (via FEE), nooit overgetypt
      expect(s, f).not.toMatch(/€\s?3,50/);
    }
  });

  it("staat in de sitemap en is te vinden vanaf de werkerspagina's en de uitleg voor uitzendkrachten", () => {
    expect(readFileSync(path.join(process.cwd(), "app/sitemap.ts"), "utf8")).toContain("...uitzendPaden().map(");
    expect(readFileSync(path.join(process.cwd(), "lib/seo-stad-pagina.ts"), "utf8")).toContain("href: `/uitzendbureau/${c.slug}`");
    expect(readFileSync(path.join(process.cwd(), "app/(marketing)/starten-als-uitzendkracht/page.tsx"), "utf8")).toContain("uitzendPad(c.slug)");
  });
});
