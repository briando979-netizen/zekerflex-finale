import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { veiligeLink } from "@/lib/ontwerp/veilige-link";
import { veiligeLink as veiligeLinkPaginas } from "@/lib/ontwerp/paginas";

// De openbare site laadt in de browser geen code van de apps of van de site-ontwerper (28 dec 2026, meting op de voorpagina met
// een trage telefoon: eerste beeld pas na ±5,4 s). Twee lekken gevonden:
// - de taalkeuze (SiteTaal, TaalStartLink) haalde setLocale uit components/i18n/I18nProvider.tsx en kreeg zo de hele
//   Nederlandse woordenlijst van de werkgeversapp mee (lib/i18n/dictionaries.ts, 176 KB, ±60 KB ingepakt);
// - het menu en de aankondigingsbalk haalden veiligeLink uit lib/ontwerp/paginas.ts en kregen zo alle bouwstenen van de
//   site-ontwerper mee (87 KB).
// Deze bewaker staat in tests/bewakers.json: hij doorzoekt components/marketing.

const ROOT = process.cwd();
const lees = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const ZWAAR = [
  '"@/components/i18n/I18nProvider"',
  '"@/components/i18n/useFT"',
  '"@/lib/i18n/dictionaries"',
  '"@/lib/i18n/dictionary-en"',
  '"@/lib/i18n/freelancer"',
  '"@/lib/ontwerp/paginas"',
];

function klientBestanden(map: string): string[] {
  const uit: string[] = [];
  for (const e of readdirSync(path.join(ROOT, map), { withFileTypes: true })) {
    const rel = `${map}/${e.name}`;
    if (e.isDirectory()) uit.push(...klientBestanden(rel));
    else if (/\.tsx?$/.test(e.name) && /^\s*["']use client["']/.test(lees(rel))) uit.push(rel);
  }
  return uit;
}

describe("de openbare site blijft licht in de browser", () => {
  it("geen klantcomponent van de openbare site importeert de woordenlijsten van de apps of de site-ontwerper", () => {
    const bestanden = klientBestanden("components/marketing");
    expect(bestanden.length).toBeGreaterThan(10);
    const fout = bestanden.flatMap((f) => ZWAAR.filter((z) => lees(f).includes(`from ${z}`)).map((z) => `${f} → ${z}`));
    expect(fout).toEqual([]);
  });

  it("het menu en de aankondigingsbalk (ook in de browser) halen veiligeLink uit het lichte bestand", () => {
    for (const f of ["lib/ontwerp/hoofdmenu.ts", "lib/ontwerp/balk.ts"]) {
      expect(lees(f), f).not.toContain('from "@/lib/ontwerp/paginas"');
      expect(lees(f), f).toContain('from "@/lib/ontwerp/veilige-link"');
    }
    expect(lees("lib/ontwerp/veilige-link.ts")).not.toMatch(/^import /m);
  });

  it("de taalkeuze staat in een eigen bestand zonder woordenlijst; I18nProvider geeft hem door", () => {
    expect(lees("lib/i18n/taal-keuze.ts")).not.toMatch(/^import .*(dictionar|freelancer)/m);
    expect(lees("components/i18n/I18nProvider.tsx")).toContain('export { bewaarTaalKeuze, setLocale } from "@/lib/i18n/taal-keuze";');
    expect(lees("components/marketing/SiteTaal.tsx")).toContain('import { setLocale } from "@/lib/i18n/taal-keuze";');
  });

  it("veiligeLink doet hetzelfde als voorheen, ook via lib/ontwerp/paginas", () => {
    expect(veiligeLinkPaginas).toBe(veiligeLink);
    expect(veiligeLink("/klussen")).toBe("/klussen");
    expect(veiligeLink("//kwaad.example")).toBe("");
    expect(veiligeLink("javascript:alert(1)")).toBe("");
    expect(veiligeLink("https://zekerflex.com/a b")).toBe("");
    expect(veiligeLink(" https://zekerflex.com/app ")).toBe("https://zekerflex.com/app");
    expect(veiligeLink("mailto:info@zekerflex.com")).toBe("mailto:info@zekerflex.com");
    expect(veiligeLink("tel:+31 970 102 51797")).toBe("tel:+31 970 102 51797");
    expect(veiligeLink(42)).toBe("");
  });
});
