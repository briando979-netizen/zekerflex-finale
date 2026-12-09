import { describe, expect, it } from "vitest";
import {
  WEEKDAGEN_MA_ZO,
  aanbevolenScore,
  beschikbareWeekdagen,
  pastBijWeekdagen,
  vergelijkAanbevolen,
  type AanbevolenKlus,
} from "@/lib/shifts/ontdekken-kern";

// Ontdekken (9 dec 2026, ronde 2): de sortering "Aanbevolen" en het filter "Jouw beschikbare dagen".
const klus = (id: string, extra: Partial<AanbevolenKlus> = {}): AanbevolenKlus & { id: string } => ({
  id,
  startsAt: "2026-12-10T08:00:00Z",
  match: { score: 0.5 },
  ...extra,
});

describe("Aanbevolen", () => {
  it("een hogere matchscore komt eerst", () => {
    const lijst = [klus("laag", { match: { score: 0.2 } }), klus("hoog", { match: { score: 0.9 } })];
    expect(lijst.sort(vergelijkAanbevolen).map((k) => k.id)).toEqual(["hoog", "laag"]);
  });

  it("favoriet bij het bedrijf weegt het zwaarst, dan volgen, dan eerder gewerkt", () => {
    const lijst = [klus("gewerkt", { workedHereBefore: 2 }), klus("volg", { followed: true }), klus("favoriet", { favorietBijBedrijf: true }), klus("niets")];
    expect(lijst.sort(vergelijkAanbevolen).map((k) => k.id)).toEqual(["favoriet", "volg", "gewerkt", "niets"]);
  });

  it("een klus die met je eigen werk overlapt zakt naar onderen; onder je wens-tarief iets omlaag", () => {
    expect(aanbevolenScore(klus("a", { busy: true, favorietBijBedrijf: true }))).toBeLessThan(aanbevolenScore(klus("b")));
    expect(aanbevolenScore(klus("a", { match: { score: 0.5, belowDesiredRate: true } }))).toBeLessThan(aanbevolenScore(klus("b")));
  });

  it("zonder thuisadres (geen match) telt een neutrale score; gelijk → wat het eerst begint", () => {
    const lijst = [
      klus("later", { match: null, startsAt: "2026-12-12T08:00:00Z" }),
      klus("eerder", { match: null, startsAt: new Date("2026-12-11T08:00:00Z") }),
    ];
    expect(lijst.sort(vergelijkAanbevolen).map((k) => k.id)).toEqual(["eerder", "later"]);
    expect(aanbevolenScore(klus("x", { match: null }))).toBe(0.5);
  });

  it("een rare score wordt begrensd", () => {
    expect(aanbevolenScore(klus("x", { match: { score: 7 } }))).toBe(1);
    expect(aanbevolenScore(klus("x", { match: { score: Number.NaN } }))).toBe(0.5);
  });
});

describe("Jouw beschikbare dagen", () => {
  it("maandag tot en met zondag", () => {
    expect([...WEEKDAGEN_MA_ZO]).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  it("alleen dagen met minstens één dagdeel, in de volgorde ma–zo", () => {
    expect(beschikbareWeekdagen({ 0: ["morning"], 3: [], 1: ["evening", "morning"], 5: ["afternoon"] })).toEqual([1, 5, 0]);
    expect(beschikbareWeekdagen({})).toEqual([]);
    expect(beschikbareWeekdagen(null)).toEqual([]);
    expect(beschikbareWeekdagen("x")).toEqual([]);
  });

  it("een leeg filter laat alles door; anders alleen de gekozen dagen", () => {
    expect(pastBijWeekdagen(3, new Set())).toBe(true);
    expect(pastBijWeekdagen(3, new Set([1, 3]))).toBe(true);
    expect(pastBijWeekdagen(0, new Set([1, 3]))).toBe(false);
  });
});
