import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { btwUitPlaatshouder, kvkOpFactuur, partijRegels, werkerPartij } from "@/lib/billing/factuur-partijen";
import { WERKER_VERLEGD_VERMELDING, buildReverseBillingInvoices } from "@/lib/billing/self-billing";
import { bouwUbl, peppolAdres, type UblFactuur } from "@/lib/efactuur/ubl";

// De factuur van een werker zonder KVK-nummer (16 dec 2026): een zzp'er uit Polen meldt zich aan met een EU-btw-nummer. In de
// database staat dan een plaatshouder ("vat-PL…") op de plek van het KVK-nummer. Die hoort nooit op de factuur: geen
// "KVK vat-PL…" op de pdf en geen nep-KVK als bedrijfsidentificatie in de e-factuur, wel het btw-nummer. Bij verlegde btw
// staat de wettelijke vermelding op de factuur.

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").split("\r\n").join("\n");

const poolsBron = {
  kvkNumber: "vat-PL5260250995",
  vatNumber: "PL5260250995",
  country: "PL",
  homePostalCode: "00-001",
  fullName: "Jan Voorbeeld",
};

describe("kvkOpFactuur en btwUitPlaatshouder", () => {
  it("een echt KVK-nummer blijft staan", () => {
    expect(kvkOpFactuur("12345678")).toBe("12345678");
    expect(kvkOpFactuur(" 12345678 ")).toBe("12345678");
  });

  it("een plaatshouder is geen KVK-nummer", () => {
    expect(kvkOpFactuur("vat-PL5260250995")).toBeUndefined();
    expect(kvkOpFactuur("VAT-PL5260250995")).toBeUndefined();
    expect(kvkOpFactuur("pending-1a2b3c4d")).toBeUndefined();
    expect(kvkOpFactuur("")).toBeUndefined();
    expect(kvkOpFactuur(null)).toBeUndefined();
    expect(kvkOpFactuur(undefined)).toBeUndefined();
  });

  it("het btw-nummer uit de plaatshouder", () => {
    expect(btwUitPlaatshouder("vat-PL5260250995")).toBe("PL5260250995");
    expect(btwUitPlaatshouder("vat-pl5260250995")).toBe("PL5260250995");
    expect(btwUitPlaatshouder("pending-1a2b3c4d")).toBeUndefined();
    expect(btwUitPlaatshouder("12345678")).toBeUndefined();
    expect(btwUitPlaatshouder(null)).toBeUndefined();
  });
});

describe("partijRegels zonder echt KVK-nummer", () => {
  it("toont geen KVK-regel maar het btw-nummer", () => {
    const regels = partijRegels({ naam: "Jan Voorbeeld", postcode: "00-001", plaats: "Warszawa", land: "PL", kvk: "vat-PL5260250995", btw: "PL5260250995" });
    expect(regels.join("\n")).not.toMatch(/KVK/i);
    expect(regels.join("\n")).not.toContain("vat-");
    expect(regels).toContain("Btw-id PL5260250995");
  });

  it("haalt het btw-nummer uit de plaatshouder als het profiel het niet apart heeft", () => {
    const regels = partijRegels({ naam: "Jan", kvk: "vat-PL5260250995" });
    expect(regels).toEqual(["Btw-id PL5260250995"]);
  });

  it("een werkelijke KVK-regel blijft zoals hij was", () => {
    expect(partijRegels({ naam: "Bakkerij", kvk: "12345678", btw: "NL001234567B01" })).toEqual(["KVK 12345678", "Btw-id NL001234567B01"]);
  });

  it("een plaatshouder zonder btw-nummer geeft helemaal niets", () => {
    expect(partijRegels({ naam: "Jan", kvk: "pending-1a2b3c4d" })).toEqual([]);
  });
});

describe("werkerPartij", () => {
  it("Poolse zzp'er met een EU-btw-nummer: persoonsnaam, geen KVK, wel btw", () => {
    const p = werkerPartij(poolsBron);
    expect(p.naam).toBe("Jan Voorbeeld");
    expect(p.kvk).toBeUndefined();
    expect(p.btw).toBe("PL5260250995");
    expect(p.land).toBe("PL");
    expect(p.postcode).toBe("00-001");
    expect(partijRegels(p).join("\n")).not.toMatch(/KVK|vat-/);
  });

  it("de bedrijfsnaam die de werker invulde gaat voor de persoonsnaam", () => {
    expect(werkerPartij({ ...poolsBron, bedrijfsnaam: "  Voorbeeld Bouw  " }).naam).toBe("Voorbeeld Bouw");
    expect(werkerPartij({ ...poolsBron, bedrijfsnaam: "   " }).naam).toBe("Jan Voorbeeld");
    expect(werkerPartij({ ...poolsBron, bedrijfsnaam: null }).naam).toBe("Jan Voorbeeld");
  });

  it("de handelsnaam uit het Handelsregister gaat voor de bedrijfsnaam, dan de juridische naam", () => {
    const reg = { street: "Hoofdstraat", houseNumber: "1", postalCode: "9641 NG", city: "Veendam", country: "NL", tradeName: "De Korst", legalName: "Korst Holding" };
    const nl = { ...poolsBron, kvkNumber: "12345678", vatNumber: "NL001234567B01", country: "NL", bedrijfsnaam: "Eigen naam" };
    expect(werkerPartij({ ...nl, companyRegistration: reg }).naam).toBe("De Korst");
    expect(werkerPartij({ ...nl, companyRegistration: { ...reg, tradeName: null } }).naam).toBe("Korst Holding");
    expect(werkerPartij({ ...nl, companyRegistration: { ...reg, tradeName: null, legalName: null } }).naam).toBe("Eigen naam");
  });

  it("met een echt KVK-nummer blijft de KVK-regel op de factuur", () => {
    const p = werkerPartij({ ...poolsBron, kvkNumber: "12345678", vatNumber: "NL001234567B01", country: "NL" });
    expect(p.kvk).toBe("12345678");
    expect(partijRegels(p)).toContain("KVK 12345678");
    expect(partijRegels(p)).toContain("Btw-id NL001234567B01");
  });

  it("met de KOR geen btw-id", () => {
    const p = werkerPartij({ ...poolsBron, kvkNumber: "12345678", vatNumber: "NL001234567B01", country: "NL", zonderBtw: true });
    expect(p.btw).toBeUndefined();
    expect(partijRegels(p).join("\n")).not.toMatch(/Btw-id/);
  });

  it("zonder btw-nummer op het profiel komt het btw-nummer uit de plaatshouder", () => {
    expect(werkerPartij({ ...poolsBron, vatNumber: null }).btw).toBe("PL5260250995");
  });
});

describe("e-factuur van een werker zonder KVK-nummer", () => {
  const basis: UblFactuur = {
    nummer: "ZF-SB-2026-000007",
    soort: "selfbilling",
    datum: "2026-12-16",
    vervaldatum: "2026-12-30",
    verkoper: { naam: "Jan Voorbeeld", btw: "PL5260250995", adres: { postcode: "00-001", land: "PL" } },
    koper: { naam: "Brasserie Het Plein", kvk: "87654321", btw: "NL987654321B01", adres: { straat: "Plein 2", postcode: "3011 AB", plaats: "Rotterdam", land: "NL" } },
    regels: [{ omschrijving: "Bediening - 2026-12-10", aantal: 8, eenheid: "HUR", prijsCents: 3000, bedragCents: 24000 }],
    subtotaalCents: 24000,
    btwCents: 0,
    totaalCents: 24000,
    btwCategorie: "AE",
    btwPercentage: 0,
    betaalreferentie: "ZF-SB-2026-000007",
    koperReferentie: "Kostenplaats keuken",
  };

  it("geen KVK-nummer (schema 0106) bij de verkoper, wel het btw-nummer", () => {
    const xml = bouwUbl(basis);
    const verkoper = xml.slice(xml.indexOf("<cac:AccountingSupplierParty>"), xml.indexOf("</cac:AccountingSupplierParty>"));
    expect(verkoper).toContain("PL5260250995");
    expect(verkoper).not.toContain('schemeID="0106"');
    expect(verkoper).not.toContain("vat-");
    // de koper heeft wel zijn KVK-nummer
    const koper = xml.slice(xml.indexOf("<cac:AccountingCustomerParty>"), xml.indexOf("</cac:AccountingCustomerParty>"));
    expect(koper).toContain('schemeID="0106"');
  });

  it("een nep-KVK van de plaatshouder zou een Peppol-adres 0106 opleveren; zonder KVK niet", () => {
    expect(peppolAdres(basis.verkoper)).toBeNull();
  });

  it("de e-factuur bouwt de verkoper met werkerPartij (geen kvkNumber rechtstreeks)", () => {
    const bron = lees("lib/efactuur/factuur.ts");
    expect(bron).toContain("werkerPartij(");
    expect(bron).not.toContain("kvk: fp.kvkNumber");
    expect(bron).toContain("...(afzender.kvk ? { kvk: afzender.kvk } : {})");
  });
});

describe("factuur-pdf van een werker zonder KVK-nummer", () => {
  it("gebruikt werkerPartij en zet het KVK-nummer van het profiel niet zelf in de afzender", () => {
    const bron = lees("lib/pdf/documents.ts");
    expect(bron).toContain("werkerPartij(");
    expect(bron).not.toContain("kvk: fp.kvkNumber");
    // de bedrijfsnaam van de werker komt uit zijn fiscale gegevens
    expect(bron).toContain("getFiscal(fp.userId)");
  });

  it("ook de overeenkomst van opdracht zet geen plaatshouder als KVK-nummer in de tekst", () => {
    const bron = lees("lib/pdf/documents.ts");
    expect(bron).toContain("kvkOpFactuur(a.freelancerKvkNumber)");
    expect(bron).not.toContain("(KVK ${a.freelancerKvkNumber})");
  });

  it("de factuur-partijen-helper zegt nergens 'KVK vat-'", () => {
    const bron = lees("lib/billing/factuur-partijen.ts");
    expect(bron).not.toMatch(/`KVK \$\{p\.kvk/);
    expect(bron).toContain("kvkOpFactuur(p.kvk)");
  });
});

describe("vermelding bij verlegde btw op de factuur van de werker", () => {
  const basisInvoer = {
    timesheetId: "cltimesheet0000000000000000",
    billableMinutes: 480,
    hourlyRateCents: 3000,
    freelancerId: "clfreelancer000000000000000",
    recipientTenantId: "cltenant00000000000000000000",
    platformTenantId: "clplatform0000000000000000000",
    shiftTitle: "Bediening",
    workedOn: new Date("2026-12-10T09:00:00Z"),
    freelancerInvoiceNumber: "ZF-SB-2026-000007",
    platformInvoiceNumber: "ZF-PF-2026-000007",
  };

  it("de tekst is de wettelijke verwijzing naar artikel 44 en 196", () => {
    expect(WERKER_VERLEGD_VERMELDING).toBe("Btw verlegd – art. 44 en 196 Btw-richtlijn 2006/112/EG");
  });

  it("Poolse werker met een geldig btw-nummer voor een Nederlands bedrijf: btw verlegd, met de vermelding", () => {
    const r = buildReverseBillingInvoices({ ...basisInvoer, freelancerCountry: "PL", recipientCountry: "NL", freelancerVatValid: true });
    expect(r.freelancerInvoice.vatTreatment).toBe("REVERSE_CHARGE");
    expect(r.freelancerInvoice.vatCents).toBe(0);
    expect(r.freelancerInvoice.lines[0]?.description).toContain(WERKER_VERLEGD_VERMELDING);
    expect(r.freelancerInvoice.lines[0]?.description).toContain("Bediening - 2026-12-10");
  });

  it("de extra-kostenregel krijgt de vermelding niet erbij", () => {
    const r = buildReverseBillingInvoices({
      ...basisInvoer,
      freelancerCountry: "PL",
      recipientCountry: "NL",
      freelancerVatValid: true,
      extraCostsGrossCents: 5000,
      extraCostsNote: "Parkeren",
    });
    expect(r.freelancerInvoice.lines[1]?.description).not.toContain(WERKER_VERLEGD_VERMELDING);
  });

  it("een Nederlandse werker met 21% btw krijgt de vermelding niet", () => {
    const r = buildReverseBillingInvoices({ ...basisInvoer, freelancerCountry: "NL", recipientCountry: "NL", freelancerVatValid: true });
    expect(r.freelancerInvoice.vatTreatment).toBe("STANDARD_RATE");
    expect(r.freelancerInvoice.lines[0]?.description).not.toContain("Btw verlegd");
  });

  it("zonder geldig btw-nummer is er niets verlegd en dus ook geen vermelding", () => {
    const r = buildReverseBillingInvoices({ ...basisInvoer, freelancerCountry: "PL", recipientCountry: "NL", freelancerVatValid: false });
    expect(r.freelancerInvoice.vatTreatment).toBe("OUT_OF_SCOPE");
    expect(r.freelancerInvoice.lines[0]?.description).not.toContain("Btw verlegd");
  });

  it("de platformfactuur aan het bedrijf houdt zijn eigen vermelding (alleen Belgisch bedrijf)", () => {
    const r = buildReverseBillingInvoices({ ...basisInvoer, freelancerCountry: "PL", recipientCountry: "NL", freelancerVatValid: true });
    expect(r.platformFeeInvoice.lines[0]?.description).not.toContain(WERKER_VERLEGD_VERMELDING);
  });
});
