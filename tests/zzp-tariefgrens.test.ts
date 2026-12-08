import { describe, expect, it } from "vitest";
import { GRENZEN, onderTariefgrens, tariefgrensCents, tariefgrensTekst, zzpMinimumCents, type ZzpKlus } from "@/lib/zzp/tariefgrens";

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
  it("is 38 euro in 2026 en blijft dat tot er een nieuw bedrag in de lijst staat", () => {
    expect(tariefgrensCents("2026-12-08")).toBe(3800);
    expect(tariefgrensCents("2027-03-01")).toBe(3800);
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
  it("een gewoon bedrijf in Nederland: de tariefgrens", () => {
    expect(zzpMinimumCents(klus())).toBe(3800);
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
  it("net onder de grens telt, op de grens niet", () => {
    expect(onderTariefgrens(klus(), 3799)).toBe(true);
    expect(onderTariefgrens(klus(), 3800)).toBe(false);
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
