import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MINIMUMLOON, START_UURTARIEF_CENTS, UURTARIEF_VLOER_CENTS, minimumNoemen, minimumloonCents, startTariefCents } from "@/lib/shifts/uurtarief";
import { minimumloonTekst, zzpMinimumCents, zzpOndergrens, type ZzpKlus } from "@/lib/zzp/tariefgrens";
import { tegenbodMinimumCents, tegenbodTariefGeldig } from "@/lib/offers/bedrijf-tegenbod";

// 26 dec 2026, eigenaar: het minimum van € 16,50 gaat weg ("ja zeker"). Een bedrijf kiest het tarief van een zzp-klus zelf; er
// blijft alleen een ondergrens tegen typfouten. Een uitzendklus volgt het wettelijk minimumloon (het bureau is de werkgever).

const lees = (bestand: string) => readFileSync(path.join(process.cwd(), bestand), "utf8");

const klus = (k: Partial<ZzpKlus> = {}): ZzpKlus => ({
  aan: false,
  sectorAan: false,
  viaUitzendbureau: false,
  belgisch: false,
  basisCents: UURTARIEF_VLOER_CENTS,
  dag: "2026-12-27",
  ...k,
});

describe("geen minimum van ZekerFlex meer (26 dec 2026)", () => {
  it("de ondergrens is er alleen tegen typfouten, ver onder het oude minimum van € 16,50", () => {
    expect(UURTARIEF_VLOER_CENTS).toBe(1000);
    expect(UURTARIEF_VLOER_CENTS).toBeLessThan(1650);
    expect(lees("lib/env.ts")).toContain("MIN_SHIFT_RATE_CENTS: z.coerce.number().int().min(0).default(UURTARIEF_VLOER_CENTS)");
  });

  it("een zzp-klus kan onder € 16,50 en zelfs onder het minimumloon", () => {
    expect(zzpMinimumCents(klus())).toBe(1000);
    expect(zzpOndergrens(klus()).soort).toBe("basis");
  });

  it("een formulier begint bij het voorstel van € 16,50, niet bij de ondergrens", () => {
    expect(START_UURTARIEF_CENTS).toBe(1650);
    expect(startTariefCents(UURTARIEF_VLOER_CENTS)).toBe(1650);
    expect(startTariefCents(3901)).toBe(3901);
  });

  it("het formulier noemt alleen een echt minimum, niet de ondergrens tegen typfouten", () => {
    expect(minimumNoemen(UURTARIEF_VLOER_CENTS)).toBe(false);
    expect(minimumNoemen(minimumloonCents("2026-12-27"))).toBe(true);
  });
});

describe("uitzendklus: het wettelijk minimumloon", () => {
  it("14,99 in de tweede helft van 2026, 15,29 vanaf 1 januari 2027", () => {
    expect(minimumloonCents("2026-12-31")).toBe(1499);
    expect(minimumloonCents("2027-01-01")).toBe(1529);
    // vóór de eerste regel geldt de eerste regel
    expect(minimumloonCents("2026-01-01")).toBe(MINIMUMLOON[0]!.cents);
  });

  it("zzpOndergrens geeft bij een uitzendklus het minimumloon, met een eigen soort en melding", () => {
    const o = zzpOndergrens(klus({ viaUitzendbureau: true, dag: "2027-03-01" }));
    expect(o).toEqual({ cents: 1529, soort: "minimumloon" });
    expect(minimumloonTekst(o.cents)).toContain("€ 15,29");
  });

  it("België houdt zijn eigen regels (lib/belgie/lonen.ts), ook voor een uitzendklus", () => {
    expect(zzpOndergrens(klus({ viaUitzendbureau: true, belgisch: true })).soort).toBe("basis");
  });

  it("een tegenbod van het bedrijf op een uitzendklus blijft boven het minimumloon; op een zzp-klus niet", () => {
    const uitzend = tegenbodMinimumCents({ basisCents: UURTARIEF_VLOER_CENTS, viaUitzendbureau: true, dag: "2026-12-27" });
    expect(uitzend).toBe(1499);
    expect(tegenbodTariefGeldig(1400, uitzend)).toBe(false);
    const zzp = tegenbodMinimumCents({ basisCents: UURTARIEF_VLOER_CENTS, viaUitzendbureau: false, dag: "2026-12-27" });
    expect(tegenbodTariefGeldig(1400, zzp)).toBe(true);
  });

  it("plaatsen en wijzigen geven de melding van het minimumloon", () => {
    expect(lees("lib/shifts/create.ts")).toContain('if (onder.soort === "minimumloon") throw AppError.validation(minimumloonTekst(onder.cents));');
    expect(lees("app/werkgever/diensten/[shiftId]/actions.ts")).toContain('if (onder.soort === "minimumloon") return { ok: false, message: minimumloonTekst(onder.cents) };');
  });
});

describe("de site noemt geen minimumtarief meer", () => {
  it("branchekaarten en voorpagina zonder 'minimaal' of 'uurtarief vanaf'", () => {
    const src = lees("components/marketing/BranchShowcase.tsx");
    expect(src).not.toContain("Elke klus betaalt minimaal");
    expect(src).not.toContain('vt("uurtarief vanaf")');
    expect(src).not.toContain('vt("minimaal")');
    expect(src).not.toContain("minRateCents");
  });

  it("de freelancepagina's noemen geen bedrag zonder minimum per sector", () => {
    const src = lees("lib/seo-freelance-server.ts");
    expect(src).toContain('if (!sector) return { soort: "onbekend" };');
  });

  it("de melding over de tariefgrens staat alleen bij de tariefgrens, niet bij het minimumloon", () => {
    expect(lees("app/werkgever/diensten/nieuw/page.tsx")).toContain('ondergrens.soort === "grens" ? (');
  });
});
