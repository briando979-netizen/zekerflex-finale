import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BASIS_LOCALES, LOCALES, MACHINE_LOCALES, type Locale } from "@/lib/i18n/config";
import { KLUS_EXTRA_TEKSTEN, duurTekst, getalVorm, vulGetal, type Getalstekst } from "@/lib/i18n/klus-extra";
import { SEIZOENEN } from "@/lib/shifts/seizoen-filter";

// De teksten bij Ontdekken en de kluspagina (9 dec 2026): vijf talen echt vertaald, een machinetaal valt terug op het Engels, en
// elke invulling is een plaatshouder die de aanroeper invult (nooit een functie: een servercomponent geeft er geen aan de client).

const getalstekstenVan = (taal: Locale): Getalstekst[] => {
  const t = KLUS_EXTRA_TEKSTEN[taal];
  return [t.cijfers.reageert, t.cijfers.betaalt, t.uren.uur, t.uren.minuut];
};

describe("KLUS_EXTRA_TEKSTEN", () => {
  it("heeft elke taal, met gewone tekst (geen functies) en alle plaatshouders", () => {
    for (const taal of LOCALES) {
      const t = KLUS_EXTRA_TEKSTEN[taal];
      expect(t, taal).toBeDefined();
      expect(t.favorietHier.length, taal).toBeGreaterThan(3);
      expect(t.cijfers.kiest, taal).toContain("{n}");
      expect(t.uren.ingediend, taal).toContain("{duur}");
      expect(t.uren.ingediend, taal).toContain("{bedrijf}");
      expect(t.uren.melding.length, taal).toBeGreaterThan(10);
      expect(t.uren.en.length, taal).toBeGreaterThan(0);
      expect(t.extraInfo.van, taal).toContain("{bedrijf}");
      for (const g of getalstekstenVan(taal)) {
        expect(g.een, taal).toContain("{n}");
        expect(g.weinig, taal).toContain("{n}");
        expect(g.meer, taal).toContain("{n}");
      }
      const zoekFunctie = (v: unknown): boolean => typeof v === "function" || (!!v && typeof v === "object" && Object.values(v).some(zoekFunctie));
      expect(zoekFunctie(t), taal).toBe(false);
    }
  });

  it("elk seizoen heeft zijn label in elke taal", () => {
    for (const taal of LOCALES) {
      for (const s of SEIZOENEN) expect(KLUS_EXTRA_TEKSTEN[taal].seizoen[s.id].length, `${taal} ${s.id}`).toBeGreaterThan(3);
    }
  });

  it("de vijf talen zijn echt vertaald, een machinetaal valt terug op het Engels", () => {
    const nl = KLUS_EXTRA_TEKSTEN.nl.favorietHier;
    for (const taal of BASIS_LOCALES) {
      if (taal !== "nl") expect(KLUS_EXTRA_TEKSTEN[taal].favorietHier, taal).not.toBe(nl);
      if (taal !== "en") expect(KLUS_EXTRA_TEKSTEN[taal].uren.ingediend, taal).not.toBe(KLUS_EXTRA_TEKSTEN.en.uren.ingediend);
    }
    for (const taal of MACHINE_LOCALES as readonly Locale[]) expect(KLUS_EXTRA_TEKSTEN[taal], taal).toBe(KLUS_EXTRA_TEKSTEN.en);
  });
});

describe("getalVorm", () => {
  it("Nederlands en Engels: 1 is enkelvoud, de rest meervoud (een machinetaal volgt het Engels)", () => {
    for (const taal of ["nl", "en", "de"] as const) {
      expect(getalVorm(taal, 1)).toBe("een");
      expect(getalVorm(taal, 0)).toBe("meer");
      expect(getalVorm(taal, 2)).toBe("meer");
      expect(getalVorm(taal, 21)).toBe("meer");
    }
  });

  it("Pools: 1 / 2-4 (behalve 12-14) / de rest", () => {
    expect(getalVorm("pl", 1)).toBe("een");
    for (const n of [2, 3, 4, 22, 23, 24]) expect(getalVorm("pl", n), String(n)).toBe("weinig");
    for (const n of [0, 5, 11, 12, 13, 14, 21, 25, 100]) expect(getalVorm("pl", n), String(n)).toBe("meer");
  });

  it("Oekraïens: 1, 21, 31 / 2-4 (behalve 12-14) / de rest", () => {
    for (const n of [1, 21, 31, 101]) expect(getalVorm("uk", n), String(n)).toBe("een");
    for (const n of [2, 3, 4, 22, 24]) expect(getalVorm("uk", n), String(n)).toBe("weinig");
    for (const n of [0, 5, 11, 12, 14, 20, 25, 111]) expect(getalVorm("uk", n), String(n)).toBe("meer");
  });

  it("Roemeens: 1 / 0 en 2-19 (ook 101-119) / de rest ('de zile')", () => {
    expect(getalVorm("ro", 1)).toBe("een");
    for (const n of [0, 2, 3, 19, 101, 119, 202]) expect(getalVorm("ro", n), String(n)).toBe("weinig");
    for (const n of [20, 21, 99, 100, 120]) expect(getalVorm("ro", n), String(n)).toBe("meer");
  });
});

describe("vulGetal", () => {
  it("vult het getal in, in enkelvoud of meervoud", () => {
    const t = KLUS_EXTRA_TEKSTEN.nl.cijfers.reageert;
    expect(vulGetal("nl", t, 1)).toBe("Reageert gemiddeld binnen 1 dag op een reactie");
    expect(vulGetal("nl", t, 3)).toBe("Reageert gemiddeld binnen 3 dagen op een reactie");
    expect(vulGetal("en", KLUS_EXTRA_TEKSTEN.en.cijfers.betaalt, 1)).toBe("Pays invoices within 1 day on average");
    expect(vulGetal("ro", KLUS_EXTRA_TEKSTEN.ro.cijfers.betaalt, 25)).toBe("Plătește facturile în medie în 25 de zile");
    expect(vulGetal("pl", KLUS_EXTRA_TEKSTEN.pl.cijfers.reageert, 1)).toBe("Odpowiada na zgłoszenia średnio w ciągu 1 dnia");
  });
});

describe("duurTekst", () => {
  it("Nederlands: uren en minuten, de minuten vallen weg bij 0", () => {
    const u = KLUS_EXTRA_TEKSTEN.nl.uren;
    expect(duurTekst("nl", u, 390)).toBe("6 uur en 30 minuten");
    expect(duurTekst("nl", u, 360)).toBe("6 uur");
    expect(duurTekst("nl", u, 45)).toBe("45 minuten");
    expect(duurTekst("nl", u, 61)).toBe("1 uur en 1 minuut");
    expect(duurTekst("nl", u, 0)).toBe("");
    expect(duurTekst("nl", u, -5)).toBe("");
  });

  it("de zin die de pagina maakt", () => {
    const u = KLUS_EXTRA_TEKSTEN.nl.uren;
    const zin = `${u.ingediend.replace("{duur}", duurTekst("nl", u, 450)).replace("{bedrijf}", "Grand Café")} ${u.melding}`;
    expect(zin).toBe("Je hebt 7 uur en 30 minuten ingediend bij Grand Café. Je krijgt een melding zodra je uren zijn gecontroleerd.");
  });

  it("in de andere talen met hun eigen meervoud", () => {
    expect(duurTekst("en", KLUS_EXTRA_TEKSTEN.en.uren, 90)).toBe("1 hour and 30 minutes");
    expect(duurTekst("pl", KLUS_EXTRA_TEKSTEN.pl.uren, 150)).toBe("2 godziny i 30 minut");
    expect(duurTekst("pl", KLUS_EXTRA_TEKSTEN.pl.uren, 61)).toBe("1 godzinę i 1 minutę");
    expect(duurTekst("ro", KLUS_EXTRA_TEKSTEN.ro.uren, 61)).toBe("1 oră și 1 minut");
    expect(duurTekst("uk", KLUS_EXTRA_TEKSTEN.uk.uren, 125)).toBe("2 години і 5 хвилин");
    expect(duurTekst("uk", KLUS_EXTRA_TEKSTEN.uk.uren, 21)).toBe("21 хвилину");
  });
});

describe("de schermen gebruiken de teksten, zonder functie naar de client", () => {
  const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

  it("Ontdekken: de server bepaalt het seizoen en geeft gewone tekst door; de lijst heeft de plek voor de jaarkaart", () => {
    const server = lees("app/dashboard/klussen/page.tsx");
    expect(server).toContain("const seizoen = seizoenFilterNu(new Date());");
    expect(server).toContain("seizoen={seizoen ? { ...seizoen, label: klusTeksten.seizoen[seizoen.id] } : null}");
    expect(server).toContain("favorietHierLabel={klusTeksten.favorietHier}");
    const view = lees("components/app/MarketplaceView.tsx");
    // de client rekent het seizoen niet zelf uit (hydratiefout) en importeert alleen het pure bestand
    expect(view).not.toMatch(/seizoenFilterNu/);
    expect(view).toContain("{/* JAARKAART */}");
    // de plek staat direct boven de lijst met klussen
    expect(view.indexOf("{/* JAARKAART */}")).toBeLessThan(view.indexOf("{shifts.length === 0 && leeg ? ("));
  });

  it("kluspagina: gemeten cijfers met terugval op de oude zinnen, en de ondertitel bij ingediende uren", () => {
    const pagina = lees("app/dashboard/klussen/[shiftId]/page.tsx");
    expect(pagina).toContain("bedrijfCijfers({ tenantId: s.clientTenantId, bedrijf: s.company, offers: offersP, eigenTest })");
    expect(pagina).toContain("cijfers.reageertDagen !== null ? vulGetal(taal, KX.cijfers.reageert, cijfers.reageertDagen) : D.stat1");
    expect(pagina).toContain("cijfers.kiestProcent !== null ? vulIn(KX.cijfers.kiest, { n: cijfers.kiestProcent }) : D.stat2");
    expect(pagina).toContain("D.stat3Agency");
    expect(pagina).toContain("D.stat3Belgie");
    expect(pagina).toContain("submittedText={ingediendTekst}");
    expect(pagina).toContain("{submittedText ?? (payroll ? D.submittedPayroll : D.submittedFreelance)}");
    // de lijst met reacties wordt één keer gelezen en hergebruikt (geen tweede KV-aanroep)
    expect(pagina.match(/listCounterOffers\(/g)).toHaveLength(1);
  });

  it("de pure bestanden importeren geen prisma of kv (ze mogen in een clientbestand)", () => {
    for (const f of ["lib/i18n/klus-extra.ts", "lib/shifts/seizoen-filter.ts", "lib/employer/bedrijf-cijfers-kern.ts"]) {
      expect(lees(f), f).not.toMatch(/from "@\/lib\/(prisma|kv|logger)/);
    }
  });
});
