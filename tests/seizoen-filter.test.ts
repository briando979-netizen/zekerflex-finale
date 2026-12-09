import { describe, expect, it } from "vitest";
import { SEIZOENEN, pastBijSeizoen, seizoenFilterNu } from "@/lib/shifts/seizoen-filter";

// De seizoensknop op Ontdekken (9 dec 2026): welk seizoen is het nu (Amsterdamse kalenderdag, met zone in elke datum, nooit zonder:
// de controle draait in UTC), en hoort een klus erbij op titel of omschrijving.

const id = (iso: string) => seizoenFilterNu(new Date(iso))?.id ?? null;

describe("seizoenFilterNu: kerst loopt van 1 t/m 31 december, Amsterdamse tijd", () => {
  it("de grenzen: 1 december 00:00 erin, 30 november 23:59 er nog niet in; 31 december erin, 1 januari er niet meer in", () => {
    expect(id("2026-11-30T23:59:59+01:00")).toBeNull();
    expect(id("2026-12-01T00:00:00+01:00")).toBe("kerst");
    expect(id("2026-12-09T12:00:00+01:00")).toBe("kerst");
    expect(id("2026-12-31T23:59:59+01:00")).toBe("kerst");
    expect(id("2027-01-01T00:00:00+01:00")).toBeNull();
  });

  it("telt de Amsterdamse dag, niet de UTC-dag", () => {
    // 23:30 UTC is al half een 's nachts in Amsterdam
    expect(id("2026-11-30T23:30:00Z")).toBe("kerst");
    expect(id("2026-12-31T23:30:00Z")).toBeNull();
    // en andersom: 00:30 UTC op 1 december is half twee in Amsterdam, dezelfde dag
    expect(id("2026-12-01T00:30:00Z")).toBe("kerst");
  });

  it("buiten elk seizoen is er geen knop", () => {
    expect(id("2026-10-15T12:00:00+02:00")).toBeNull();
    expect(id("2026-02-14T12:00:00+01:00")).toBeNull();
  });

  it("een ongeldige datum geeft geen seizoen (en geen fout)", () => {
    expect(seizoenFilterNu(new Date("geen datum"))).toBeNull();
  });
});

describe("seizoenFilterNu: de andere seizoenen", () => {
  it("koningsdag: 1 t/m 27 april", () => {
    expect(id("2026-03-31T23:59:59+02:00")).toBeNull();
    expect(id("2026-03-31T22:30:00Z")).toBe("koningsdag"); // 00:30 op 1 april in Amsterdam
    expect(id("2026-04-27T23:59:00+02:00")).toBe("koningsdag");
    expect(id("2026-04-28T00:00:00+02:00")).toBeNull();
  });

  it("festival: 1 juni t/m 31 augustus", () => {
    expect(id("2026-05-31T21:59:59Z")).toBeNull(); // 23:59:59 op 31 mei in Amsterdam
    expect(id("2026-05-31T22:00:00Z")).toBe("festival"); // middernacht, 1 juni
    expect(id("2026-08-31T21:59:59Z")).toBe("festival");
    expect(id("2026-08-31T22:00:00Z")).toBeNull();
  });

  it("de vensters overlappen niet en elk seizoen heeft woorden en een pictogram", () => {
    for (const a of SEIZOENEN) {
      expect(a.emoji.length, a.id).toBeGreaterThan(0);
      expect(a.woorden.length, a.id).toBeGreaterThan(0);
      for (const b of SEIZOENEN) {
        if (a === b) continue;
        const aVan = a.van.maand * 100 + a.van.dag;
        const aTot = a.tot.maand * 100 + a.tot.dag;
        const bVan = b.van.maand * 100 + b.van.dag;
        const bTot = b.tot.maand * 100 + b.tot.dag;
        expect(aTot < bVan || bTot < aVan, `${a.id} en ${b.id} overlappen`).toBe(true);
      }
    }
  });

  it("geeft een kopie van de woorden mee: wie de lijst wijzigt, raakt de instelling niet", () => {
    const eerst = seizoenFilterNu(new Date("2026-12-09T12:00:00+01:00"));
    eerst?.woorden.push("zomaar");
    expect(seizoenFilterNu(new Date("2026-12-09T12:00:00+01:00"))?.woorden).not.toContain("zomaar");
  });
});

describe("pastBijSeizoen", () => {
  const kerst = seizoenFilterNu(new Date("2026-12-09T12:00:00+01:00"))?.woorden ?? [];

  it("vindt het seizoenswoord, ook in samenstellingen en meervouden", () => {
    expect(kerst.length).toBeGreaterThan(0);
    expect(pastBijSeizoen("Kerstmarkt Groningen: bediening", kerst)).toBe(true);
    expect(pastBijSeizoen("Inpakker kerstpakketten", kerst)).toBe(true);
    expect(pastBijSeizoen("Oliebollenkraam op het plein", kerst)).toBe(true);
    expect(pastBijSeizoen("Hulp bij de nieuwjaarsreceptie", kerst)).toBe(true);
  });

  it("hoofdletters maken niet uit", () => {
    expect(pastBijSeizoen("KERSTDINER in het hotel", kerst)).toBe(true);
    expect(pastBijSeizoen("Christmas Market staff", kerst)).toBe(true);
    expect(pastBijSeizoen("kerstmarkt", ["KERST"])).toBe(true);
  });

  it("een term met spaties moet zo in de tekst staan", () => {
    expect(pastBijSeizoen("Extra handen rond oud en nieuw", kerst)).toBe(true);
    expect(pastBijSeizoen("Oud en Nieuw: bar", kerst)).toBe(true);
    expect(pastBijSeizoen("Het oude en nieuwe depot", kerst)).toBe(false);
  });

  it("leestekens ervoor tellen als woordgrens", () => {
    expect(pastBijSeizoen("Event (kerst) in de stad", kerst)).toBe(true);
    expect(pastBijSeizoen("pre-kerst drukte", kerst)).toBe(true);
    expect(pastBijSeizoen("Dienst:kerst", kerst)).toBe(true);
  });

  it("geen treffer midden in een ander woord", () => {
    // "Beukerstraat" bevat "kerst", maar begint er niet mee
    expect(pastBijSeizoen("Magazijn aan de Beukerstraat", kerst)).toBe(false);
    expect(pastBijSeizoen("Schoonmaak Dikkerstein", kerst)).toBe(false);
    expect(pastBijSeizoen("Barista in een koffiebar", kerst)).toBe(false);
  });

  it("geen treffer op een voor- of achternaam die met het woord begint", () => {
    expect(pastBijSeizoen("Aanmelden bij Kerstin de Vries", kerst)).toBe(false);
    expect(pastBijSeizoen("Contactpersoon: Kersten", kerst)).toBe(false);
    expect(pastBijSeizoen("Bedrijf Kerstens BV zoekt hulp", kerst)).toBe(false);
    // maar een echte kerstklus in dezelfde tekst telt gewoon
    expect(pastBijSeizoen("Kerstin zoekt hulp voor de kerstmarkt", kerst)).toBe(true);
  });

  it("zonder tekst of zonder woorden past niets (en een lege term vindt niet alles)", () => {
    expect(pastBijSeizoen("", kerst)).toBe(false);
    expect(pastBijSeizoen("Kerstmarkt", [])).toBe(false);
    expect(pastBijSeizoen("Kerstmarkt", ["", "  "])).toBe(false);
  });

  it("werkt ook met andere schrijfwijzen en tekens ervoor (cijfers en letters met accent zijn geen woordgrens)", () => {
    expect(pastBijSeizoen("2kerst", kerst)).toBe(false);
    expect(pastBijSeizoen("Vrijmarkt in het centrum", seizoenFilterNu(new Date("2026-04-10T12:00:00+02:00"))?.woorden ?? [])).toBe(true);
    expect(pastBijSeizoen("Festivalmedewerker Lowlands", seizoenFilterNu(new Date("2026-07-10T12:00:00+02:00"))?.woorden ?? [])).toBe(true);
    expect(pastBijSeizoen("Café Éfestival", seizoenFilterNu(new Date("2026-07-10T12:00:00+02:00"))?.woorden ?? [])).toBe(false);
  });
});
