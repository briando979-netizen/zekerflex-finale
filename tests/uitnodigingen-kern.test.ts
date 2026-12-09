import { describe, expect, it } from "vitest";
import {
  DAGPLAFOND,
  MAX_VERWIJZINGEN,
  UITNODIGINGEN_URL,
  binnenPlafond,
  doelStatus,
  isUitnodiging,
  isVeiligId,
  kiezerStand,
  klusBeschikbaar,
  klusVoorbij,
  leesPlafond,
  leesVerwijzingen,
  magUitnodigen,
  plafondNa,
  telVandaag,
  toonBijWerker,
  voegVerwijzingToe,
  volgendeStatus,
  type KlusStand,
  type Uitnodiging,
  type UitnodigingStatus,
} from "@/lib/uitnodigingen/kern";

// Persoonlijke uitnodigingen voor een klus (9 dec 2026): de pure regels uit lib/uitnodigingen/kern.ts. Een vaste klok, geen
// opslag en geen database.

const NU = new Date("2026-12-09T10:00:00.000Z");
const MORGEN = new Date("2026-12-10T08:00:00.000Z");
const GISTER = new Date("2026-12-08T08:00:00.000Z");

const klus = (over: Partial<KlusStand> = {}): KlusStand => ({ status: "OPEN", startsAt: MORGEN, positions: 2, bezet: 0, ...over });

const uitnodiging = (over: Partial<Uitnodiging> = {}): Uitnodiging => ({
  id: "u_1",
  shiftId: "s_1",
  tenantId: "t_1",
  werkerUserId: "w_1",
  doorUserId: "b_1",
  op: NU.toISOString(),
  status: "open",
  ...over,
});

describe("dubbele uitnodiging: hooguit één open uitnodiging per klus en werker", () => {
  it("nog niets: een nieuwe uitnodiging", () => {
    expect(magUitnodigen(null)).toEqual({ soort: "nieuw" });
  });

  it("er staat al een open uitnodiging: geweigerd", () => {
    expect(magUitnodigen({ status: "open" })).toEqual({ soort: "geweigerd", reden: "al-open" });
  });

  it("de werker bedankte of reageerde al: geen tweede seintje voor dezelfde klus", () => {
    expect(magUitnodigen({ status: "afgewezen" })).toEqual({ soort: "geweigerd", reden: "afgewezen" });
    expect(magUitnodigen({ status: "gereageerd" })).toEqual({ soort: "geweigerd", reden: "gereageerd" });
  });

  it("na een eigen intrekking mag het bedrijf opnieuw uitnodigen", () => {
    expect(magUitnodigen({ status: "ingetrokken" })).toEqual({ soort: "opnieuw", vorige: "ingetrokken" });
  });
});

describe("statusovergangen", () => {
  it("elke actie heeft haar eigen eindstatus", () => {
    expect(doelStatus("reageren")).toBe("gereageerd");
    expect(doelStatus("afwijzen")).toBe("afgewezen");
    expect(doelStatus("intrekken")).toBe("ingetrokken");
  });

  it("alleen een open uitnodiging verandert nog", () => {
    expect(volgendeStatus("open", "reageren")).toBe("gereageerd");
    expect(volgendeStatus("open", "afwijzen")).toBe("afgewezen");
    expect(volgendeStatus("open", "intrekken")).toBe("ingetrokken");
    const dicht: UitnodigingStatus[] = ["gereageerd", "afgewezen", "ingetrokken"];
    for (const s of dicht) {
      expect(volgendeStatus(s, "reageren"), s).toBeNull();
      expect(volgendeStatus(s, "afwijzen"), s).toBeNull();
      expect(volgendeStatus(s, "intrekken"), s).toBeNull();
    }
  });
});

describe("verlopen, volle of gesloten klus", () => {
  it("beschikbaar: open, nog niet begonnen en met een vrije plek", () => {
    expect(klusBeschikbaar(klus(), NU)).toBe(true);
    expect(klusBeschikbaar(klus({ status: "MATCHING" }), NU)).toBe(true);
    expect(klusBeschikbaar(klus({ status: "PARTIALLY_FILLED", bezet: 1 }), NU)).toBe(true);
  });

  it("niet beschikbaar: al begonnen, vol of niet meer open", () => {
    expect(klusBeschikbaar(klus({ startsAt: GISTER }), NU)).toBe(false);
    expect(klusBeschikbaar(klus({ startsAt: NU }), NU)).toBe(false);
    expect(klusBeschikbaar(klus({ bezet: 2 }), NU)).toBe(false);
    for (const status of ["FILLED", "CANCELLED", "COMPLETED", "IN_PROGRESS", "DRAFT"]) {
      expect(klusBeschikbaar(klus({ status }), NU), status).toBe(false);
    }
  });

  it("voorbij (mag uit de opslag): weg, geannuleerd, afgerond of begonnen; een volle klus niet (er kan weer plek komen)", () => {
    expect(klusVoorbij(null, NU)).toBe(true);
    expect(klusVoorbij(klus({ status: "CANCELLED" }), NU)).toBe(true);
    expect(klusVoorbij(klus({ status: "COMPLETED" }), NU)).toBe(true);
    expect(klusVoorbij(klus({ startsAt: GISTER }), NU)).toBe(true);
    expect(klusVoorbij(klus({ status: "FILLED", bezet: 2 }), NU)).toBe(false);
    expect(klusVoorbij(klus(), NU)).toBe(false);
  });

  it("de werker ziet alleen een open uitnodiging bij een beschikbare klus waarop hij nog niet reageerde", () => {
    expect(toonBijWerker(uitnodiging(), klus(), NU, false)).toBe(true);
    expect(toonBijWerker(uitnodiging(), klus({ startsAt: GISTER }), NU, false)).toBe(false);
    expect(toonBijWerker(uitnodiging(), klus({ bezet: 2 }), NU, false)).toBe(false);
    expect(toonBijWerker(uitnodiging(), klus({ status: "CANCELLED" }), NU, false)).toBe(false);
    expect(toonBijWerker(uitnodiging(), null, NU, false)).toBe(false);
    expect(toonBijWerker(uitnodiging(), klus(), NU, true)).toBe(false);
    expect(toonBijWerker(uitnodiging({ status: "afgewezen" }), klus(), NU, false)).toBe(false);
    expect(toonBijWerker(uitnodiging({ status: "ingetrokken" }), klus(), NU, false)).toBe(false);
  });
});

describe("dagplafond per bedrijf", () => {
  it("telt alleen vandaag (Nederlandse dag); een teller van gisteren telt niet", () => {
    expect(telVandaag(null, "2026-12-09")).toBe(0);
    expect(telVandaag({ dag: "2026-12-09", n: 7 }, "2026-12-09")).toBe(7);
    expect(telVandaag({ dag: "2026-12-08", n: 49 }, "2026-12-09")).toBe(0);
    expect(telVandaag({ dag: "2026-12-09", n: -3 }, "2026-12-09")).toBe(0);
  });

  it("tot het plafond mag er een bij, daarna niet meer; de volgende dag weer wel", () => {
    expect(DAGPLAFOND).toBe(50);
    expect(binnenPlafond(null, "2026-12-09")).toBe(true);
    expect(binnenPlafond({ dag: "2026-12-09", n: DAGPLAFOND - 1 }, "2026-12-09")).toBe(true);
    expect(binnenPlafond({ dag: "2026-12-09", n: DAGPLAFOND }, "2026-12-09")).toBe(false);
    expect(binnenPlafond({ dag: "2026-12-08", n: DAGPLAFOND }, "2026-12-09")).toBe(true);
    expect(binnenPlafond({ dag: "2026-12-09", n: 2 }, "2026-12-09", 2)).toBe(false);
  });

  it("de teller loopt op, en begint op een nieuwe dag opnieuw", () => {
    expect(plafondNa(null, "2026-12-09")).toEqual({ dag: "2026-12-09", n: 1 });
    expect(plafondNa({ dag: "2026-12-09", n: 4 }, "2026-12-09")).toEqual({ dag: "2026-12-09", n: 5 });
    expect(plafondNa({ dag: "2026-12-08", n: 50 }, "2026-12-09")).toEqual({ dag: "2026-12-09", n: 1 });
  });

  it("een kapotte teller uit de opslag telt als geen teller", () => {
    expect(leesPlafond(null)).toBeNull();
    expect(leesPlafond({ dag: "2026-12-09" })).toBeNull();
    expect(leesPlafond({ dag: "2026-12-09", n: "3" })).toBeNull();
    expect(leesPlafond({ dag: "2026-12-09", n: Number.NaN })).toBeNull();
    expect(leesPlafond({ dag: "2026-12-09", n: 3 })).toEqual({ dag: "2026-12-09", n: 3 });
  });
});

describe("de lijst per werker", () => {
  it("één regel per klus (de nieuwste wint), nieuwste eerst, en nooit langer dan het maximum", () => {
    const lijst = voegVerwijzingToe([{ id: "a", shiftId: "s1" }, { id: "b", shiftId: "s2" }], { id: "c", shiftId: "s1" });
    expect(lijst).toEqual([{ id: "c", shiftId: "s1" }, { id: "b", shiftId: "s2" }]);
    const vol = Array.from({ length: MAX_VERWIJZINGEN }, (_, i) => ({ id: `u${i}`, shiftId: `s${i}` }));
    const na = voegVerwijzingToe(vol, { id: "nieuw", shiftId: "s-nieuw" });
    expect(na).toHaveLength(MAX_VERWIJZINGEN);
    expect(na[0]).toEqual({ id: "nieuw", shiftId: "s-nieuw" });
  });

  it("leest alleen geldige regels uit de opslag", () => {
    expect(leesVerwijzingen(null)).toEqual([]);
    expect(leesVerwijzingen({ id: "a", shiftId: "s1" })).toEqual([]);
    expect(leesVerwijzingen([{ id: "a", shiftId: "s1" }, { id: "b" }, null, { id: "c:d", shiftId: "s2" }])).toEqual([{ id: "a", shiftId: "s1" }]);
  });
});

describe("records en id's", () => {
  it("een record telt alleen als alle velden kloppen", () => {
    expect(isUitnodiging(uitnodiging())).toBe(true);
    expect(isUitnodiging({ ...uitnodiging(), status: "verlopen" })).toBe(false);
    expect(isUitnodiging({ ...uitnodiging(), shiftId: "s:1" })).toBe(false);
    expect(isUitnodiging(null)).toBe(false);
  });

  it("een id in een sleutel: alleen letters, cijfers, - en _", () => {
    expect(isVeiligId("cm1abc_DEF-2")).toBe(true);
    for (const fout of ["", "a:b", "a/b", "a b", "x".repeat(65), 12]) expect(isVeiligId(fout), String(fout)).toBe(false);
  });

  it("de push en de werker gaan naar Mijn klussen, tabblad Uitnodigingen", () => {
    expect(UITNODIGINGEN_URL).toBe("/dashboard/diensten?tab=uitnodigingen");
  });
});

describe("de kiezer van het bedrijf", () => {
  it("toont per klus de stand voor deze werker", () => {
    expect(kiezerStand({ ingepland: false, alleenGroepZonderWerker: false, uitnodiging: null })).toBe("kan");
    expect(kiezerStand({ ingepland: false, alleenGroepZonderWerker: false, uitnodiging: "ingetrokken" })).toBe("kan");
    expect(kiezerStand({ ingepland: false, alleenGroepZonderWerker: false, uitnodiging: "open" })).toBe("open");
    expect(kiezerStand({ ingepland: false, alleenGroepZonderWerker: false, uitnodiging: "gereageerd" })).toBe("gereageerd");
    expect(kiezerStand({ ingepland: false, alleenGroepZonderWerker: false, uitnodiging: "afgewezen" })).toBe("afgewezen");
    expect(kiezerStand({ ingepland: true, alleenGroepZonderWerker: false, uitnodiging: "open" })).toBe("ingepland");
    expect(kiezerStand({ ingepland: false, alleenGroepZonderWerker: true, uitnodiging: null })).toBe("alleenGroep");
  });
});
