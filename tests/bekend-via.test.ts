import { describe, expect, it } from "vitest";
import { BEKEND_VIA, BEKEND_VIA_TEKST, bekendViaTaal, isBekendVia } from "@/lib/profile/bekend-via";

// 30 nov 2026: "Hoe ken je ZekerFlex?" op het profiel van de werker. Elke keuze heeft een tekst in elke taal van de app,
// en een onbekende taal of waarde valt niet door de mand.

describe("hoe ken je ZekerFlex", () => {
  it("elke taal heeft een vraag, een kies-tekst, een foutmelding en een tekst per keuze", () => {
    for (const taal of ["nl", "en", "pl", "ro", "uk"] as const) {
      const t = BEKEND_VIA_TEKST[taal];
      expect(t.vraag.length).toBeGreaterThan(5);
      expect(t.kiesIets.length).toBeGreaterThan(0);
      expect(t.fout.length).toBeGreaterThan(0);
      for (const v of BEKEND_VIA) expect(t.opties[v].length).toBeGreaterThan(0);
    }
  });

  it("een onbekende taal valt terug op Engels", () => {
    expect(bekendViaTaal("de")).toBe("en");
    expect(bekendViaTaal("")).toBe("en");
    expect(bekendViaTaal("pl")).toBe("pl");
  });

  it("alleen een bekende keuze wordt aangenomen", () => {
    expect(isBekendVia("vrienden")).toBe(true);
    expect(isBekendVia("flexplatform")).toBe(true);
    expect(isBekendVia("constructor")).toBe(false);
    expect(isBekendVia("")).toBe(false);
    expect(isBekendVia(null)).toBe(false);
  });
});
