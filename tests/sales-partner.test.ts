import { describe, expect, it } from "vitest";
import { HOW_IT_WORKS, PLATFORM_FEE_PER_HOUR_EUR, SALES_PARTNER, SALES_PARTNER_FAQ, perMaandEur } from "@/lib/sales-partner";
import { MODEL_C } from "@/lib/sales-partners/model";

// Het aanbod voor salesmensen (12 dec 2026, eigenaar): € 30 per lead zodra het bedrijf 8 uur heeft laten werken; niet per uur.
describe("aanbod salesmedewerkers: per lead", () => {
  it("platformfee is € 3,50 per uur", () => {
    expect(PLATFORM_FEE_PER_HOUR_EUR).toBe(3.5);
  });

  it("€ 30 per lead na 8 gewerkte uren, gelijk aan de rekenregel van het dashboard", () => {
    expect(SALES_PARTNER.perLeadEur).toBe(30);
    expect(SALES_PARTNER.naGewerkteUren).toBe(8);
    expect(SALES_PARTNER.perLeadEur * 100).toBe(MODEL_C.bonusCents);
    expect(SALES_PARTNER.naGewerkteUren).toBe(MODEL_C.naGewerkteUren);
    expect(SALES_PARTNER.mailbox).toBe("uitzendbureau@zekerflex.com");
  });

  it("rekenvoorbeeld: tien leads is € 300", () => {
    expect(perMaandEur(10)).toBe(300);
    expect(perMaandEur(0)).toBe(0);
  });

  it("de pagina noemt nergens meer een vergoeding per uur of een percentage van de fee", () => {
    const tekst = [...HOW_IT_WORKS.flatMap((s) => [s.title, s.body]), ...SALES_PARTNER_FAQ.flatMap((f) => [f.q, f.a])].join(" ");
    expect(tekst).toContain("€ 30");
    expect(tekst).toContain("8 uur");
    expect(tekst).not.toMatch(/\d+%/);
    expect(tekst).not.toMatch(/€ ?1,00 per (gewerkt )?uur/);
  });

  it("content aanwezig voor de pagina", () => {
    expect(HOW_IT_WORKS).toHaveLength(3);
    expect(SALES_PARTNER_FAQ.length).toBeGreaterThanOrEqual(4);
  });
});
