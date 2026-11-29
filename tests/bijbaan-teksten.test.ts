import { describe, expect, it } from "vitest";
import { BIJBAAN_STAPPEN, CTA_TEKST, JONGEREN_HINT, JONGEREN_LINK, KNOPPEN } from "@/lib/seo-bijbaan";
import { BIJBAAN_STAPPEN_TEKSTEN, BIJBAAN_VASTE_TEKSTEN } from "@/lib/marketing/bijbaan-teksten";

// De vaste zinnen van /bijbaan staan in lib/seo-bijbaan.ts (dat het zoekscript van de site-vertaling niet leest) en nog eens met vt() in
// lib/marketing/bijbaan-teksten.ts. Veranderen ze in de bron, dan moet het afschrift mee: anders blijft die zin in elke taal Nederlands.
describe("bijbaan-teksten: het afschrift klopt met lib/seo-bijbaan.ts", () => {
  it("knoppen, hint, link en oproep", () => {
    expect(BIJBAAN_VASTE_TEKSTEN.hint).toBe(JONGEREN_HINT);
    expect(BIJBAAN_VASTE_TEKSTEN.jongerenLink).toBe(JONGEREN_LINK.label);
    expect(BIJBAAN_VASTE_TEKSTEN.start).toBe(KNOPPEN[0].label);
    expect(BIJBAAN_VASTE_TEKSTEN.app).toBe(KNOPPEN[1].label);
    expect(BIJBAAN_VASTE_TEKSTEN.cta).toBe(CTA_TEKST);
  });

  it("de stappen", () => {
    expect(BIJBAAN_STAPPEN_TEKSTEN).toEqual(BIJBAAN_STAPPEN);
  });
});
