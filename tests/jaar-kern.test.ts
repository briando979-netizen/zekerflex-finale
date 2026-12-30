import { describe, expect, it } from "vitest";
import {
  JAAR_BETAAL_DAGEN,
  JAAR_KAART_VANAF_DAG,
  jaarCijfers,
  jaarKaartZichtbaar,
  jaarVoorKaart,
  leegJaar,
  leesJaar,
  type JaarRij,
} from "@/lib/worker/jaar-kern";

// "Jouw jaar" (lib/worker/jaar-kern.ts): de rekenkern van het jaaroverzicht in dia's. Elke datum heeft een zone en niets
// hangt af van de echte klok; dagen, weekdagen en maanden zijn Amsterdamse kalenderdagen (de controle draait in UTC).

function rij(start: string, over: Partial<JaarRij> = {}): JaarRij {
  return {
    start: new Date(start),
    minuten: 240,
    tariefCents: 1500,
    opdrachtgever: "t1",
    functie: "Bediening",
    goedgekeurdOp: null,
    uitbetaaldOp: null,
    ...over,
  };
}

describe("langste reeks", () => {
  it("telt kalenderdagen achter elkaar; twee diensten op één dag tellen één keer", () => {
    const c = jaarCijfers(
      [
        rij("2026-03-02T09:00:00+01:00"),
        rij("2026-03-03T09:00:00+01:00"),
        rij("2026-03-03T18:00:00+01:00"),
        rij("2026-03-04T09:00:00+01:00"),
        rij("2026-03-06T09:00:00+01:00"),
        rij("2026-03-10T09:00:00+01:00"),
        rij("2026-03-11T09:00:00+01:00"),
      ],
      2026,
    );
    expect(c.langsteReeks).toBe(3);
    expect(c.klussen).toBe(7);
  });

  it("loopt door over de omschakeling naar zomertijd (29 maart 2026, een dag van 23 uur)", () => {
    const c = jaarCijfers(
      [rij("2026-03-27T22:00:00+01:00"), rij("2026-03-28T22:00:00+01:00"), rij("2026-03-29T22:00:00+02:00"), rij("2026-03-30T22:00:00+02:00")],
      2026,
    );
    expect(c.langsteReeks).toBe(4);
  });

  it("een dienst om half één 's nachts hoort bij de Amsterdamse dag, niet bij de UTC-dag", () => {
    // 2 maart 23:30 UTC is 3 maart 00:30 in Amsterdam: dat sluit aan op 4 maart, niet op 2 maart
    const c = jaarCijfers([rij("2026-03-02T23:30:00Z"), rij("2026-03-04T10:00:00+01:00")], 2026);
    expect(c.langsteReeks).toBe(2);
  });
});

describe("favoriete weekdag", () => {
  it("is de dag met de meeste diensten (0 = zondag … 6 = zaterdag)", () => {
    const c = jaarCijfers(
      [
        rij("2026-03-07T10:00:00+01:00"),
        rij("2026-03-14T10:00:00+01:00"),
        rij("2026-03-21T10:00:00+01:00"),
        rij("2026-03-02T10:00:00+01:00", { minuten: 600 }),
        rij("2026-03-09T10:00:00+01:00", { minuten: 600 }),
      ],
      2026,
    );
    expect(c.favorieteWeekdag).toBe(6);
  });

  it("bij evenveel diensten wint de dag met de meeste minuten, daarna de eerste van de week", () => {
    expect(jaarCijfers([rij("2026-03-03T10:00:00+01:00", { minuten: 300 }), rij("2026-03-05T10:00:00+01:00", { minuten: 480 })], 2026).favorieteWeekdag).toBe(4);
    expect(jaarCijfers([rij("2026-03-08T10:00:00+01:00"), rij("2026-03-02T10:00:00+01:00")], 2026).favorieteWeekdag).toBe(1);
  });

  it("volgt de Amsterdamse dag: zaterdag 23:30 UTC is zondag in Amsterdam", () => {
    expect(jaarCijfers([rij("2026-03-07T23:30:00Z")], 2026).favorieteWeekdag).toBe(0);
  });
});

describe("topmaand, geld en tarief", () => {
  it("de topmaand heeft de meeste gewerkte minuten; bij gelijkspel de vroegste", () => {
    const c = jaarCijfers(
      [
        rij("2026-03-02T09:00:00+01:00", { minuten: 240 }),
        rij("2026-03-03T09:00:00+01:00", { minuten: 240 }),
        rij("2026-07-06T09:00:00+02:00", { minuten: 600 }),
      ],
      2026,
    );
    expect(c.topMaand).toBe(7);
    expect(jaarCijfers([rij("2026-09-01T09:00:00+02:00"), rij("2026-04-01T09:00:00+02:00")], 2026).topMaand).toBe(4);
  });

  it("verdiend is minuten × tarief per dienst; het gemiddelde tarief is gewogen naar de minuten", () => {
    const c = jaarCijfers(
      [
        rij("2026-05-04T09:00:00+02:00", { minuten: 120, tariefCents: 1500, opdrachtgever: "a" }),
        rij("2026-05-05T09:00:00+02:00", { minuten: 60, tariefCents: 2100, opdrachtgever: "b" }),
        rij("2026-05-06T09:00:00+02:00", { minuten: 90, tariefCents: 1500, opdrachtgever: "a" }),
      ],
      2026,
    );
    expect(c.verdiendCents).toBe(3000 + 2100 + 2250);
    expect(c.gemiddeldTariefCents).toBe(Math.round((120 * 1500 + 60 * 2100 + 90 * 1500) / 270));
    expect(c.minuten).toBe(270);
    expect(c.uren).toBe(4.5);
    expect(c.opdrachtgevers).toBe(2);
  });
});

describe("betaling", () => {
  it("telt het deel van de uitbetaalde uren dat binnen drie dagen na goedkeuring binnen was", () => {
    const goed = new Date("2026-06-01T12:00:00+02:00");
    const c = jaarCijfers(
      [
        rij("2026-05-30T09:00:00+02:00", { minuten: 60, goedgekeurdOp: goed, uitbetaaldOp: new Date("2026-06-03T12:00:00+02:00") }),
        rij("2026-05-31T09:00:00+02:00", { minuten: 120, goedgekeurdOp: goed, uitbetaaldOp: new Date("2026-06-06T12:00:00+02:00") }),
        rij("2026-06-01T09:00:00+02:00", { minuten: 300, goedgekeurdOp: goed, uitbetaaldOp: null }),
      ],
      2026,
    );
    expect(JAAR_BETAAL_DAGEN).toBe(3);
    expect(c.betaling).toEqual({ procent: 33, dagen: 3 });
  });

  it("zonder uitbetaalde uren is er geen betaalcijfer (de dia valt weg)", () => {
    expect(jaarCijfers([rij("2026-05-30T09:00:00+02:00", { goedgekeurdOp: new Date("2026-06-01T12:00:00+02:00") })], 2026).betaling).toBeNull();
  });
});

describe("gewerkte dagen en meest gevraagde functie", () => {
  it("telt verschillende Amsterdamse kalenderdagen; twee diensten op één dag is één dag", () => {
    const c = jaarCijfers(
      [
        rij("2026-03-02T09:00:00+01:00"),
        rij("2026-03-02T17:00:00+01:00"),
        rij("2026-03-02T23:30:00Z"), // in Amsterdam al 3 maart
        rij("2026-06-10T09:00:00+02:00"),
      ],
      2026,
    );
    expect(c.gewerkteDagen).toBe(3);
  });

  it("de functie met de meeste klussen; hoofdletters en spaties maken geen andere functie", () => {
    const c = jaarCijfers(
      [
        rij("2026-03-02T09:00:00+01:00", { functie: "Bediening" }),
        rij("2026-03-03T09:00:00+01:00", { functie: "  bediening " }),
        rij("2026-03-04T09:00:00+01:00", { functie: "Orderpicker", minuten: 600 }),
      ],
      2026,
    );
    expect(c.topFunctie).toEqual({ naam: "Bediening", klussen: 2 });
  });

  it("gelijk aantal klussen: de meeste minuten wint, daarna het alfabet", () => {
    const meerMinuten = jaarCijfers(
      [rij("2026-03-02T09:00:00+01:00", { functie: "Bediening" }), rij("2026-03-03T09:00:00+01:00", { functie: "Orderpicker", minuten: 480 })],
      2026,
    );
    expect(meerMinuten.topFunctie).toEqual({ naam: "Orderpicker", klussen: 1 });
    const gelijk = jaarCijfers(
      [rij("2026-03-02T09:00:00+01:00", { functie: "Schoonmaak" }), rij("2026-03-03T09:00:00+01:00", { functie: "Afwas" })],
      2026,
    );
    expect(gelijk.topFunctie).toEqual({ naam: "Afwas", klussen: 1 });
  });

  it("zonder functienaam of zonder minuten telt een dienst niet mee voor de functie", () => {
    expect(jaarCijfers([rij("2026-03-02T09:00:00+01:00", { functie: "   " })], 2026).topFunctie).toBeNull();
    const c = jaarCijfers(
      [rij("2026-03-02T09:00:00+01:00", { functie: "Bar", minuten: 0 }), rij("2026-03-03T09:00:00+01:00", { functie: "Keuken" })],
      2026,
    );
    expect(c.topFunctie).toEqual({ naam: "Keuken", klussen: 1 });
  });
});

describe("leeg jaar", () => {
  it("zonder rijen, of alleen rijen zonder minuten of uit een ander jaar: nullen en de korte versie", () => {
    for (const rijen of [[], [rij("2026-04-01T09:00:00+02:00", { minuten: 0 })], [rij("2025-06-01T09:00:00+02:00")]]) {
      const c = jaarCijfers(rijen, 2026);
      expect(c).toEqual({
        jaar: 2026,
        klussen: 0,
        opdrachtgevers: 0,
        minuten: 0,
        uren: 0,
        verdiendCents: 0,
        favorieteWeekdag: null,
        topMaand: null,
        langsteReeks: 0,
        gewerkteDagen: 0,
        topFunctie: null,
        gemiddeldTariefCents: null,
        betaling: null,
      });
      expect(leegJaar(c)).toBe(true);
    }
    expect(leegJaar(jaarCijfers([rij("2026-04-01T09:00:00+02:00")], 2026))).toBe(false);
  });
});

describe("jaargrens in Amsterdamse tijd", () => {
  it("oudjaarsnacht na middernacht hoort bij het nieuwe jaar, ook al is het in UTC nog het oude", () => {
    const nacht = rij("2026-01-01T00:30:00+01:00");
    expect(jaarCijfers([nacht], 2025).klussen).toBe(0);
    const c = jaarCijfers([nacht], 2026);
    expect(c.klussen).toBe(1);
    expect(c.topMaand).toBe(1);
    expect(c.favorieteWeekdag).toBe(4);
  });

  it("oudjaarsavond 23:30 hoort bij het oude jaar; 23:30 UTC is in Amsterdam al het nieuwe jaar", () => {
    const laat = rij("2026-12-31T23:30:00+01:00");
    expect(jaarCijfers([laat], 2026).topMaand).toBe(12);
    expect(jaarCijfers([laat], 2027).klussen).toBe(0);
    expect(jaarCijfers([rij("2026-12-31T23:30:00Z")], 2026).klussen).toBe(0);
  });
});

describe("de kaart en ?jaar=", () => {
  it("elk jaar van 15 t/m 31 december, op de Amsterdamse klok; op 1 januari weg", () => {
    expect(JAAR_KAART_VANAF_DAG).toBe(15);
    expect(jaarKaartZichtbaar(new Date("2026-12-14T23:59:00+01:00"))).toBe(false);
    expect(jaarKaartZichtbaar(new Date("2026-12-15T00:00:00+01:00"))).toBe(true);
    expect(jaarKaartZichtbaar(new Date("2026-12-14T23:30:00Z"))).toBe(true); // in Amsterdam al 15 december
    expect(jaarKaartZichtbaar(new Date("2026-12-31T23:59:00+01:00"))).toBe(true);
    expect(jaarKaartZichtbaar(new Date("2027-01-01T00:00:00+01:00"))).toBe(false);
    expect(jaarKaartZichtbaar(new Date("2026-12-31T23:30:00Z"))).toBe(false); // in Amsterdam al 1 januari
    expect(jaarKaartZichtbaar(new Date("2027-01-15T12:00:00+01:00"))).toBe(false);
    expect(jaarKaartZichtbaar(new Date("2026-12-01T12:00:00+01:00"))).toBe(false);
    expect(jaarKaartZichtbaar(new Date("2026-07-15T12:00:00+02:00"))).toBe(false);
    // en het volgende jaar vanzelf weer
    expect(jaarKaartZichtbaar(new Date("2027-12-20T12:00:00+01:00"))).toBe(true);
    expect(jaarVoorKaart(new Date("2027-12-20T12:00:00+01:00"))).toBe(2027);
  });

  it("in december het lopende jaar, in januari het jaar dat net voorbij is", () => {
    expect(jaarVoorKaart(new Date("2026-12-09T12:00:00+01:00"))).toBe(2026);
    expect(jaarVoorKaart(new Date("2027-01-15T12:00:00+01:00"))).toBe(2026);
    expect(jaarVoorKaart(new Date("2026-12-31T23:30:00Z"))).toBe(2026);
    expect(jaarVoorKaart(new Date("2027-02-01T00:00:00+01:00"))).toBe(2027);
  });

  it("?jaar= alleen met vier cijfers, niet vóór 2020 en niet in de toekomst", () => {
    const nu = new Date("2026-12-09T12:00:00+01:00");
    expect(leesJaar("2025", nu)).toBe(2025);
    expect(leesJaar(["2024", "2025"], nu)).toBe(2024);
    expect(leesJaar("2027", nu)).toBeNull();
    expect(leesJaar("2019", nu)).toBeNull();
    expect(leesJaar("26", nu)).toBeNull();
    expect(leesJaar("2026abc", nu)).toBeNull();
    expect(leesJaar(undefined, nu)).toBeNull();
  });
});
