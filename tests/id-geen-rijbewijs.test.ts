import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// 15 dec 2026, eigenaar: "zorg bij verificatie van zekerflex dat geen rijbewijs mag en het zelf uploaden haal dat weg".
// Een rijbewijs is geen geldig identiteitsbewijs voor werk; alleen paspoort of ID-kaart (en een verblijfsdocument via de
// buitenlandse route). Je ID gaat alleen via de ID-scan, nooit als los bestand. Bewaakt de bron op alle ingangen.
const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");

describe("ID-controle: geen rijbewijs", () => {
  it("de scan biedt alleen ID-kaart en paspoort aan, ook via de QR-code op de telefoon", () => {
    const scan = lees("components/app/IdScan.tsx");
    expect(scan).toContain('{(["ID_CARD", "PASSPORT"] as const).map((d) => (');
    expect(scan).not.toContain('"ID_CARD", "PASSPORT", "DRIVERS_LICENSE"');
    expect(scan).not.toContain("s.rijbewijsUitleg");
  });

  it("de server weigert een rijbewijs bij het insturen, ook na een overdracht naar de telefoon", () => {
    for (const f of ["app/api/onboarding/route.ts", "app/api/id-overdracht/klaar/route.ts"]) {
      const bron = lees(f);
      expect(bron, f).toContain('z.enum(["PASSPORT", "ID_CARD"]');
      expect(bron, f).not.toMatch(/z\.enum\(\[[^\]]*DRIVERS_LICENSE/);
    }
  });

  it("Stripe en de digitale wallet vragen geen rijbewijs", () => {
    expect(lees("lib/kyc/stripe-identity.ts")).not.toContain('"driving_license"]');
    expect(lees("lib/kyc/stripe-identity.ts")).toContain('allowed_types: ["id_card", "passport"]');
    expect(lees("lib/kyc/wallet.ts")).not.toContain("DocumentType.MOBILE_DRIVERS_LICENSE");
  });

  it("de uitleg noemt het rijbewijs niet meer (vijf eigen talen en de machinetalen)", () => {
    const auth = lees("lib/i18n/auth.ts");
    for (const zin of ["paspoort of rijbewijs", "passport or driving licence", "lub prawa jazdy oraz", "sau a permisului", "або посвідчення водія"]) expect(auth, zin).not.toContain(zin);
    for (const taal of ["bg", "cs", "de", "el", "es", "fr", "hr", "hu", "it", "lt", "lv", "pt", "ru", "sk", "tr"]) {
      const regel = lees(`lib/i18n/gen/auth.${taal}.ts`).split("\n").find((r) => r.includes("\"stripeInfo\"")) ?? "";
      expect(regel.length, taal).toBeGreaterThan(40);
      expect(regel, taal).not.toMatch(/Führerschein|permis de conduire|patente|carné de conducir|carta de condução|řidičský|vodičský|vozačk|jogosítvány|vairuotojo|autovadītāja|водительск|шофьорск|ehliyet|διπλώματος/);
    }
  });

  it("de beeldcontrole keurt een rijbewijs af", () => {
    const vision = lees("lib/kyc/vision.ts");
    expect(vision).toContain("(paspoort of ID-kaart)");
    expect(vision).toContain("of als het een rijbewijs is");
  });
});

describe("ID-controle: zelf uploaden is weg", () => {
  it("een ID-bestand uploaden wordt door de server geweigerd", () => {
    expect(lees("app/api/me/documents/route.ts")).toContain('if (kind === "id") throw AppError.validation(');
  });

  it("geen keuze \"Zelf de foto maken\" bij de ID-stap", () => {
    const kaarten = lees("components/app/WieBenJijIdKaarten.tsx");
    expect(kaarten).not.toContain('"zelf")');
    expect(kaarten).not.toContain("id-start-nl-zelf");
    expect(kaarten).not.toContain("id-start-eu-zelf");
  });
});
