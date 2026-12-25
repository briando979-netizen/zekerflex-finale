import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BEDRIJF } from "@/lib/marketing/bedrijfsgegevens";

describe("officiële bedrijfsgegevens op de contactpagina", () => {
  it("noemt de juridische naam, het dossiernummer en het register van Delaware", () => {
    expect(BEDRIJF.naam).toBe("zekerflex, Inc.");
    expect(BEDRIJF.dossiernummer).toMatch(/^\d{7,8}$/);
    const url = new URL(BEDRIJF.registerUrl);
    expect(url.protocol).toBe("https:");
    expect(url.hostname.endsWith("delaware.gov")).toBe(true);
  });

  it("bevat geen woonadres van de bestuurder, alleen het officiële adres in Delaware", () => {
    const alles = JSON.stringify(BEDRIJF).toLowerCase();
    for (const prive of ["veendam", "bosscher", "9641", "netherlands", "nederland"]) expect(alles).not.toContain(prive);
    expect(BEDRIJF.registeredAgentAdres).toMatch(/DE 19713/);
  });

  it("noemt ook de Nederlandse KvK-inschrijving (18 dec 2026), zonder adres", () => {
    expect(BEDRIJF.handelsnaam).toBe("ZekerFlex");
    expect(BEDRIJF.kvk).toMatch(/^\d{8}$/);
    expect(BEDRIJF.vestigingsnummer).toMatch(/^\d{12}$/);
    const url = new URL(BEDRIJF.kvkUrl);
    expect(url.protocol).toBe("https:");
    expect(url.hostname.endsWith("kvk.nl")).toBe(true);
  });

  // 25 dec 2026 (eigenaar: "zelfde als Temper"): niet meer in de voettekst, wel altijd op /contact (het KvK-nummer moet
  // op de site te vinden zijn); de voettekst linkt naar /contact
  it("de contactpagina toont deze gegevens altijd en linkt veilig naar beide registers", () => {
    const contact = readFileSync(join(process.cwd(), "app/(marketing)/contact/page.tsx"), "utf8");
    for (const veld of ["BEDRIJF.naam", "BEDRIJF.dossiernummer", "BEDRIJF.registerUrl", "BEDRIJF.kvk}", "BEDRIJF.vestigingsnummer", "BEDRIJF.kvkUrl"]) {
      expect(contact, veld).toContain(veld);
    }
    expect(contact).toMatch(/href=\{BEDRIJF\.kvkUrl\} target="_blank" rel="noopener noreferrer"/);
    // buiten de onderdelen van de Site-ontwerper, zodat niemand het blok kan uitzetten
    expect(contact.indexOf("BEDRIJF.kvk}")).toBeGreaterThan(contact.indexOf("zichtbaar.map((id)"));
  });

  it("de voettekst noemt geen register- of KvK-gegevens meer, maar linkt wel naar /contact", async () => {
    const footer = readFileSync(join(process.cwd(), "components/marketing/SiteFooter.tsx"), "utf8");
    expect(footer).not.toContain("BEDRIJF");
    expect(footer).not.toMatch(/KvK-nummer|dossiernummer/);
    const { STANDAARD_KOLOMMEN } = await import("@/lib/ontwerp/menu");
    expect(STANDAARD_KOLOMMEN.flatMap((k) => k.links).some((l) => l.href === "/contact")).toBe(true);
  });
});
