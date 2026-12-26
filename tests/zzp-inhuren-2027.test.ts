import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { tariefgrensCents } from "@/lib/zzp/tariefgrens";

// De landingspagina voor bedrijven over de regels van 2027 (26 dec 2026, /zzp-inhuren-2027; de QR-codes van de
// advertenties "regels 2027" wijzen hierheen). Het bedrag komt uit lib/zzp/tariefgrens.ts, de pagina staat in de
// sitemap en belooft nergens dat werken via ZekerFlex "DBA-proof" of zonder risico is (Reclamecode, art. 6:194 BW).
const ROOT = process.cwd();
const lees = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
const PAGINA = "app/(marketing)/zzp-inhuren-2027/page.tsx";

describe("/zzp-inhuren-2027", () => {
  it("de grens van het rechtsvermoeden op 1 januari 2027 is € 39 en komt uit de tariefgrens", () => {
    expect(tariefgrensCents("2027-01-01")).toBe(3900);
    const bron = lees(PAGINA);
    expect(bron).toContain('tariefgrensCents("2027-01-01")');
  });

  it("heeft een canonical, staat in de sitemap en wordt gelinkt vanaf de pagina over de Wet DBA", () => {
    expect(lees(PAGINA)).toContain('const PATH = "/zzp-inhuren-2027"');
    expect(lees("app/sitemap.ts")).toContain('entry("/zzp-inhuren-2027",');
    expect(lees("app/(marketing)/kennis/wet-dba/page.tsx")).toContain('href: "/zzp-inhuren-2027"');
  });

  it("belooft geen DBA-proof, geen nul risico en geen bank", () => {
    const bron = lees(PAGINA).toLowerCase();
    // Het enige "dba-proof" is de vraag waarop het antwoord nee is
    expect(bron.match(/dba-proof/g)?.length ?? 0).toBe(1);
    expect(bron).toContain("is werken via zekerflex daarmee altijd dba-proof?");
    expect(bron).toMatch(/a: "nee, en dat kan geen enkel platform beloven/);
    expect(bron).not.toMatch(/geen risico|zonder risico|100% (dba|zeker|veilig)|gegarandeerd|zekerflex bank|voorschot/);
  });

  it("noemt de straffen voor betrouwbaarheid uit de regels, niet als vaste getallen", () => {
    const bron = lees(PAGINA);
    expect(bron).toContain("LATE_CANCEL_RELIABILITY_PENALTY");
    expect(bron).toContain("NO_SHOW_RELIABILITY_PENALTY");
    expect(bron).toContain("NOTICE_HOURS");
  });
});
