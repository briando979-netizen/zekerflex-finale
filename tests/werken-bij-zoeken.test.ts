import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TITEL_MAX, seoTitel } from "@/lib/seo-tekst";
import { PROVINCIE, VACATURES, VACATURE_TELEFONISCH, VACATURE_VERKOPER, WERKEN_BIJ_GEWIJZIGD, vacatureJsonLd } from "@/lib/marketing/werken-bij";

// /werken-bij hoog in Google en in Google Vacatures (27 dec 2026, eigenaar: "zorg dat deze pagina hoog in de
// zoekresultaten komt en wordt getoond").
const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const PAGINAS = [
  "app/(marketing)/werken-bij/page.tsx",
  "app/(marketing)/werken-bij/verkoper/page.tsx",
  "app/(marketing)/werken-bij/telefonisch-verkoper/page.tsx",
];

describe("werken-bij: gevonden worden", () => {
  it("elke titel past binnen 60 tekens (Google kapt de rest af) en noemt waar werkzoekers op zoeken", () => {
    for (const p of PAGINAS) {
      const t = /const title = "([^"]+)";/.exec(lees(p))?.[1] ?? "";
      expect(t, p).not.toBe("");
      expect(seoTitel(t).length, p).toBeLessThanOrEqual(TITEL_MAX);
      expect(seoTitel(t), p).not.toMatch(/…$/);
      expect(t.toLowerCase(), p).toMatch(/verkoper/);
      expect(lees(p), p).toContain("title: { absolute: seoTitel(title) },");
    }
  });

  it("de JobPosting zegt 'geen ervaring nodig' alleen omdat de vacature dat zichtbaar zegt", () => {
    for (const v of VACATURES) {
      expect(vacatureJsonLd(v, "https://zekerflex.com").experienceRequirements, v.slug).toBe("no requirements");
      expect(v.watVragenWij.some((r) => /ervaring .*geen eis/i.test(r)), v.slug).toBe(true);
      // over een diploma zegt de vacature niets: dan hoort het veld er niet in
      expect(vacatureJsonLd(v, "https://zekerflex.com").educationRequirements, v.slug).toBeUndefined();
    }
  });

  it("de steden hebben hun provincie (Google wil zo veel mogelijk adresvelden); thuiswerk blijft zonder adres", () => {
    const ld = vacatureJsonLd(VACATURE_VERKOPER, "https://zekerflex.com") as { jobLocation: { address: Record<string, string> }[] };
    for (const plek of ld.jobLocation) {
      expect(plek.address.addressRegion, plek.address.addressLocality).toBe(PROVINCIE[plek.address.addressLocality ?? ""]);
      expect(plek.address.addressCountry).toBe("NL");
    }
    expect(VACATURE_VERKOPER.plaatsen.every((p) => Object.hasOwn(PROVINCIE, p))).toBe(true);
    expect(vacatureJsonLd(VACATURE_TELEFONISCH, "https://zekerflex.com").jobLocation).toBeUndefined();
  });

  it("de sitemap geeft de vacatures de datum van de laatste echte wijziging", () => {
    expect(WERKEN_BIJ_GEWIJZIGD).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const sitemap = lees("app/sitemap.ts");
    for (const pad of ["/werken-bij", "/werken-bij/verkoper", "/werken-bij/telefonisch-verkoper"]) {
      expect(sitemap, pad).toMatch(new RegExp(`entry\\("${pad}", [0-9.]+, "weekly", WERKEN_BIJ_GEWIJZIGD\\)`));
    }
  });
});
