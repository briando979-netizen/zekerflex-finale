import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

// Woonplaats en afstand bij een reactie (29 nov, eigenaar: "waarom zie ik die locatie niet op een reactie, zoals bij
// YoungOnes"). Naar PDOK gaan alleen de vier cijfers van de postcode; de tabel toont plaats en hele kilometers.
const zoekPlekken = vi.fn();
vi.mock("@/lib/geo/pdok", () => ({ zoekPlekken: (...a: unknown[]) => zoekPlekken(...a) }));

import { afstandKm, pc4Van, woonplaatsBijPostcode } from "@/lib/geo/woonplaats";
import { woonplek } from "@/lib/werkgever/woonplek";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";

const plek = (postcode: string, plaats: string) => ({ naam: `${postcode} ${plaats}`, soort: "adres", lat: 52, lon: 5, postcode, plaats, straat: null });

afterEach(() => {
  zoekPlekken.mockReset();
  vi.useRealTimers();
});

describe("pc4Van", () => {
  it("geeft alleen de vier cijfers van een Nederlandse postcode", () => {
    expect(pc4Van("9641 NG")).toBe("9641");
    expect(pc4Van("1012js")).toBe("1012");
    expect(pc4Van("3011")).toBe("3011");
  });
  it("niets voor buitenland, leeg of onzin", () => {
    expect(pc4Van("DE-12345")).toBeNull();
    expect(pc4Van("")).toBeNull();
    expect(pc4Van(null)).toBeNull();
    expect(pc4Van("0123AB")).toBeNull();
    expect(pc4Van("12345")).toBeNull();
  });
});

describe("afstandKm", () => {
  it("rekent de afstand in vogelvlucht in hele km", () => {
    // Dam Amsterdam → Coolsingel Rotterdam: ±58 km in vogelvlucht
    expect(afstandKm({ lat: 52.373, lng: 4.893 }, { lat: 51.922, lng: 4.479 })).toBe(58);
  });
  it("0,0 is een onbekende thuisbasis, geen punt voor de kust van Afrika", () => {
    expect(afstandKm({ lat: 0, lng: 0 }, { lat: 51.922, lng: 4.479 })).toBeNull();
    expect(afstandKm(null, { lat: 51.922, lng: 4.479 })).toBeNull();
    expect(afstandKm({ lat: 52.373, lng: 4.893 }, { lat: Number.NaN, lng: 4 })).toBeNull();
  });
});

describe("woonplaatsBijPostcode", () => {
  it("vraagt PDOK alleen naar de vier cijfers en geeft de plaats", async () => {
    zoekPlekken.mockResolvedValue([plek("9641NG", "Veendam")]);
    await expect(woonplaatsBijPostcode("9641 NG")).resolves.toBe("Veendam");
    expect(zoekPlekken).toHaveBeenCalledWith("9641", 1, { alleenAdressen: true });
    expect(JSON.stringify(zoekPlekken.mock.calls)).not.toContain("NG");
  });
  it("een treffer met een andere postcode telt niet", async () => {
    zoekPlekken.mockResolvedValue([plek("1012SP", "Amsterdam")]);
    await expect(woonplaatsBijPostcode("9641 NG")).resolves.toBeNull();
  });
  it("buitenland en een storing geven null, zonder PDOK te vragen of te gooien", async () => {
    await expect(woonplaatsBijPostcode("DE-12345")).resolves.toBeNull();
    expect(zoekPlekken).not.toHaveBeenCalled();
    zoekPlekken.mockRejectedValue(new Error("weg"));
    await expect(woonplaatsBijPostcode("3011")).resolves.toBeNull();
  });
  it("wacht hooguit 1,5 s: daarna toont de rij alleen de afstand", async () => {
    vi.useFakeTimers();
    zoekPlekken.mockReturnValue(new Promise(() => undefined));
    const uit = woonplaatsBijPostcode("3011");
    await vi.advanceTimersByTimeAsync(1_500);
    await expect(uit).resolves.toBeNull();
  });
});

describe("de regel onder de naam", () => {
  const k = nl.klusPagina;
  it("plaats en km, alleen km, alleen de plaats, of niets", () => {
    expect(woonplek({ woonplaats: "Veendam", afstandKm: 12 }, k)).toBe("Veendam · ± 12 km");
    expect(woonplek({ woonplaats: null, afstandKm: 0 }, k)).toBe("± 0 km van de klus");
    expect(woonplek({ woonplaats: "Veendam", afstandKm: null }, k)).toBe("Veendam");
    expect(woonplek({ woonplaats: null, afstandKm: null }, k)).toBeNull();
  });
  it("staat ook in het Engels", () => {
    expect(woonplek({ woonplaats: null, afstandKm: 3 }, en.klusPagina)).toBe("± 3 km from the job");
  });
});

describe("bedrading", () => {
  const lees = (p: string) => readFileSync(p, "utf8");
  it("de klus geeft woonplaats en afstand door aan de reactietabel, de kaart toont de plaats", () => {
    expect(lees("app/werkgever/diensten/[shiftId]/page.tsx")).toContain("woonplaats: o.woonplaats,");
    expect(lees("components/werkgever/ReactieLijst.tsx").match(/<WoonplekRegel /g) ?? []).toHaveLength(2);
    expect(lees("lib/employer/candidate-card.ts")).toContain("woonplaatsBijPostcode(fp.homePostalCode)");
  });
});
