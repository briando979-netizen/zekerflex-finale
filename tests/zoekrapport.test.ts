import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  bepaalBereik, bewegers, csvCel, csvVan, dagVoor, dagenTussen, kansen, kort, landNaam, leesPeriode, maakRapport, perDag,
  plekVak, plekVerdeling, plekWinst, plusDagen, procent, telOp, totaalVan, voegSamen, zoekBezoeken, type Rij,
} from "@/lib/seo/zoekrapport";

// Beheer → Zoekprestaties: de rekenregels (lib/seo/zoekrapport.ts).

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-29T23:30:00Z")); // in Nederland al 30 december
});
afterEach(() => vi.useRealTimers());

const r = (sleutel: string, weergaven: number, kliks: number, plek: number | null): Rij => ({ sleutel, weergaven, kliks, plek });

describe("perioden", () => {
  it("rekent in Nederlandse kalenderdagen", () => {
    expect(dagVoor(new Date(), 0)).toBe("2026-12-30");
    expect(dagVoor(new Date(), 3)).toBe("2026-12-27");
  });

  it("de vorige periode is even lang en sluit precies aan", () => {
    const b = bepaalBereik(28, "2026-12-26");
    expect(b).toMatchObject({ start: "2026-11-29", eind: "2026-12-26", vorigeStart: "2026-11-01", vorigeEind: "2026-11-28", vergelijkbaar: true });
    expect(dagenTussen(b.start, b.eind)).toHaveLength(28);
    expect(dagenTussen(b.vorigeStart, b.vorigeEind)).toHaveLength(28);
  });

  it("12 maanden is bij 16 maanden bewaren niet te vergelijken", () => {
    expect(bepaalBereik(365, "2026-12-26", 486).vergelijkbaar).toBe(false);
    expect(bepaalBereik(90, "2026-12-26", 185).vergelijkbaar).toBe(true);
  });

  it("leest de periode uit het adres, met 28 als standaard", () => {
    expect(leesPeriode("7")).toBe(7);
    expect(leesPeriode("365")).toBe(365);
    expect(leesPeriode("30")).toBe(28);
    expect(leesPeriode(undefined)).toBe(28);
    expect(plusDagen("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("optellen en vergelijken", () => {
  it("de gemiddelde plek weegt mee naar weergaven", () => {
    expect(totaalVan([r("a", 90, 9, 2), r("b", 10, 1, 12)])).toEqual({ weergaven: 100, kliks: 10, ctr: 0.1, plek: 3 });
    expect(totaalVan([])).toEqual({ weergaven: 0, kliks: 0, ctr: null, plek: null });
  });

  it("van 12,4 naar 9,1 is een stijging", () => {
    expect(plekWinst(9.1, 12.4)).toBe(3.3);
    expect(plekWinst(12.4, 9.1)).toBe(-3.3);
    expect(plekWinst(null, 3)).toBeNull();
    expect(procent(150, 100)).toBe(50);
    expect(procent(5, 0)).toBeNull();
  });

  it("zet nu en vorige naast elkaar, met nieuw en verdwenen", () => {
    const uit = voegSamen([r("blijft", 50, 2, 9.1), r("nieuw", 20, 0, 30)], [r("blijft", 30, 1, 12.4), r("weg", 40, 0, 5)]);
    expect(uit.map((x) => x.sleutel)).toEqual(["blijft", "nieuw", "weg"]);
    expect(uit[0]).toMatchObject({ dWeergaven: 20, dPlek: 3.3, nieuw: false, verdwenen: false });
    expect(uit[1]).toMatchObject({ nieuw: true, dPlek: null, dWeergaven: 20 });
    expect(uit[2]).toMatchObject({ verdwenen: true, weergaven: 0, dWeergaven: -40 });
    expect(kort(uit, 1, 5).map((x) => x.sleutel)).toEqual(["blijft", "weg"]);
  });

  it("verdeelt over de plekvakken, afgerond op hele plekken", () => {
    expect([1, 3.4, 3.6, 10.4, 10.6, 20, 50, 51, null].map(plekVak)).toEqual(["1-3", "1-3", "4-10", "4-10", "11-20", "11-20", "21-50", "51+", null]);
    const v = plekVerdeling(voegSamen([r("a", 10, 0, 2), r("b", 10, 0, 15)], [r("a", 10, 0, 8), r("c", 10, 0, 70)]));
    expect(v.map((x) => [x.id, x.nu, x.vorige])).toEqual([["1-3", 1, 0], ["4-10", 0, 1], ["11-20", 1, 0], ["21-50", 0, 0], ["51+", 0, 1]]);
  });

  it("stijgers en dalers alleen met genoeg weergaven", () => {
    const lijst = voegSamen(
      [r("op", 40, 0, 5), r("neer", 40, 0, 20), r("ruis", 2, 0, 1), r("meer", 100, 0, 8)],
      [r("op", 40, 0, 11), r("neer", 40, 0, 9), r("ruis", 2, 0, 90), r("meer", 10, 0, 8), r("weg", 30, 0, 4)],
    );
    const b = bewegers(lijst, 10);
    expect(b.plekOmhoog.map((x) => x.sleutel)).toEqual(["op"]);
    expect(b.plekOmlaag.map((x) => x.sleutel)).toEqual(["neer"]);
    expect(b.weergavenOmhoog.map((x) => x.sleutel)).toEqual(["meer"]);
    expect(b.weergavenOmlaag.map((x) => x.sleutel)).toEqual(["weg"]);
  });

  it("kansen: plek 4–20, vaak gezien, weinig kliks", () => {
    const lijst = voegSamen([r("kans1", 500, 2, 6), r("kans2", 200, 0, 14), r("top", 500, 1, 2), r("goed", 500, 60, 6), r("klein", 3, 0, 6), r("diep", 500, 0, 40)], []);
    const k = kansen(lijst, 10);
    expect(k.map((x) => x.sleutel)).toEqual(["kans1", "kans2"]);
    expect(k[0]!.advies).toContain("eerste pagina");
    expect(k[1]!.advies).toContain("tweede pagina");
  });

  it("vult dagen zonder cijfers op en telt losse regels per sleutel op", () => {
    expect(perDag([r("2026-12-02", 5, 1, 4)], "2026-12-01", "2026-12-03")).toEqual([
      { datum: "2026-12-01", weergaven: 0, kliks: 0, plek: null },
      { datum: "2026-12-02", weergaven: 5, kliks: 1, plek: 4 },
      { datum: "2026-12-03", weergaven: 0, kliks: 0, plek: null },
    ]);
    const losse = [
      { ...r("a", 10, 1, 2), datum: "2026-12-01" },
      { ...r("a", 30, 1, 6), datum: "2026-12-02" },
      { ...r("a", 99, 9, 1), datum: "2026-11-30" },
    ];
    expect(telOp(losse, "2026-12-01", "2026-12-07")).toEqual([r("a", 40, 2, 5)]);
  });

  it("de totalen komen uit de dagcijfers, niet uit de zoektermen", () => {
    const leeg = { datums: [], zoektermen: [], paginas: [], landen: [], apparaten: [] };
    const rap = maakRapport(bepaalBereik(7, "2026-12-26"), { ...leeg, datums: [r("2026-12-26", 100, 4, 8)], zoektermen: [r("x", 10, 0, 3)] }, leeg, new Date());
    expect(rap.totaal.weergaven).toBe(100);
    expect(rap.dagen).toHaveLength(7);
    expect(rap.vorigTotaal.plek).toBeNull();
  });
});

describe("niet te vergelijken en kleine verschillen", () => {
  it("mengt een onvolledige vorige periode niet in de lijsten", () => {
    const vol = (s: string) => ({ datums: [r("2026-01-01", 10, 1, 5)], zoektermen: [r(s, 10, 0, 3)], paginas: [r(s, 10, 0, 3)], landen: [r(s, 10, 0, 3)], apparaten: [r(s, 10, 0, 3)] });
    const rap = maakRapport(bepaalBereik(365, "2026-12-26", 486), vol("nu"), vol("toen"), new Date());
    for (const lijst of [rap.zoektermen, rap.paginas, rap.landen, rap.apparaten]) expect(lijst.map((x) => x.sleutel)).toEqual(["nu"]);
  });

  it("geeft nooit -0", () => {
    expect(Object.is(procent(999, 1000), 0)).toBe(true);
    expect(Object.is(plekWinst(5.02, 5), 0)).toBe(true);
  });
});

describe("CSV", () => {
  it("komma als decimaal, puntkomma ertussen en geen formules", () => {
    const csv = csvVan(voegSamen([r('=HYPERLINK("x");y', 10, 1, 9.14)], [r('=HYPERLINK("x");y', 20, 0, 12)]), "Zoekterm", true);
    expect(csv.startsWith("\uFEFFZoekterm;Weergaven;")).toBe(true);
    expect(csv.split("\r\n")[1]).toBe(`"'=HYPERLINK(""x"");y";10;1;10,00;9,1;20;0;12,0;-10;2,9`);
    expect(csvCel("+31")).toBe("'+31");
  });

  it("zonder vergelijking geen kolommen over de vorige periode", () => {
    expect(csvVan([], "Pagina", false)).toBe("\uFEFFPagina;Weergaven;Kliks;Doorklik %;Plek\r\n");
    expect(landNaam("nld")).toBe("Nederland");
    expect(landNaam("xyz")).toBe("XYZ");
  });
});

describe("eigen meting", () => {
  it("telt een sessie één keer, met de eerste pagina en de Nederlandse dag", () => {
    const b = bepaalBereik(7, "2026-12-29");
    const z = (sessie: string, path: string, at: string, machine: string | null = "Google") => ({ sessie, path, at: new Date(at), machine });
    const uit = zoekBezoeken(
      [
        z("s1", "/tweede", "2026-12-29T10:05:00+01:00"),
        z("s1", "/eerste", "2026-12-29T10:00:00+01:00"),
        z("s2", "/eerste", "2026-12-22T23:30:00Z", "Bing"), // 23 december in Nederland
        z("s3", "/oud", "2026-12-20T12:00:00+01:00"),
        z("s4", "/geen", "2026-12-28T12:00:00+01:00", null),
      ],
      b,
    );
    expect(uit.totaal).toBe(2);
    expect(uit.vorigTotaal).toBe(1);
    expect(uit.binnenkomst).toEqual([{ path: "/eerste", sessies: 2, vorige: 0 }]);
    expect(uit.dagen.find((d) => d.datum === "2026-12-23")?.sessies).toBe(1);
  });
});
