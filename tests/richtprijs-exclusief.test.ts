import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";

// 29 dec 2026, eigenaar bij "Richtprijs: € 33,00 (per freelancer, inclusief platformkosten, exclusief btw)": "de klussen zijn
// exclusief niet inclusief". De richtprijs op de kluspagina van het bedrijf is het loon per kracht; de platformkosten staan
// op een eigen regel eronder.

describe("richtprijs op de kluspagina van het bedrijf", () => {
  it("is het loon, zonder de platformkosten erin", () => {
    const pagina = readFileSync("app/werkgever/diensten/[shiftId]/page.tsx", "utf8");
    expect(pagina).toContain("fmt(k.richtprijs, { bedrag: moneyExact(s.grossPerSeatCents) })");
    expect(pagina).not.toContain("s.grossPerSeatCents + s.platformFeeCents");
  });

  it("zegt exclusief platformkosten (een nieuwe sleutel: andere talen tonen tot de vertaalronde het Engels)", () => {
    expect(nl.klusPagina.richtprijsExclUitleg).toBe("per freelancer, exclusief platformkosten en btw");
    expect(en.klusPagina.richtprijsExclUitleg).toBe("per freelancer, excluding platform fee and VAT");
    expect(readFileSync("app/werkgever/diensten/[shiftId]/page.tsx", "utf8")).toContain("(${k.richtprijsExclUitleg})");
  });
});
