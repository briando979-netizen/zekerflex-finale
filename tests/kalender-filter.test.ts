import { describe, expect, it } from "vitest";
import {
  filterActief,
  filterKlussen,
  GEEN_FILTER,
  groepVanStatus,
  kalenderHref,
  KALENDER_GROEPEN,
  klusBewerkbaar,
  leesKalenderFilter,
  pastInKalenderFilter,
  toonVanStatus,
  type KalenderFilter,
  type KalenderKlus,
} from "@/lib/werkgever/kalender-filter";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";

// Zoeken en het statusfilter in de week en de maand van de werkgever (9 dec 2026, lib/werkgever/kalender-filter.ts).
// Geen datums nodig: het filter kijkt alleen naar titel, vestiging, plaats en status.

const klus = (title: string, status: string, branch = "Centrum", city?: string): KalenderKlus => ({
  title,
  branch,
  status,
  ...(city === undefined ? {} : { city }),
});

describe("statusgroepen", () => {
  it("elke status die de kalender toont valt in één groep", () => {
    expect(["OPEN", "MATCHING", "PARTIALLY_FILLED"].map(groepVanStatus)).toEqual(["open", "open", "open"]);
    expect(["FILLED", "IN_PROGRESS"].map(groepVanStatus)).toEqual(["bezet", "bezet"]);
    expect(groepVanStatus("COMPLETED")).toBe("klaar");
    expect(groepVanStatus("DRAFT")).toBe("concept");
  });

  it("geannuleerd, onbekend en sleutels van Object horen bij geen groep", () => {
    for (const s of ["CANCELLED", "", "open", "constructor", "toString", "__proto__", "hasOwnProperty"]) expect(groepVanStatus(s), s).toBeNull();
  });

  it("de kleur volgt de groep: amber open, blauw bezet, grijs afgerond of concept", () => {
    expect(toonVanStatus("PARTIALLY_FILLED")).toBe("bg-warn/10 text-warn");
    expect(toonVanStatus("IN_PROGRESS")).toBe("bg-plan-soft text-plan-ink");
    expect(toonVanStatus("COMPLETED")).toBe("bg-paper-soft text-neutralx-500");
    expect(toonVanStatus("DRAFT")).toBe("bg-paper-soft text-neutralx-500");
    expect(toonVanStatus("constructor")).toBe("bg-paper-soft text-neutralx-500");
  });

  it("alleen een klus die nog open is kan bewerkt worden (zoals de pagina Klus bewerken)", () => {
    expect(["DRAFT", "OPEN", "MATCHING", "PARTIALLY_FILLED"].every(klusBewerkbaar)).toBe(true);
    expect(["FILLED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "constructor"].some(klusBewerkbaar)).toBe(false);
  });
});

describe("de querystring inlezen", () => {
  it("leest q en status, zonder spaties en zonder hoofdletters in de status", () => {
    expect(leesKalenderFilter({ q: "  kok  ", status: " Bezet " })).toEqual({ q: "kok", status: "bezet" });
    expect(leesKalenderFilter({})).toEqual(GEEN_FILTER);
    expect(leesKalenderFilter({ q: "", status: "" })).toEqual(GEEN_FILTER);
  });

  it("alleen een bekende groep telt; de rest (ook constructor) is geen filter", () => {
    for (const status of ["constructor", "__proto__", "toString", "CANCELLED", "gepland", "alles"]) {
      expect(leesKalenderFilter({ status }).status, status).toBeNull();
    }
    for (const g of KALENDER_GROEPEN) expect(leesKalenderFilter({ status: g }).status).toBe(g);
  });

  it("een herhaalde parameter geeft een lijst: de eerste telt", () => {
    expect(leesKalenderFilter({ q: ["eerste", "tweede"], status: ["klaar", "open"] })).toEqual({ q: "eerste", status: "klaar" });
    expect(leesKalenderFilter({ q: [], status: [] })).toEqual(GEEN_FILTER);
  });

  it("kapt een lange zoektekst af op 80 tekens", () => {
    expect(leesKalenderFilter({ q: "a".repeat(200) }).q).toHaveLength(80);
  });

  it("filterActief: zoektekst of status", () => {
    expect(filterActief(GEEN_FILTER)).toBe(false);
    expect(filterActief({ q: "x", status: null })).toBe(true);
    expect(filterActief({ q: "", status: "concept" })).toBe(true);
  });
});

describe("welke klussen passen", () => {
  const lijst = [
    klus("Kok avonddienst", "OPEN", "Brasserie Noord", "Groningen"),
    klus("Afwasser", "FILLED", "Brasserie Noord", "Groningen"),
    klus("Bediening terras", "PARTIALLY_FILLED", "Strandpaviljoen", "Zandvoort"),
    klus("Schoonmaak", "COMPLETED", "Kantoor Zuid"),
    klus("Kok lunch", "DRAFT", "Kantoor Zuid"),
    klus("Barista", "CANCELLED", "Koffiebar"),
  ];
  const titels = (f: KalenderFilter) => filterKlussen(lijst, f).map((k) => k.title);

  it("zonder filter blijft alles staan", () => {
    expect(titels(GEEN_FILTER)).toHaveLength(lijst.length);
  });

  it("zoekt in titel, vestiging en plaats, zonder op hoofdletters te letten", () => {
    expect(titels({ q: "KOK", status: null })).toEqual(["Kok avonddienst", "Kok lunch"]);
    expect(titels({ q: "brasserie", status: null })).toEqual(["Kok avonddienst", "Afwasser"]);
    expect(titels({ q: "zandvoort", status: null })).toEqual(["Bediening terras"]);
    expect(titels({ q: "bestaat niet", status: null })).toEqual([]);
  });

  it("filtert op statusgroep; een geannuleerde klus past bij geen groep", () => {
    expect(titels({ q: "", status: "open" })).toEqual(["Kok avonddienst", "Bediening terras"]);
    expect(titels({ q: "", status: "bezet" })).toEqual(["Afwasser"]);
    expect(titels({ q: "", status: "klaar" })).toEqual(["Schoonmaak"]);
    expect(titels({ q: "", status: "concept" })).toEqual(["Kok lunch"]);
  });

  it("zoeken en status samen", () => {
    expect(titels({ q: "kok", status: "concept" })).toEqual(["Kok lunch"]);
    expect(pastInKalenderFilter(klus("Kok", "OPEN"), { q: "kok", status: "bezet" })).toBe(false);
  });

  it("een klus zonder plaats valt niet om", () => {
    expect(pastInKalenderFilter(klus("Schoonmaak", "OPEN", "Kantoor"), { q: "groningen", status: null })).toBe(false);
  });
});

describe("vorige, volgende en wissen houden het filter vast", () => {
  it("zet q en status achter de vaste parameter", () => {
    expect(kalenderHref("/werkgever/week", { w: "2026-12-07" }, { q: "kok avond", status: "open" })).toBe(
      "/werkgever/week?w=2026-12-07&q=kok+avond&status=open",
    );
    expect(kalenderHref("/werkgever/kalender", { m: "2026-12" }, { q: "", status: "klaar" })).toBe("/werkgever/kalender?m=2026-12&status=klaar");
  });

  it("wissen houdt alleen de week of maand", () => {
    expect(kalenderHref("/werkgever/week", { w: "2026-12-07" }, GEEN_FILTER)).toBe("/werkgever/week?w=2026-12-07");
    expect(kalenderHref("/werkgever/week", {}, GEEN_FILTER)).toBe("/werkgever/week");
  });

  it("codeert tekens die iets betekenen in een adres", () => {
    const href = kalenderHref("/werkgever/week", { w: "2026-12-07" }, { q: "a&b=c#d", status: null });
    expect(new URLSearchParams(href.split("?")[1]).get("q")).toBe("a&b=c#d");
  });
});

describe("de teksten van de kalender in Nederlands en Engels", () => {
  const plaats = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort().join(",");
  const NIEUW = [
    "weekTitle", "maandRegio", "reactiesEen", "geenReacties", "zoekPh", "statusLabel", "statusAlle", "zoekKnop", "wissen",
    "filterGevonden", "filterGevondenEen", "filterGeen", "gevuld", "gevuldSr", "vDatum", "vTijd", "vPlaats", "vReacties",
    "vContact", "geenContact", "alleReacties", "naarKlus", "sluiten",
  ] as const;

  it("elke nieuwe sleutel staat in beide talen, met dezelfde plaatshouders", () => {
    for (const k of NIEUW) {
      expect(nl.calendar[k].length, k).toBeGreaterThan(0);
      expect(en.calendar[k].length, k).toBeGreaterThan(0);
      expect(plaats(en.calendar[k]), k).toBe(plaats(nl.calendar[k]));
    }
    for (const g of KALENDER_GROEPEN) {
      expect(nl.calendar.groep[g].length, g).toBeGreaterThan(0);
      expect(en.calendar.groep[g].length, g).toBeGreaterThan(0);
    }
  });

  it("het Nederlands zegt wat er stond", () => {
    expect(nl.calendar.weekTitle).toBe("Weekrooster");
    expect(nl.calendar.reacties).toBe("{n} reacties");
    expect(nl.calendar.groep).toEqual({ open: "Open", bezet: "Bezet", klaar: "Afgerond", concept: "Concept" });
  });
});
