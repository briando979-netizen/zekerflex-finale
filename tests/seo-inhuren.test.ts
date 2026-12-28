import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FUNCTIES } from "@/lib/seo-functies";
import { gelijkenis, woorden } from "@/lib/seo-stad";
import { BESCHRIJVING_MAX, TITEL_MAX } from "@/lib/seo-tekst";
import { INHUUR_FUNCTIES, inhuurGroepen, inhuurHubMetadata, inhuurMetadata, inhuurPaden, inhuurPagina, inhuurTekst, klusVoor } from "@/lib/seo-inhuren";
import { SHIFT_TEMPLATES } from "@/lib/shifts/catalogus";

// "<functie> inhuren" (28 dec 2026, lib/seo-inhuren.ts): de bedrijvenkant van /werken-als/<functie>. Bewaakt: elke functie
// heeft een pagina, titels op Google-lengte, elk paar pagina's onder de 40% gelijk, geen richttarief of overgetypt bedrag,
// en de knop opent het klusformulier met de functie al gekozen.

const titelVan = (m: { title?: unknown }) => (m.title as { absolute: string }).absolute;

describe("/inhuren/<functie>", () => {
  it("elke functie van /werken-als heeft een inhuurpagina, en andersom", () => {
    expect(INHUUR_FUNCTIES.map((i) => i.functie).sort()).toEqual(FUNCTIES.map((f) => f.slug).sort());
    const paden = inhuurPaden();
    expect(new Set(paden).size).toBe(paden.length);
    expect(paden[0]).toBe("/inhuren");
  });

  it("titels en beschrijvingen op Google-lengte en uniek; 'inhuren' staat in de titel", () => {
    const metas = [inhuurHubMetadata(), ...INHUUR_FUNCTIES.map(inhuurMetadata)];
    for (const m of metas) {
      expect(titelVan(m).length, titelVan(m)).toBeLessThanOrEqual(TITEL_MAX);
      expect(String(m.description).length, titelVan(m)).toBeLessThanOrEqual(BESCHRIJVING_MAX);
      expect(titelVan(m)).toMatch(/inhuren/i);
    }
    const titels = metas.map(titelVan);
    expect(new Set(titels).size).toBe(titels.length);
    expect(titelVan(inhuurMetadata(INHUUR_FUNCTIES.find((i) => i.functie === "orderpicker")!))).toBe("Orderpicker inhuren | ZekerFlex");
    // de prijs blijft in de beschrijving staan na het inkorten
    for (const i of INHUUR_FUNCTIES) expect(String(inhuurMetadata(i).description), i.functie).toContain("per gewerkt uur");
  });

  it("elk paar pagina's is onder de 40% gelijk, met genoeg tekst", () => {
    const teksten = INHUUR_FUNCTIES.map((i) => [i.functie, inhuurTekst(inhuurPagina(i))] as const);
    let slechtst = { g: 0, paar: "" };
    for (let a = 0; a < teksten.length; a++) {
      for (let b = a + 1; b < teksten.length; b++) {
        const g = gelijkenis(teksten[a]![1], teksten[b]![1]);
        if (g > slechtst.g) slechtst = { g, paar: `${teksten[a]![0]}/${teksten[b]![0]}` };
      }
    }
    expect(slechtst.g, slechtst.paar).toBeLessThan(0.4);
    for (const [slug, t] of teksten) expect(woorden(t).length, slug).toBeGreaterThan(350);
  });

  it("de knop opent het klusformulier met een bestaande functie", () => {
    for (const i of INHUUR_FUNCTIES) {
      const href = klusVoor(inhuurPagina(i).f);
      const key = new URL(href, "https://x.test").searchParams.get("functie");
      expect(key, i.functie).not.toBeNull();
      expect(SHIFT_TEMPLATES.some((t) => t.key === key), `${i.functie}: ${key}`).toBe(true);
    }
  });

  it("geen richttarief, geen overgetypt bedrag, geen belofte over snelheid; ZekerFlex is geen uitzendbureau", () => {
    for (const f of ["lib/seo-inhuren.ts", "components/marketing/InhurenLanding.tsx"]) {
      const s = readFileSync(path.join(process.cwd(), f), "utf8");
      expect(s, f).not.toMatch(/€\s?\d/);
      expect(s, f).not.toMatch(/richttarief|tariefVan|dezelfde dag|binnen uren|gegarandeerd/i);
    }
    for (const i of INHUUR_FUNCTIES) {
      expect(inhuurPagina(i).faq.some((v) => v.a.includes("ZekerFlex is zelf geen uitzendbureau")), i.functie).toBe(true);
    }
  });

  it("is te vinden: sitemap, rondgang, /bedrijven en de werkerspagina van dezelfde functie", () => {
    const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8");
    expect(lees("app/sitemap.ts")).toContain("...inhuurPaden().map(");
    expect(lees("lib/ops/rondgang.ts")).toContain("INHUUR_FUNCTIES.map((i) => inhuurPad(i.functie))");
    expect(lees("components/marketing/PerBrancheEnStad.tsx")).toContain('kop="Personeel per functie"');
    expect(lees("lib/seo-functies.ts")).toContain("href: `/inhuren/${f.slug}`");
    expect(inhuurGroepen().flatMap((g) => g.links)).toHaveLength(INHUUR_FUNCTIES.length);
  });
});
