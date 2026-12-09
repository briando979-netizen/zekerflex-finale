import { describe, expect, it } from "vitest";
import { dienstenAdres, klusPastBijZoek, leesDag, periode, periodeGrenzen } from "@/lib/werkgever/klus-zoek";

// Het klussenoverzicht van een bedrijf (app/werkgever/diensten, 9 dec 2026): zoeken op titel, locatie, werker en kostenplaats,
// en een periode van/tot in Nederlandse tijd.

const klus = {
  title: "Bediening terras",
  branch: { name: "Café De Hoek", city: "Groningen" },
  kostenplaats: "PO-4471 Zomer",
  werkers: ["Sanne de Vries", "Ahmed B."],
};

describe("klusPastBijZoek", () => {
  it("vindt titel, vestiging, plaats, kostenplaats en werkers, zonder op hoofdletters of accenten te letten", () => {
    expect(klusPastBijZoek(klus, "")).toBe(true);
    expect(klusPastBijZoek(klus, "terras")).toBe(true);
    expect(klusPastBijZoek(klus, "cafe de hoek")).toBe(true);
    expect(klusPastBijZoek(klus, "groningen")).toBe(true);
    expect(klusPastBijZoek(klus, "po-4471")).toBe(true);
    expect(klusPastBijZoek(klus, "sanne")).toBe(true);
    expect(klusPastBijZoek(klus, "ahmed b")).toBe(true);
  });

  it("elk woord moet ergens passen; een onbekend woord sluit uit", () => {
    expect(klusPastBijZoek(klus, "terras sanne")).toBe(true);
    expect(klusPastBijZoek(klus, "terras utrecht")).toBe(false);
    expect(klusPastBijZoek({ ...klus, kostenplaats: null, werkers: [] }, "sanne")).toBe(false);
  });

  it("een reactie staat er ingekort in: de volledige achternaam van wie alleen reageerde vindt niets", () => {
    expect(klusPastBijZoek(klus, "bakkali")).toBe(false);
  });
});

describe("periode", () => {
  it("leest alleen echte dagen", () => {
    expect(leesDag("2026-12-09")).toBe("2026-12-09");
    expect(leesDag(["2026-02-28", "x"])).toBe("2026-02-28");
    expect(leesDag("2026-02-30")).toBeNull();
    expect(leesDag("9-12-2026")).toBeNull();
    expect(leesDag(undefined)).toBeNull();
    expect(leesDag("1999-01-01")).toBeNull();
  });

  it("draait een omgekeerde periode om", () => {
    expect(periode("2026-12-20", "2026-12-01")).toEqual({ van: "2026-12-01", tot: "2026-12-20" });
    expect(periode(null, "2026-12-01")).toEqual({ van: null, tot: "2026-12-01" });
  });

  it("grenzen in Nederlandse tijd, tot en met de laatste dag (ook over de zomertijd heen)", () => {
    const winter = periodeGrenzen("2026-12-01", "2026-12-31");
    expect(winter.gte?.toISOString()).toBe(new Date("2026-12-01T00:00:00+01:00").toISOString());
    expect(winter.lt?.toISOString()).toBe(new Date("2027-01-01T00:00:00+01:00").toISOString());
    const zomer = periodeGrenzen("2026-03-29", "2026-03-29");
    expect(zomer.gte?.toISOString()).toBe(new Date("2026-03-29T00:00:00+01:00").toISOString());
    expect(zomer.lt?.toISOString()).toBe(new Date("2026-03-30T00:00:00+02:00").toISOString());
    expect(periodeGrenzen(null, null)).toEqual({});
  });

  it("het adres van een tabblad houdt alleen de filters die aan staan", () => {
    expect(dienstenAdres("open", {})).toBe("/werkgever/diensten?tab=open");
    expect(dienstenAdres("gepland", { q: "bar & keuken", van: "2026-12-01", tot: null })).toBe("/werkgever/diensten?tab=gepland&q=bar+%26+keuken&van=2026-12-01");
  });
});
