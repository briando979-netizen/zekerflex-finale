import { describe, expect, it } from "vitest";
import { journaalCsv } from "@/lib/boekhouding/los/journaal";
import { bouwLosseBoeking, type JournaalBoeking, type LosRekening } from "@/lib/boekhouding/los/kern";

// De losse boeking (Beheer → Boekhouding → Boekingen) en het journaal voor de boekhouder.

const REKENINGEN: LosRekening[] = [
  { id: "r1100", nummer: "1100", naam: "Bank", soort: "ACTIVA" },
  { id: "r2400", nummer: "2400", naam: "Overige schulden en overlopende passiva", soort: "PASSIVA" },
  { id: "r4000", nummer: "4000", naam: "Hosting en infrastructuur", soort: "KOSTEN" },
];
const basis = { soort: "voorgeschoten" as const, datum: "2026-12-08", bedragCents: 12_341, toelichting: "Server november", debetNummer: "4000" };

describe("bouwLosseBoeking", () => {
  it("voorgeschoten kosten: kosten debet, schuld aan de eigenaar credit", () => {
    const r = bouwLosseBoeking({ ...basis, eigenaar: "Eigenaar A" }, REKENINGEN);
    expect(r).toEqual({ uitkomst: { debetRekeningId: "r4000", creditRekeningId: "r2400", bedragCents: 12_341, reden: "Eigenaar A: Server november" } });
  });

  it("zonder eigenaar staat alleen de toelichting in de reden", () => {
    const r = bouwLosseBoeking(basis, REKENINGEN);
    expect("uitkomst" in r && r.uitkomst.reden).toBe("Server november");
  });

  it("voorgeschoten kosten mogen alleen op een kostenrekening", () => {
    expect(bouwLosseBoeking({ ...basis, debetNummer: "1100" }, REKENINGEN)).toEqual({ fout: expect.stringContaining("kostenrekening") });
  });

  it("weigert een bedrag van nul, een halve cent en een lege toelichting", () => {
    expect("fout" in bouwLosseBoeking({ ...basis, bedragCents: 0 }, REKENINGEN)).toBe(true);
    expect("fout" in bouwLosseBoeking({ ...basis, bedragCents: 10.5 }, REKENINGEN)).toBe(true);
    expect("fout" in bouwLosseBoeking({ ...basis, toelichting: " " }, REKENINGEN)).toBe(true);
  });

  it("een betaling in dollars bewaart het dollarbedrag en rekent de koers uit", () => {
    const r = bouwLosseBoeking({ ...basis, bedragCents: 9_512, dollarCents: 10_000 }, REKENINGEN);
    expect("uitkomst" in r && r.uitkomst.vreemd).toEqual({ valuta: "USD", cents: 10_000, koersMicro: 951_200 });
    expect("fout" in bouwLosseBoeking({ ...basis, bedragCents: 100, dollarCents: 100_000 }, REKENINGEN)).toBe(true);
    expect("fout" in bouwLosseBoeking({ ...basis, dollarCents: 0 }, REKENINGEN)).toBe(true);
  });

  it("een vrije boeking heeft twee verschillende, bestaande rekeningen nodig", () => {
    expect("fout" in bouwLosseBoeking({ ...basis, soort: "vrij" }, REKENINGEN)).toBe(true);
    expect("fout" in bouwLosseBoeking({ ...basis, soort: "vrij", creditNummer: "4000" }, REKENINGEN)).toBe(true);
    expect("fout" in bouwLosseBoeking({ ...basis, soort: "vrij", creditNummer: "9999" }, REKENINGEN)).toBe(true);
    const goed = bouwLosseBoeking({ ...basis, soort: "vrij", debetNummer: "1100", creditNummer: "2400" }, REKENINGEN);
    expect("uitkomst" in goed && [goed.uitkomst.debetRekeningId, goed.uitkomst.creditRekeningId]).toEqual(["r1100", "r2400"]);
  });
});

describe("journaalCsv", () => {
  const boeking: JournaalBoeking = {
    id: "b1",
    boekstuk: "MEM-2026-0001",
    datum: "2026-12-08",
    dagboek: "MEMORIAAL",
    bron: "MEMORIAAL",
    omschrijving: "Memoriaal abcd1234",
    reden: "Eigenaar A: Server; november",
    teruggedraaid: false,
    isTegenboeking: false,
    regels: [
      { rekeningNummer: "4000", rekeningNaam: "Hosting en infrastructuur", debetCents: 12_341, creditCents: 0, origineleValuta: "USD", origineelCents: 13_000, koersMicro: 949_308 },
      { rekeningNummer: "2400", rekeningNaam: "Overige schulden", debetCents: 0, creditCents: 12_341 },
    ],
  };

  it("geeft één rij per regel, met kop, totaal en periode, leesbaar voor Excel", () => {
    const csv = journaalCsv([boeking], "EUR", "2026-01-01", "2026-12-31");
    const rijen = csv.replace("﻿", "").trimEnd().split("\r\n");
    expect(csv.startsWith("﻿")).toBe(true);
    expect(rijen[0]).toBe("Datum;Boekstuk;Dagboek;Omschrijving;Toelichting;Rekening;Naam rekening;Debet (EUR);Credit (EUR);Betaald in;Bedrag in die valuta;Koers");
    expect(rijen[1]).toBe('2026-12-08;MEM-2026-0001;Losse boeking;Memoriaal abcd1234;"Eigenaar A: Server; november";4000;Hosting en infrastructuur;123,41;;USD;130,00;0,9493');
    expect(rijen[2]).toBe("2026-12-08;MEM-2026-0001;Losse boeking;Memoriaal abcd1234;\"Eigenaar A: Server; november\";2400;Overige schulden;;123,41;;;");
    expect(rijen[3]).toBe(";;;Totaal;;;;123,41;123,41;;;");
    expect(csv).toContain("Periode;2026-01-01 t/m 2026-12-31");
  });

  it("een leeg journaal heeft alleen de kop en een totaal van nul", () => {
    expect(journaalCsv([], "EUR", "2026-01-01", "2026-12-31")).toContain(";;;Totaal;;;;0,00;0,00;;;");
  });
});
