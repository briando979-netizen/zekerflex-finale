import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gelijkenis, woorden } from "@/lib/seo-stad";
import { BESCHRIJVING_MAX, TITEL_MAX } from "@/lib/seo-tekst";
import { FEE } from "@/lib/seo-sector-hub";
import { LATERE_CONTRACTEN } from "@/lib/belgie/klus-kern";
import {
  BELGIE_HUB,
  BELGIE_ONDERWERPEN,
  BELGISCHE_STEDEN,
  belgieHubMetadata,
  belgieOnderwerpMetadata,
  belgiePaden,
  belgieStadMetadata,
  belgieStadPagina,
  belgieStadTekst,
  belgischeStad,
} from "@/lib/seo-belgie";
import {
  BUITENLAND_STEDEN,
  buitenlandMetadata,
  buitenlandPaden,
  buitenlandPagina,
  buitenlandTaalVanPad,
  buitenlandTekst,
} from "@/lib/seo-buitenland-stad";
import { buitenlandRondgangPaden } from "@/lib/ops/rondgang";

// Vindbaar in België, Duitsland en voor internationals (29 dec 2026, eigenaar: "ik wil ook in België en Duitsland gevonden
// worden"). Bewaakt: unieke adressen die niet botsen met /belgie/voorwaarden, titels op Google-lengte, elke stadspagina
// echt anders (zelfde meting als tests/seo-stad-gelijkenis.test.ts), en alleen beloftes die de app waarmaakt.

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").split("\r\n").join("\n");
const titelVan = (m: { title?: unknown }) => (m.title as { absolute: string }).absolute;

function slechtstePaar(teksten: (readonly [string, string])[]) {
  let slechtst = { g: 0, paar: "" };
  for (let i = 0; i < teksten.length; i++) {
    for (let j = i + 1; j < teksten.length; j++) {
      const a = teksten[i]!;
      const b = teksten[j]!;
      const g = gelijkenis(a[1], b[1]);
      if (g > slechtst.g) slechtst = { g, paar: `${a[0]}/${b[0]}` };
    }
  }
  return slechtst;
}

describe("België: /belgie, /belgie/<stad> en twee pagina's voor bedrijven", () => {
  it("de adressen zijn uniek en botsen niet met de vaste pagina /belgie/voorwaarden", () => {
    const paden = belgiePaden();
    expect(paden).toHaveLength(1 + BELGIE_ONDERWERPEN.length + BELGISCHE_STEDEN.length);
    expect(new Set(paden).size).toBe(paden.length);
    expect(paden).not.toContain("/belgie/voorwaarden");
    for (const s of BELGISCHE_STEDEN) for (const b of s.buren) expect(belgischeStad(b), `${s.slug} → ${b}`).toBeDefined();
  });

  it("titels en beschrijvingen op Google-lengte en uniek; de stad staat in de titel", () => {
    const metas = [belgieHubMetadata(), ...BELGIE_ONDERWERPEN.map(belgieOnderwerpMetadata), ...BELGISCHE_STEDEN.map(belgieStadMetadata)];
    for (const m of metas) {
      expect(titelVan(m).length, titelVan(m)).toBeLessThanOrEqual(TITEL_MAX);
      expect(String(m.description).length, titelVan(m)).toBeLessThanOrEqual(BESCHRIJVING_MAX);
    }
    expect(new Set(metas.map(titelVan)).size).toBe(metas.length);
    for (const s of BELGISCHE_STEDEN) expect(titelVan(belgieStadMetadata(s))).toContain(s.naam);
    expect(titelVan(belgieStadMetadata(belgischeStad("gent")!))).toBe("Studentenjob of flexi-job in Gent | ZekerFlex");
  });

  it("elk paar steden is onder de 40% gelijk, met genoeg tekst om te meten", () => {
    const teksten = BELGISCHE_STEDEN.map((s) => [s.slug, belgieStadTekst(s)] as const);
    for (const [slug, t] of teksten) expect(woorden(t).length, slug).toBeGreaterThan(400);
    const s = slechtstePaar(teksten);
    expect(s.g, s.paar).toBeLessThan(0.4);
  });

  it("eerlijk: het bedrijf is de werkgever, geen uitzendkantoor, vanaf 18, alleen Vlaanderen; uitzend en zelfstandige volgen later", () => {
    expect(LATERE_CONTRACTEN).toEqual(["uitzend", "zelfstandige"]);
    const alles = [
      JSON.stringify(BELGIE_HUB),
      JSON.stringify(BELGIE_ONDERWERPEN),
      ...BELGISCHE_STEDEN.map((s) => JSON.stringify(belgieStadPagina(s))),
    ].join(" ");
    expect(alles).toContain("is het bedrijf de werkgever");
    expect(alles).toContain("Vanaf 18 jaar");
    expect(alles).toContain("Brussel en Wallonië nog niet");
    expect(alles).toContain("volgen later");
    expect(alles).not.toMatch(/ZekerFlex is (een|jouw) uitzend/i);
    expect(alles).not.toMatch(/binnen \d+ (werk)?dagen betaald|direct uitbetaald|gegarandeerd/i);
    // geen loonbedragen (veranderen per index); de platformkosten alleen uit lib/pricing/tiers.ts
    expect(alles.replaceAll(FEE, "")).not.toMatch(/€\s?\d/);
    expect(alles).toContain(FEE);
    // geen rijksregisternummer vragen of bewaren
    expect(alles).toMatch(/nooit (een|je) rijksregisternummer/);
  });
});

describe("Duits en Engels: /de/arbeiten-in/<stad> en /en/jobs-in/<stad>", () => {
  it("twaalf steden per taal, unieke adressen, en de taal van het adres voor <html lang>", () => {
    expect(BUITENLAND_STEDEN.de).toHaveLength(12);
    expect(BUITENLAND_STEDEN.en).toHaveLength(12);
    const paden = buitenlandPaden();
    expect(new Set(paden).size).toBe(paden.length);
    expect(buitenlandTaalVanPad("/de/arbeiten-in/venlo")).toBe("de");
    expect(buitenlandTaalVanPad("/en/jobs-in/amsterdam")).toBe("en");
    expect(buitenlandTaalVanPad("/de/arbeiten-in-den-niederlanden")).toBeNull();
    expect(buitenlandTaalVanPad("/belgie/gent")).toBeNull();
    expect(lees("app/layout.tsx")).toContain('buitenlandTaalVanPad(kop.get("x-pathname"))');
  });

  it("titels op Google-lengte en uniek; dezelfde stad in de andere taal krijgt hreflang", () => {
    for (const taal of ["de", "en"] as const) {
      const metas = BUITENLAND_STEDEN[taal].map((s) => buitenlandMetadata(taal, s));
      for (const m of metas) {
        expect(titelVan(m).length, titelVan(m)).toBeLessThanOrEqual(TITEL_MAX);
        expect(String(m.description).length, titelVan(m)).toBeLessThanOrEqual(BESCHRIJVING_MAX);
      }
      expect(new Set(metas.map(titelVan)).size).toBe(metas.length);
    }
    const maastricht = buitenlandMetadata("de", BUITENLAND_STEDEN.de.find((s) => s.slug === "maastricht")!);
    expect(Object.keys((maastricht.alternates?.languages ?? {}) as object).sort()).toEqual(["de", "en"]);
    const venlo = buitenlandMetadata("de", BUITENLAND_STEDEN.de.find((s) => s.slug === "venlo")!);
    expect(venlo.alternates?.languages).toBeUndefined();
    expect(titelVan(venlo)).toBe("Arbeiten in Venlo: Jobs und Schichten | ZekerFlex");
  });

  it("elk paar steden in dezelfde taal is onder de 40% gelijk, met genoeg tekst", () => {
    for (const taal of ["de", "en"] as const) {
      const teksten = BUITENLAND_STEDEN[taal].map((s) => [s.slug, buitenlandTekst(taal, s)] as const);
      for (const [slug, t] of teksten) expect(woorden(t).length, `${taal}/${slug}`).toBeGreaterThan(300);
      const s = slechtstePaar(teksten);
      expect(s.g, `${taal}: ${s.paar}`).toBeLessThan(0.4);
    }
  });

  it("eerlijk: geen uitzendbureau, vanaf 18, geen woonruimte of reis, geen eigen belastingadvies", () => {
    const de = BUITENLAND_STEDEN.de.map((s) => JSON.stringify(buitenlandPagina("de", s))).join(" ");
    const en = BUITENLAND_STEDEN.en.map((s) => JSON.stringify(buitenlandPagina("en", s))).join(" ");
    expect(de).toContain("Nein. ZekerFlex ist eine Plattform");
    expect(de).toContain("mindestens 18 Jahre");
    expect(de).toContain("weder Fahrt noch Unterkunft");
    expect(de).toContain("ZekerFlex berät dazu nicht");
    expect(en).toContain("ZekerFlex is not an employment agency");
    expect(en).toContain("18 or older");
    expect(en).toContain("does not arrange housing");
    for (const t of [de, en]) {
      expect(t).not.toMatch(/€\s?\d/);
      expect(t).not.toMatch(/garantiert|guaranteed|sofort ausgezahlt|paid instantly|Google Play/i);
    }
  });
});

describe("vindbaar: sitemap, rondgang en links", () => {
  it("de sitemap noemt alle nieuwe adressen", () => {
    const sitemap = lees("app/sitemap.ts");
    expect(sitemap).toContain("...belgiePaden().map(");
    expect(sitemap).toContain("...buitenlandPaden().map(");
  });

  it("de rondgang neemt elke nacht de bedrijvenpagina's en per soort één stad mee", () => {
    const r = buitenlandRondgangPaden(20_000);
    expect(r).toContain("/belgie/jobstudent-zoeken");
    expect(r).toContain("/belgie/flexi-jobber-zoeken");
    expect(r.filter((p) => /^\/belgie\/[a-z-]+$/.test(p) && !p.endsWith("-zoeken"))).toHaveLength(1);
    expect(r.filter((p) => p.startsWith("/de/arbeiten-in/"))).toHaveLength(1);
    expect(r.filter((p) => p.startsWith("/en/jobs-in/"))).toHaveLength(1);
    expect(buitenlandRondgangPaden(20_001)).not.toEqual(r);
  });

  it("de pagina's Werken in Nederland linken naar de steden in hun taal, en naar België", () => {
    const win = lees("components/marketing/WerkenInNederland.tsx");
    expect(win).toContain("BUITENLAND_STEDEN[stadTaal].map(");
    expect(win).toContain("Studentenjobs en flexi-jobs in Vlaanderen");
  });

  it("de Belgische stadspagina's tonen alleen klussen met een Belgische werklocatie", () => {
    const route = lees("app/(marketing)/belgie/[slug]/page.tsx");
    expect(route.match(/isBelgischeKlus\(x\.postalCode\)/g)?.length).toBe(2);
  });
});
