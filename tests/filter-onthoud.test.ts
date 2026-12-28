import { describe, expect, it } from "vitest";
import { leesFilters, schrijfFilters } from "@/lib/shifts/filter-onthoud";

describe("de filters van Klussen onthouden (lib/shifts/filter-onthoud.ts)", () => {
  it("wat bewaard is komt hetzelfde terug", () => {
    const f = { sort: "pay" as const, quick: ["free", "weekend"], weekdagen: [1, 6], typen: ["freelance" as const], loc: { lat: 51.92, lng: 4.48, label: "Rotterdam", maxKm: 15 } };
    expect(leesFilters(schrijfFilters(f))).toEqual(f);
  });

  it("niets bewaard of onleesbaar: geen filters", () => {
    expect(leesFilters(null)).toBeNull();
    expect(leesFilters("")).toBeNull();
    expect(leesFilters("{kapot")).toBeNull();
    expect(leesFilters("42")).toBeNull();
  });

  it("onbekende of verlopen waarden vallen weg, de rest blijft", () => {
    const uit = leesFilters(
      JSON.stringify({ sort: "duurste", quick: ["saved", "free", 7], weekdagen: [1, 1, 9, "2", -1], typen: ["uitzend", "stage"], loc: { lat: 200, lng: 4, label: "x", maxKm: 10 }, dates: ["2026-12-24"], q: "horeca" }),
    );
    expect(uit).toEqual({ sort: null, quick: ["free"], weekdagen: [1], typen: ["uitzend"], loc: null });
  });

  it("het zoekwoord en losse datums worden nooit bewaard", () => {
    const tekst = schrijfFilters({ sort: null, quick: [], weekdagen: [], typen: [], loc: null });
    expect(tekst).not.toContain("dates");
    expect(tekst).not.toContain('"q"');
  });

  it("een plaats met een onmogelijke afstand telt niet", () => {
    expect(leesFilters(JSON.stringify({ loc: { lat: 52, lng: 5, label: "Utrecht", maxKm: 0 } }))?.loc).toBeNull();
    expect(leesFilters(JSON.stringify({ loc: { lat: 52, lng: 5, label: "Utrecht", maxKm: 60 } }))?.loc).toEqual({ lat: 52, lng: 5, label: "Utrecht", maxKm: 60 });
  });
});
