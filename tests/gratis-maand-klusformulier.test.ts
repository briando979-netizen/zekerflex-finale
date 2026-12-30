import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gratisMaandUitDeal } from "@/lib/billing/gratis-maand";
import { gratisWeergave } from "@/components/werkgever/kosten-gratis";
import { SNEL_EN, SNEL_NL } from "@/components/werkgever/snel-teksten";
import { euroTweeDecimalen as euro } from "@/lib/klusconcept/kosten-tekst";

// 29 nov 2026 (onderzoek "is ZekerFlex af"): /klus-plaatsen belooft "eerste maand geen platformkosten", maar het klusformulier
// in het dashboard toonde voor dezelfde klus € 52,50 platformkosten zonder een woord over de gratis maand. Nu tonen beide
// formulieren (NewShiftForm en SnelPlaatsen) hetzelfde als de openbare pagina.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");
const NU = new Date("2026-11-29T12:00:00+01:00");
const klus = { grossTotalCents: 27_000, feeTotalCents: 5_250 };

describe("de gratis eerste maand in het klusformulier", () => {
  it("nog geen gratis maand en de vlag aan: hij begint bij de eerste dienst", () => {
    expect(gratisMaandUitDeal(null, true, NU)).toEqual({ soort: "start" });
    expect(gratisMaandUitDeal(null, false, NU)).toBeNull();
  });

  it("een lopende gratis maand geeft de laatste gratis dag; een verlopen niets meer", () => {
    expect(gratisMaandUitDeal({ gratisVanaf: "2026-11-20", gratisTot: "2026-12-20" }, true, NU)).toEqual({ soort: "actief", tot: "2026-12-19" });
    expect(gratisMaandUitDeal({ gratisVanaf: "2026-10-01", gratisTot: "2026-10-31" }, true, NU)).toBeNull();
  });

  it("in de eerste maand: platformkosten € 0, totaal alleen het loon, en wat het daarna kost", () => {
    const g = gratisWeergave(SNEL_NL, klus, { soort: "start" }, "nl");
    expect(g.eersteMaand).toBe(true);
    expect(g.platform).toBe(euro(0));
    expect(g.totaal).toBe(euro(27_000));
    expect(g.uitleg).toContain(euro(5_250));
    expect(gratisWeergave(SNEL_EN, klus, { soort: "start" }, "en").uitleg).toContain("first month");
  });

  it("zonder gratis maand precies de gewone bedragen, zonder extra zin", () => {
    const g = gratisWeergave(SNEL_NL, klus, null, "nl");
    expect(g).toEqual({ eersteMaand: false, eersteKlus: false, platform: euro(5_250), totaal: euro(32_250), uitleg: null });
  });

  it("eerste klus gratis (30 dec 2026): platformkosten € 0, totaal alleen het loon, en wat het daarna kost", () => {
    const g = gratisWeergave(SNEL_NL, klus, null, "nl", true);
    expect(g.eersteKlus).toBe(true);
    expect(g.eersteMaand).toBe(false);
    expect(g.platform).toBe(euro(0));
    expect(g.totaal).toBe(euro(27_000));
    expect(g.uitleg).toContain(euro(5_250));
    expect(gratisWeergave(SNEL_EN, klus, null, "en", true).uitleg).toContain("first job");
    // een lopende gratis maand gaat vóór de eerste-klus-regel (die dekt alle klussen van de maand)
    expect(gratisWeergave(SNEL_NL, klus, { soort: "start" }, "nl", true).eersteMaand).toBe(true);
  });

  it("een lopende gratis maand: óók platformkosten € 0, met de laatste gratis dag", () => {
    // 29 dec 2026: "actief" toonde de volle fee met een zinnetje "gratis tot ..."; dat sprak zowel de factuur (die € 0 is) als
    // de eerste klus (die € 0 toont) tegen. Nu toont een lopende gratis maand óók € 0, met de einddatum in de uitleg.
    const g = gratisWeergave(SNEL_NL, klus, { soort: "actief", tot: "zaterdag 19 december" }, "nl");
    expect(g.eersteMaand).toBe(true);
    expect(g.platform).toBe(euro(0));
    expect(g.totaal).toBe(euro(27_000));
    expect(g.uitleg).toContain("zaterdag 19 december");
  });

  it("de pagina leest de gratis maand en geeft hem aan beide formulieren", () => {
    const pagina = lees("app/werkgever/diensten/nieuw/page.tsx");
    // 29 dec 2026: de vlag + lead-check + gratis maand zitten nu in één gedeelde helper (lib/billing/gratis-stand.ts), zodat
    // het plaatsformulier en de klusdetailpagina niet meer uit elkaar lopen.
    expect(pagina).toContain("gratisStandVoorBedrijf(tenantId)");
    expect(pagina).toContain("gratisMaandLeesbaar(gratisStand, locale)");
    expect((pagina.match(/gratisMaand=\{gratisMaand\}/g) ?? []).length).toBe(2);
    expect(lees("components/app/NewShiftForm.tsx")).toContain("gratisWeergave(kostenTekst, kosten, gratisMaand, taal, eersteKlusGratis)");
    expect(lees("components/werkgever/SnelPlaatsen.tsx")).toContain("gratisWeergave(t, kosten, gratisMaand, locale, eersteKlusGratis)");
    // 30 dec 2026: de pagina geeft ook "eerste klus gratis" aan beide formulieren
    expect(pagina).toContain("nieuweKlusZonderFee(tenantId)");
    expect((pagina.match(/eersteKlusGratis=\{eersteKlusGratis\}/g) ?? []).length).toBe(2);
  });
});
