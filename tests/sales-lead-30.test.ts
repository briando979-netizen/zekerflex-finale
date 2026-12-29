import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODEL_C, MODEL_KORT, MODEL_LABEL, NIEUW_MODEL, berekenBedrijf, leesBedrijven, maandCsv, partnerKpi, type Dienst, type PartnerBedrijf } from "@/lib/sales-partners/model";
import { PARTNER_TEKSTEN } from "@/lib/sales-partners/teksten";

// € 30 per lead (12 dec 2026, eigenaar: "eigen sales, per lead 30 euro; na 8 uur door het bedrijf ingezet is de lead
// geldig en krijgen ze betaald"; "ja, geldig na 8 uur goedgekeurd, alleen krijgen ze geen eerste maand gratis"; en op de
// vraag welke regeling: "alleen nog 30 euro"). Alle datums met een zone, geen klok van de server.

const lees = (p: string) => readFileSync(p, "utf8").split("\r\n").join("\n");

const lead = (extra: Partial<PartnerBedrijf> = {}): PartnerBedrijf => ({
  id: "l1",
  bedrijfsnaam: "Café De Brug",
  kvk: "87654321",
  contactnaam: "Sam",
  email: "sam@debrug.test",
  telefoon: "0612345678",
  model: "C",
  aangemaaktOp: "2026-12-12T10:00:00+01:00",
  uitgenodigdOp: null,
  tenantId: "t9",
  tenantNaam: "De Brug",
  gekoppeldOp: "2026-12-13T10:00:00+01:00",
  afgewezenOp: null,
  afwijsReden: null,
  ...extra,
});
const dienst = (start: string, uren: number, extra: Partial<Dienst> = {}): Dienst => ({ tenantId: "t9", start, minuten: uren * 60, betaald: false, gratis: false, ...extra });

describe("model C: € 30 per lead na 8 goedgekeurde uren", () => {
  it("de bedragen: € 30,00 en 8 uur, en dit is het model van elke nieuwe registratie", () => {
    expect(MODEL_C).toEqual({ bonusCents: 3000, naGewerkteUren: 8 });
    expect(NIEUW_MODEL).toBe("C");
    expect(MODEL_LABEL.C).toBe("€ 30,00 per lead (na 8 goedgekeurde uren)");
    expect(MODEL_KORT.C).toBe("€ 30 per lead");
  });

  it("onder de 8 uur: actief, maar nog niets verdiend", () => {
    const u = berekenBedrijf(lead(), [dienst("2026-12-15T09:00:00+01:00", 4), dienst("2026-12-16T09:00:00+01:00", 3.5)]);
    expect(u.status).toBe("actief");
    expect(u.minuten).toBe(450);
    expect(u.verdiendCents).toBe(0);
    expect(u.uitbetaalbaarCents).toBe(0);
  });

  it("bij precies 8 goedgekeurde uren is de lead geldig: € 30, meteen uitbetaalbaar, ook als het bedrijf nog niet betaalde", () => {
    const u = berekenBedrijf(lead(), [dienst("2026-12-15T09:00:00+01:00", 4), dienst("2026-12-16T09:00:00+01:00", 4)]);
    expect(u.verdiendCents).toBe(3000);
    expect(u.uitbetaalbaarCents).toBe(3000);
    expect(u.perMaand["2026-12"]).toMatchObject({ minuten: 480, verdiendCents: 3000, uitbetaalbaarCents: 3000 });
  });

  it("eenmalig: ook bij honderd uur blijft het € 30, in de maand waarin de 8 uur gehaald werd", () => {
    const u = berekenBedrijf(lead(), [
      dienst("2026-12-30T09:00:00+01:00", 6),
      dienst("2027-01-04T09:00:00+01:00", 6, { betaald: true }),
      dienst("2027-01-11T09:00:00+01:00", 90, { betaald: true }),
    ]);
    expect(u.verdiendCents).toBe(3000);
    expect(u.perMaand["2026-12"]?.verdiendCents).toBe(0);
    expect(u.perMaand["2027-01"]?.verdiendCents).toBe(3000);
  });

  it("uren met een factuur van € 0 tellen ook: het gaat om goedgekeurde uren", () => {
    const u = berekenBedrijf(lead(), [dienst("2026-12-15T09:00:00+01:00", 8, { gratis: true })]);
    expect(u.verdiendCents).toBe(3000);
  });

  it("uren van vóór de registratie, van een ander bedrijf of bij een afgewezen of niet-gekoppelde lead tellen niet", () => {
    expect(berekenBedrijf(lead(), [dienst("2026-12-01T09:00:00+01:00", 20)]).verdiendCents).toBe(0);
    expect(berekenBedrijf(lead(), [dienst("2026-12-15T09:00:00+01:00", 20, { tenantId: "ander" })]).verdiendCents).toBe(0);
    expect(berekenBedrijf(lead({ afgewezenOp: "2026-12-14T10:00:00+01:00" }), [dienst("2026-12-15T09:00:00+01:00", 20)]).status).toBe("afgewezen");
    expect(berekenBedrijf(lead({ tenantId: null }), [dienst("2026-12-15T09:00:00+01:00", 20)]).verdiendCents).toBe(0);
  });

  it("een oude registratie met model A of B houdt zijn eigen rekenregels", () => {
    const a = berekenBedrijf(lead({ model: "A" }), [dienst("2026-12-15T09:00:00+01:00", 8, { betaald: true })]);
    expect(a.verdiendCents).toBe(800);
    const b = berekenBedrijf(lead({ model: "B" }), [dienst("2026-12-15T09:00:00+01:00", 8, { betaald: true })]);
    expect(b.verdiendCents).toBe(0);
  });

  it("de tellers, de opslag en het maandoverzicht kennen het model", () => {
    const b = lead();
    const u = berekenBedrijf(b, [dienst("2026-12-15T09:00:00+01:00", 8)]);
    expect(partnerKpi([u])).toMatchObject({ bedrijven: 1, actief: 1, verdiendCents: 3000, uitbetaalbaarCents: 3000 });
    expect(leesBedrijven({ bedrijven: [b, { ...b, id: "x", model: "D" }] }).map((x) => x.model)).toEqual(["C"]);
    const csv = maandCsv({ naam: "Verkoper", email: "v@x.test" }, "2026-12", [{ bedrijf: b, uitkomst: u }]);
    expect(csv).toContain("Café De Brug;87654321;€ 30 per lead;Actief;8,0;0,0;€ 30,00;€ 30,00");
  });
});

describe("€ 30 per lead: aangesloten in de schermen en bij de gratis maand", () => {
  it("een nieuwe registratie krijgt altijd model C; een oud tabblad met A of B wordt geweigerd", () => {
    const route = lees("app/api/partner/bedrijven/route.ts");
    expect(route).toContain('model: z.literal("C").optional()');
    expect(route).toContain("model: NIEUW_MODEL,");
    const form = lees("components/partner/BedrijfRegistreren.tsx");
    expect(form).toContain('body: JSON.stringify({ ...waarden, model: "C" })');
    expect(form).not.toContain('type="radio"');
  });

  it("een bedrijf dat als lead binnenkwam krijgt geen gratis eerste maand, en het klusformulier belooft hem niet", () => {
    const approve = lees("lib/timesheets/approve.ts");
    expect(approve).toContain("if (await isLeadBedrijf(tenantId)) return;");
    // De lead-uitsluiting voor het klusformulier zit sinds 29 dec in de gedeelde bron gratisStandVoorBedrijf
    // (lib/billing/gratis-stand.ts). Het klusformulier gebruikt die bron, dus belooft een lead-bedrijf geen gratis maand.
    const gratisStand = lees("lib/billing/gratis-stand.ts");
    expect(gratisStand).toContain("isLeadBedrijf(tenantId)");
    const formulier = lees("app/werkgever/diensten/nieuw/page.tsx");
    expect(formulier).toContain("gratisStandVoorBedrijf(tenantId)");
    const store = lees("lib/sales-partners/store.ts");
    expect(store).toContain('bedrijf.model === "C" && bedrijf.tenantId && !bedrijf.afgewezenOp');
    // koppelen, ontkoppelen of afwijzen in het beheer werkt meteen door
    expect(store).toContain("geheugen.__zfLeadTenants = undefined;");
  });

  it("de afspraken op het dashboard noemen € 30, 8 uur en 'geen gratis eerste maand', in beide talen", () => {
    for (const taal of ["nl", "en"] as const) {
      const tx = PARTNER_TEKSTEN[taal];
      const alles = [...tx.regels, ...tx.hoeStappen, tx.formUitleg].join(" ");
      expect(alles, taal).toMatch(/€ 30/);
      expect(alles, taal).toMatch(/\b8\b/);
      expect(tx.formulier.modelLabel.C, taal).toMatch(/30[.,]00/);
    }
    expect(PARTNER_TEKSTEN.nl.regels.join(" ")).toContain("geen gratis eerste maand");
    expect(PARTNER_TEKSTEN.en.regels.join(" ")).toContain("does not get a free first month");
    const holders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    expect(holders(PARTNER_TEKSTEN.en.gewerkteUrenVan)).toEqual(holders(PARTNER_TEKSTEN.nl.gewerkteUrenVan));
  });
});
