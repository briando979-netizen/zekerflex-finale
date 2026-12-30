import { describe, expect, it } from "vitest";
import { factuurTabel, korteDatum, locatieOpFactuur } from "@/lib/billing/factuur-tabel";
import { SimplePdf } from "@/lib/pdf/simple";

const euro = (c: number) => `EUR ${(c / 100).toFixed(2).replace(".", ",")}`;

// 30 dec 2026: de eigenaar legde een urenfactuur van een ander platform naast de onze. Daar staan week, datum, aantal,
// eenheid, tarief en totaal in kolommen; bij ons stond alles op één regel met de datum als 2027-02-12.
describe("factuur als tabel", () => {
  const werkdag = new Date("2027-02-12T16:00:00+01:00");

  it("zet week, datum, aantal, eenheid, tarief en totaal in eigen kolommen", () => {
    const [rij] = factuurTabel([{ description: "Bar & catering - 2027-02-12", quantity: 7.5, unitPriceCents: 1800, amountCents: 13500 }], werkdag, euro);
    expect(rij).toEqual({
      omschrijving: "Bar & catering",
      week: "6",
      datum: "12-02-27",
      aantal: "7,50",
      eenheid: "uren",
      tarief: "EUR 18,00",
      totaal: "EUR 135,00",
    });
  });

  it("de datum is de Nederlandse kalenderdag, ook vlak na middernacht", () => {
    expect(korteDatum(new Date("2027-02-12T23:30:00Z"))).toBe("13-02-27");
    expect(korteDatum(new Date("2026-12-31T22:59:00Z"))).toBe("31-12-26");
  });

  it("extra kosten krijgen geen aantal en eenheid, alleen een totaal", () => {
    const [rij] = factuurTabel([{ description: "Extra kosten — parkeren", quantity: 1, unitPriceCents: 826, amountCents: 826 }], werkdag, euro);
    expect(rij).toMatchObject({ aantal: "", eenheid: "", tarief: "", totaal: "EUR 8,26" });
  });

  it("zonder werkdag (weekfactuur) blijven week, datum en omschrijving zoals ze zijn", () => {
    const [rij] = factuurTabel([{ description: "uitzendkracht-uren, week 2027-W06", quantity: 32, unitPriceCents: 2500, amountCents: 80000 }], null, euro);
    expect(rij).toMatchObject({ omschrijving: "uitzendkracht-uren, week 2027-W06", week: "", datum: "", aantal: "32,00", eenheid: "uren" });
  });

  it("bij een los adres alleen het adres als locatie", () => {
    expect(locatieOpFactuur("Eenmalige locatie — Penningweg 27, 1507DB Zaandam")).toBe("Penningweg 27, 1507DB Zaandam");
    expect(locatieOpFactuur("Hoofdvestiging Amsterdam")).toBe("Hoofdvestiging Amsterdam");
  });

  it("de pdf zet een tabelrij op één regel en laat een lange omschrijving doorlopen", () => {
    const pdf = new SimplePdf();
    pdf.cols([
      { text: "Een heel lange omschrijving van het werk dat die dag werd gedaan op de locatie", at: 0, width: 120 },
      { text: "EUR 135,00", at: 483.28, align: "right" },
    ]);
    const tekst = pdf.toBuffer().toString("latin1");
    expect(tekst).toContain("(EUR 135,00) Tj");
    expect((tekst.match(/ Tj ET/g) ?? []).length).toBeGreaterThan(2);
  });
});
