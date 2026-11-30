import { describe, expect, it } from "vitest";
import { planSync, regelReden } from "@/lib/rooster/plan";
import type { Koppeling, RoosterDienst } from "@/lib/rooster/model";
import type { ExterneDienst } from "@/lib/rooster/types";

// Het beslisplan van een roostersynchronisatie (bouwopdracht §3.2 en §3.5): elk geval los, zonder database of netwerk.

const NU = new Date("2026-12-01T08:00:00+01:00");

const koppeling = (modus: Koppeling["modus"] = "handmatig"): Pick<Koppeling, "modus" | "vestigingen" | "functies" | "minUrenVoorAanvang"> => ({
  modus,
  vestigingen: { v1: "branch-1" },
  functies: { f1: { titel: "Bediening", uurtariefCents: 1800 } },
  minUrenVoorAanvang: 4,
});

function dienst(id: string, over: Partial<ExterneDienst> = {}): ExterneDienst {
  return {
    id,
    vestigingId: "v1",
    functieId: "f1",
    functieNaam: "Bediening",
    start: "2026-12-02T09:00:00+01:00",
    eind: "2026-12-02T17:00:00+01:00",
    pauzeMinuten: 30,
    omschrijving: null,
    aantal: 1,
    versie: "a",
    bron: {},
    ...over,
  };
}

function bekend(d: ExterneDienst, over: Partial<RoosterDienst> = {}): RoosterDienst {
  return {
    tenantId: "t1",
    provider: "shiftbase",
    externId: d.id,
    status: "open",
    dienst: d,
    shiftId: null,
    eerstGezien: NU.toISOString(),
    bijgewerkt: NU.toISOString(),
    werkers: [],
    conflict: null,
    handmatigGestopt: false,
    ...over,
  };
}

const plan = (p: Partial<Parameters<typeof planSync>[0]>) => planSync({ koppeling: koppeling(), bestaande: [], open: [], gevuldNu: new Map(), nu: NU, ...p });

describe("roosterplan: open diensten", () => {
  it("een nieuwe dienst wordt bewaard; handmatig niet doorgezet, automatisch wel als hij aan de regels voldoet", () => {
    expect(plan({ open: [dienst("d1")] })).toEqual([{ soort: "nieuw", dienst: dienst("d1"), doorzetten: false }]);
    expect(plan({ koppeling: koppeling("automatisch"), open: [dienst("d1")] })).toEqual([{ soort: "nieuw", dienst: dienst("d1"), doorzetten: true }]);
  });

  it("automatisch: niet doorzetten zonder koppeling van vestiging of functie, of te kort vóór aanvang", () => {
    const auto = koppeling("automatisch");
    expect(plan({ koppeling: auto, open: [dienst("d1", { vestigingId: "onbekend" })] })[0]).toMatchObject({ doorzetten: false });
    expect(plan({ koppeling: auto, open: [dienst("d1", { functieId: null })] })[0]).toMatchObject({ doorzetten: false });
    expect(plan({ koppeling: auto, open: [dienst("d1", { start: "2026-12-01T10:00:00+01:00", eind: "2026-12-01T14:00:00+01:00" })] })[0]).toMatchObject({ doorzetten: false });
  });

  it("dezelfde dienst twee keer zien geeft geen tweede klus", () => {
    const d = dienst("d1");
    expect(plan({ bestaande: [bekend(d, { status: "doorgezet", shiftId: "s1" })], open: [d] })).toEqual([]);
    expect(plan({ koppeling: koppeling("automatisch"), bestaande: [bekend(d, { status: "doorgezet", shiftId: "s1" })], open: [d] })).toEqual([]);
  });

  it("een gewijzigde open dienst wordt bijgewerkt; een doorgezette zonder werker past de klus aan", () => {
    const oud = dienst("d1");
    const nieuw = dienst("d1", { versie: "b", start: "2026-12-02T10:00:00+01:00" });
    expect(plan({ bestaande: [bekend(oud)], open: [nieuw] })).toEqual([{ soort: "bijwerken", externId: "d1", dienst: nieuw }]);
    expect(plan({ bestaande: [bekend(oud, { status: "doorgezet", shiftId: "s1" })], open: [nieuw] })).toEqual([{ soort: "klusAanpassen", externId: "d1", shiftId: "s1", dienst: nieuw }]);
  });

  it("een dienst met een aangenomen werker die in het rooster verandert: conflict, niet vanzelf annuleren", () => {
    const oud = dienst("d1");
    const nieuw = dienst("d1", { versie: "b", eind: "2026-12-02T18:00:00+01:00" });
    expect(plan({ bestaande: [bekend(oud, { status: "gevuld", shiftId: "s1" })], open: [nieuw] })).toEqual([{ soort: "conflict", externId: "d1", reden: "gewijzigd", dienst: nieuw }]);
  });

  it("een dienst met meer plekken die deels gevuld is (andere versie, zelfde tijden): geen conflict", () => {
    const oud = dienst("d1", { aantal: 3 });
    const nu = dienst("d1", { aantal: 2, versie: "b" });
    expect(plan({ bestaande: [bekend(oud, { status: "gevuld", shiftId: "s1" })], open: [nu] })).toEqual([]);
  });

  it("automatisch: een bewaarde open dienst die later aan de regels voldoet, wordt alsnog doorgezet", () => {
    const d = dienst("d1");
    expect(plan({ koppeling: koppeling("automatisch"), bestaande: [bekend(d)], open: [d] })).toEqual([{ soort: "doorzetten", externId: "d1" }]);
  });

  it("een dienst die de werkgever zelf stopte, gaat nooit vanzelf opnieuw", () => {
    const d = dienst("d1");
    expect(plan({ koppeling: koppeling("automatisch"), bestaande: [bekend(d, { status: "geannuleerd", handmatigGestopt: true })], open: [d] })).toEqual([]);
  });
});

describe("roosterplan: verdwenen diensten", () => {
  it("open → vervallen; doorgezet zonder werker → klus annuleren", () => {
    const d = dienst("d1");
    expect(plan({ bestaande: [bekend(d)] })).toEqual([{ soort: "vervallen", externId: "d1" }]);
    expect(plan({ bestaande: [bekend(d, { status: "doorgezet", shiftId: "s1" })] })).toEqual([{ soort: "klusAnnuleren", externId: "d1", shiftId: "s1" }]);
  });

  it("gevuld: niet meer open is normaal; verwijderd of andere tijden is een conflict; niets weten is niets doen", () => {
    const d = dienst("d1");
    const gevuld = bekend(d, { status: "gevuld", shiftId: "s1" });
    expect(plan({ bestaande: [gevuld] })).toEqual([]);
    expect(plan({ bestaande: [gevuld], gevuldNu: new Map([["d1", null]]) })).toEqual([{ soort: "conflict", externId: "d1", reden: "verwijderd", dienst: null }]);
    // alleen een andere versie (er staat nu iemand op) is geen conflict
    expect(plan({ bestaande: [gevuld], gevuldNu: new Map([["d1", dienst("d1", { versie: "z" })]]) })).toEqual([]);
    const verschoven = dienst("d1", { versie: "z", start: "2026-12-02T11:00:00+01:00" });
    expect(plan({ bestaande: [gevuld], gevuldNu: new Map([["d1", verschoven]]) })).toEqual([{ soort: "conflict", externId: "d1", reden: "gewijzigd", dienst: verschoven }]);
  });

  it("een werker die nog niet in het rooster staat, wordt opnieuw geprobeerd", () => {
    const d = dienst("d1");
    const w = { freelancerId: "f1", naam: "Sam", plek: null, teSchrijven: true, urenTeruggeschreven: false, vrij: false };
    expect(plan({ bestaande: [bekend(d, { status: "gevuld", shiftId: "s1", werkers: [w] })] })).toEqual([{ soort: "werkerSchrijven", externId: "d1" }]);
  });
});

describe("roosterplan: de regels", () => {
  it("geeft de reden waarom een dienst (nog) geen klus kan worden", () => {
    const k = koppeling();
    expect(regelReden(k, dienst("d1"), NU, true)).toBeNull();
    expect(regelReden(k, dienst("d1", { vestigingId: "x" }), NU, false)).toBe("geen-vestiging");
    expect(regelReden(k, dienst("d1", { functieId: "x" }), NU, false)).toBe("geen-functie");
    expect(regelReden(k, dienst("d1", { start: "2026-12-01T07:00:00+01:00" }), NU, false)).toBe("voorbij");
    expect(regelReden(k, dienst("d1", { start: "2026-12-01T10:00:00+01:00" }), NU, true)).toBe("te-laat");
    // handmatig mag een dienst die snel begint wél (de werkgever kiest zelf)
    expect(regelReden(k, dienst("d1", { start: "2026-12-01T10:00:00+01:00" }), NU, false)).toBeNull();
  });
});
