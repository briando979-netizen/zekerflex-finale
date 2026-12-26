import { describe, expect, it } from "vitest";
import { GRENZEN, OPSLAG, RECHTSVERMOEDEN_VANAF, SECTORLONEN, onderTariefgrens, rechtsvermoedenGrensCents, tariefAdvies, sectorLoonCents, sectorMinima, sectorMinimumCents, sectorMinimumTekst, tariefgrensCents, tariefgrensTekst, zzpMinimumCents, zzpOndergrens, type ZzpKlus } from "@/lib/zzp/tariefgrens";
import { SHIFT_CATEGORIES } from "@/lib/shifts/category";

// De tariefgrens voor zzp-klussen (8 dec 2026): een gewoon bedrijf plaatst in Nederland geen zzp-klus onder de grens.
const klus = (over: Partial<ZzpKlus> = {}): ZzpKlus => ({
  aan: true,
  viaUitzendbureau: false,
  belgisch: false,
  basisCents: 1620,
  dag: "2026-12-20",
  ...over,
});

describe("tariefgrensCents", () => {
  it("is 38 euro in 2026 (ook op 31 december, de eerste dag van de wet) en 39 euro vanaf 1 januari 2027", () => {
    expect(tariefgrensCents("2026-12-08")).toBe(3800);
    expect(tariefgrensCents("2026-12-31")).toBe(3800);
    expect(tariefgrensCents("2027-01-01")).toBe(3900);
    expect(tariefgrensCents("2027-03-01")).toBe(3900);
  });

  it("geeft voor een dag voor de eerste regel de eerste regel", () => {
    expect(tariefgrensCents("2025-06-01")).toBe(GRENZEN[0]!.cents);
  });

  it("de lijst loopt op in datum", () => {
    const dagen = GRENZEN.map((g) => g.vanaf);
    expect([...dagen].sort()).toEqual(dagen);
  });
});

describe("zzpMinimumCents", () => {
  it("een gewoon bedrijf in Nederland: één cent boven de tariefgrens (op de grens geldt het vermoeden nog)", () => {
    expect(zzpMinimumCents(klus())).toBe(3801);
    expect(zzpMinimumCents(klus({ dag: "2027-02-01" }))).toBe(3901);
  });

  it("een uitzendpartner: het gewone minimum, want het bureau is de werkgever", () => {
    expect(zzpMinimumCents(klus({ viaUitzendbureau: true }))).toBe(1620);
  });

  it("een klus in België: het gewone minimum, België heeft eigen regels", () => {
    expect(zzpMinimumCents(klus({ belgisch: true }))).toBe(1620);
  });

  it("schakelaar uit: het gewone minimum, zoals voor 8 december 2026", () => {
    expect(zzpMinimumCents(klus({ aan: false }))).toBe(1620);
  });

  it("is nooit lager dan het gewone minimum", () => {
    expect(zzpMinimumCents(klus({ basisCents: 4500 }))).toBe(4500);
  });
});

describe("onderTariefgrens", () => {
  it("onder en op de grens telt (\"€ 39 of minder\"), erboven niet", () => {
    expect(onderTariefgrens(klus(), 3799)).toBe(true);
    expect(onderTariefgrens(klus(), 3800)).toBe(true);
    expect(onderTariefgrens(klus(), 3801)).toBe(false);
    expect(onderTariefgrens(klus({ dag: "2027-01-05" }), 3900)).toBe(true);
    expect(onderTariefgrens(klus({ dag: "2027-01-05" }), 3901)).toBe(false);
    expect(onderTariefgrens(klus(), 5000)).toBe(false);
  });

  it("een uitzendklus, een klus in België of een uitgezette schakelaar valt er nooit onder", () => {
    expect(onderTariefgrens(klus({ viaUitzendbureau: true }), 1620)).toBe(false);
    expect(onderTariefgrens(klus({ belgisch: true }), 1620)).toBe(false);
    expect(onderTariefgrens(klus({ aan: false }), 1620)).toBe(false);
  });
});

describe("tariefgrensTekst", () => {
  it("noemt het bedrag en de weg via loondienst", () => {
    const tekst = tariefgrensTekst(3800);
    expect(tekst).toContain("€ 38,00");
    expect(tekst).toContain("loondienst");
    expect(tekst).toContain("zekerflex.com/contact");
  });
});

// Het minimum per sector (10 dec 2026): geldt als de tariefgrens uit staat; cao-loon maal OPSLAG, omhoog afgerond op 50 cent.
describe("het minimum per sector", () => {
  const dag = "2026-12-20";

  it("elke sector heeft een cao-loon, in elke regel, en de regels lopen op in datum", () => {
    for (const r of SECTORLONEN) for (const c of SHIFT_CATEGORIES) expect(r.lonen[c.key], `${r.vanaf} ${c.key}`).toBeGreaterThan(1000);
    const dagen = SECTORLONEN.map((r) => r.vanaf);
    expect([...dagen].sort()).toEqual(dagen);
  });

  it("is het cao-loon maal de opslag, naar boven afgerond op 50 cent, en nooit lager dan dat", () => {
    for (const c of SHIFT_CATEGORIES) {
      const min = sectorMinimumCents(c.key, dag);
      const kosten = sectorLoonCents(c.key, dag) * OPSLAG;
      expect(min % 50).toBe(0);
      expect(min).toBeGreaterThanOrEqual(kosten);
      expect(min - kosten).toBeLessThan(50);
    }
  });

  it("ligt in elke sector boven het gewone minimum en onder de tariefgrens", () => {
    for (const [sector, min] of Object.entries(sectorMinima(dag))) {
      expect(min, sector).toBeGreaterThan(1620);
      expect(min, sector).toBeLessThan(tariefgrensCents(dag));
    }
  });

  it("tariefgrens uit en sectorminimum aan: het minimum van de sector", () => {
    const k = klus({ aan: false, sectorAan: true, sector: "horeca" });
    expect(zzpOndergrens(k)).toEqual({ cents: sectorMinimumCents("horeca", dag), soort: "sector" });
    expect(zzpMinimumCents(k)).toBe(sectorMinimumCents("horeca", dag));
  });

  it("zonder sector geldt die van algemeen", () => {
    expect(zzpMinimumCents(klus({ aan: false, sectorAan: true }))).toBe(sectorMinimumCents("algemeen", dag));
  });

  it("de tariefgrens gaat voor als die aan staat", () => {
    expect(zzpOndergrens(klus({ aan: true, sectorAan: true, sector: "horeca" }))).toEqual({ cents: 3801, soort: "grens" });
  });

  it("een uitzendklus of een klus in België houdt het gewone minimum", () => {
    expect(zzpOndergrens(klus({ aan: false, sectorAan: true, sector: "horeca", viaUitzendbureau: true })).soort).toBe("basis");
    expect(zzpOndergrens(klus({ aan: false, sectorAan: true, sector: "horeca", belgisch: true })).soort).toBe("basis");
  });

  it("beide schakelaars uit: het gewone minimum", () => {
    expect(zzpOndergrens(klus({ aan: false, sectorAan: false, sector: "horeca" }))).toEqual({ cents: 1620, soort: "basis" });
  });

  it("de melding noemt de sector en het bedrag", () => {
    const tekst = sectorMinimumTekst("Horeca", 2100);
    expect(tekst).toContain("horeca");
    expect(tekst).toContain("€ 21,00");
  });
});

// Advies in plaats van een blokkade (26 dec 2026, eigenaar: het bedrijf kiest zelf het tarief, ook onder de grens).
describe("tariefAdvies", () => {
  it("het rechtsvermoeden geldt pas vanaf 31 december 2026, daarna met de grens van die dag", () => {
    expect(RECHTSVERMOEDEN_VANAF).toBe("2026-12-31");
    expect(rechtsvermoedenGrensCents("2026-12-30")).toBeNull();
    expect(rechtsvermoedenGrensCents("2026-12-31")).toBe(3800);
    expect(rechtsvermoedenGrensCents("2027-01-01")).toBe(3900);
  });

  it("een horecaklus van € 20 in januari 2027: onder wat een werknemer kost en onder de grens", () => {
    const a = tariefAdvies("horeca", "2027-01-15", 2000);
    expect(a.werknemerCents).toBe(sectorMinimumCents("horeca", "2027-01-15"));
    expect(a.grensCents).toBe(3900);
  });

  it("precies op de grens telt nog mee, erboven niet; boven wat een werknemer kost geen werknemer-advies", () => {
    expect(tariefAdvies("horeca", "2027-01-15", 3900).grensCents).toBe(3900);
    expect(tariefAdvies("horeca", "2027-01-15", 3901)).toEqual({ werknemerCents: null, grensCents: null });
    expect(tariefAdvies("horeca", "2027-01-15", 3000).werknemerCents).toBeNull();
  });

  it("voor de wet alleen het werknemer-advies; zonder tarief niets", () => {
    expect(tariefAdvies("horeca", "2026-12-28", 2000).grensCents).toBeNull();
    expect(tariefAdvies("horeca", "2027-01-15", 0)).toEqual({ werknemerCents: null, grensCents: null });
    expect(tariefAdvies("horeca", "2027-01-15", Number.NaN)).toEqual({ werknemerCents: null, grensCents: null });
  });
});
