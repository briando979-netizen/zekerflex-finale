import { describe, expect, it } from "vitest";
import { leadControle, leesBedrijven, type PartnerBedrijf } from "@/lib/sales-partners/model";
import { PARTNER_TEKSTEN } from "@/lib/sales-partners/teksten";

// De uitnodiging per mail en de controle "klopt alles?" in het verkopersdashboard (12 dec 2026, eigenaar: "de status van de
// gemaakte lead en of alles klopt"). De rekenregels van € 30 per lead staan in tests/sales-lead-30.test.ts.

const bedrijf = (extra: Partial<PartnerBedrijf> = {}): PartnerBedrijf => ({
  id: "b1",
  bedrijfsnaam: "Bakkerij De Korst",
  kvk: "12345678",
  contactnaam: "Anna",
  email: "anna@korst.test",
  telefoon: "0612345678",
  model: "C",
  aangemaaktOp: "2026-12-01T10:00:00+01:00",
  uitgenodigdOp: null,
  tenantId: "t1",
  tenantNaam: "De Korst",
  gekoppeldOp: "2026-12-02T10:00:00+01:00",
  afgewezenOp: null,
  afwijsReden: null,
  ...extra,
});

describe("klopt alles? (de controle per lead voor de verkoper)", () => {
  const leeg = { status: "geregistreerd" as const, minuten: 0 };
  it("een complete lead zonder account mist alleen de uitnodiging en de aanmelding", () => {
    expect(leadControle(bedrijf({ tenantId: null }), leeg)).toEqual(["uitnodiging", "aangemeld"]);
    expect(leadControle(bedrijf({ tenantId: null, uitgenodigdOp: "2026-12-12T13:00:00Z" }), leeg)).toEqual(["aangemeld"]);
  });
  it("wijst ontbrekende of foute gegevens aan, in de volgorde van de fases", () => {
    expect(leadControle(bedrijf({ tenantId: null, contactnaam: " ", telefoon: "12", email: "geen", kvk: null }), leeg)).toEqual([
      "contact",
      "telefoon",
      "email",
      "kvk",
      "uitnodiging",
      "aangemeld",
    ]);
  });
  it("gekoppeld: alleen de 8 uur staat nog open, daarna klopt alles; oude modellen A en B hebben geen urenpunt", () => {
    expect(leadControle(bedrijf(), { status: "aangemeld", minuten: 0 })).toEqual(["uren"]);
    expect(leadControle(bedrijf(), { status: "actief", minuten: 479 })).toEqual(["uren"]);
    expect(leadControle(bedrijf(), { status: "actief", minuten: 480 })).toEqual([]);
    expect(leadControle(bedrijf({ model: "A" }), { status: "aangemeld", minuten: 0 })).toEqual([]);
  });
  it("afgewezen: alleen de gegevens, niet de stappen", () => {
    expect(leadControle(bedrijf({ afgewezenOp: "2026-12-01T10:00:00Z", tenantId: null }), { status: "afgewezen", minuten: 0 })).toEqual([]);
  });
  it("elk punt heeft een tekst in het Nederlands en het Engels", () => {
    for (const taal of ["nl", "en"] as const) {
      const punt = PARTNER_TEKSTEN[taal].uitnodiging.punt;
      for (const k of ["contact", "telefoon", "email", "kvk", "uitnodiging", "aangemeld", "uren"] as const) expect(punt[k].length).toBeGreaterThan(3);
    }
  });
});

describe("de uitnodigingsdatum in de opslag", () => {
  it("leest uitgenodigdOp en laat hem leeg voor oude registraties", () => {
    const lijst = leesBedrijven({ bedrijven: [bedrijf({ uitgenodigdOp: "2026-12-12T13:00:00Z" }), { ...bedrijf({ id: "b2" }), uitgenodigdOp: undefined }] });
    expect(lijst.map((b) => b.uitgenodigdOp)).toEqual(["2026-12-12T13:00:00Z", null]);
  });
});

describe("de verkoopgids belooft geen gratis maand", () => {
  it("pitch, uitleg en regels noemen nergens een gratis eerste maand als belofte", () => {
    for (const taal of ["nl", "en"] as const) {
      const g = PARTNER_TEKSTEN[taal].gids;
      const tekst = [g.pitch, ...g.wat.slice(0, 1), ...g.fases.map((f) => f.tekst)].join(" ");
      expect(tekst).not.toMatch(/eerste maand geen platformkosten|first month free|no platform fee in the first month/i);
      expect(g.fases).toHaveLength(4);
      expect(g.pitch).toContain("{naam}");
    }
  });
});
