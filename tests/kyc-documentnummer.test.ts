import { describe, expect, it } from "vitest";
import { documentNummerVormOk } from "@/lib/kyc/documentnummer";

// 25 dec 2026 (eigenaar): paspoorten en ID-kaarten van over de hele wereld. De vorm van het nummer mag niet alleen de
// Nederlandse 9 tekens zijn, anders gaat elk paspoort met een korter nummer naar een medewerker.
describe("documentNummerVormOk", () => {
  it("een Nederlands paspoort of ID-kaart (9 tekens) blijft goed", () => {
    expect(documentNummerVormOk("PASSPORT", "SPECI2014")).toBe(true);
    expect(documentNummerVormOk("ID_CARD", "AB1234567")).toBe(true);
  });

  it("een paspoort met 8 tekens (zoals Oekraïne: 2 letters en 6 cijfers) telt nu ook", () => {
    expect(documentNummerVormOk("PASSPORT", "FA123456")).toBe(true);
    expect(documentNummerVormOk("PASSPORT", " FA123456 ")).toBe(true);
  });

  it("te kort, te lang of met andere tekens past niet", () => {
    expect(documentNummerVormOk("PASSPORT", "AB123")).toBe(false);
    expect(documentNummerVormOk("PASSPORT", "AB12345678")).toBe(false);
    expect(documentNummerVormOk("ID_CARD", "AB-123456")).toBe(false);
  });

  it("een oud rijbewijs houdt zijn eigen vorm", () => {
    expect(documentNummerVormOk("DRIVERS_LICENSE", "1234567890")).toBe(true);
    expect(documentNummerVormOk("DRIVERS_LICENSE", "AB1234567")).toBe(false);
  });
});
