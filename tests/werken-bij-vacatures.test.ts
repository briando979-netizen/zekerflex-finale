import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VACATURES, VACATURE_VERKOPER, vacatureJsonLd, vacaturePad, vulVacature } from "@/lib/marketing/werken-bij";
import { SALES_PARTNER } from "@/lib/sales-partner";
import { MODEL_C } from "@/lib/sales-partners/model";

// De vacatures van ZekerFlex zelf (26 dec 2026, /werken-bij). Een vacature belooft precies wat het salesdashboard
// uitbetaalt, heeft een eigen pagina, staat in de sitemap en levert een JobPosting die Google Vacatures accepteert.
const ROOT = process.cwd();
const lees = (f: string) => readFileSync(path.join(ROOT, f), "utf8");

describe("vacatures op zekerflex.com", () => {
  it("de verkoper noemt het bedrag en de uren uit MODEL_C, zonder losse plaatshouders", () => {
    expect(SALES_PARTNER.perLeadEur).toBe(MODEL_C.bonusCents / 100);
    const alles = [VACATURE_VERKOPER.kort, VACATURE_VERKOPER.beloning, ...VACATURE_VERKOPER.watBiedenWij].map(vulVacature).join("\n");
    expect(alles).toContain(`€ ${(MODEL_C.bonusCents / 100).toFixed(0)}`);
    expect(alles).toContain(`${MODEL_C.naGewerkteUren}`);
    expect(alles).not.toMatch(/\{\w+\}/);
  });

  it("geen gratis maand, geen vast loon en geen bank in de vacature (dat klopt niet voor een verkoper)", () => {
    const tekst = JSON.stringify(VACATURES).toLowerCase();
    expect(tekst).not.toMatch(/gratis (eerste )?maand|vast loon gegarandeerd|zekerflex bank|uurloon van/);
  });

  it("elke vacature heeft een eigen pagina met canonical en staat in de sitemap", () => {
    const sitemap = lees("app/sitemap.ts");
    expect(sitemap).toContain('entry("/werken-bij",');
    for (const v of VACATURES) {
      const pad = vacaturePad(v);
      const pagina = `app/(marketing)${pad}/page.tsx`;
      expect(existsSync(path.join(ROOT, pagina)), pagina).toBe(true);
      expect(lees(pagina)).toContain(`const PATH = "${pad}"`);
      expect(sitemap, pad).toContain(`entry("${pad}",`);
    }
  });

  it("de JobPosting heeft wat Google eist en geen verzonnen loon", () => {
    const ld = vacatureJsonLd(VACATURE_VERKOPER, "https://zekerflex.com");
    expect(ld["@type"]).toBe("JobPosting");
    for (const veld of ["title", "description", "datePosted", "hiringOrganization", "jobLocation"]) expect(ld[veld], veld).toBeTruthy();
    expect(ld.baseSalary).toBeUndefined();
    expect(String(ld.incentiveCompensation)).toContain("€ 30");
    expect(ld.url).toBe("https://zekerflex.com/werken-bij/verkoper");
    expect(Array.isArray(ld.jobLocation) && ld.jobLocation.length).toBe(VACATURE_VERKOPER.plaatsen.length);
    expect(String(ld.datePosted)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // HTML in de omschrijving is ontsnapt: een ' uit "zzp'er" wordt een entiteit, geen losse tag
    expect(String(ld.description)).toContain("zzp&#39;er");
    expect(String(ld.description)).not.toMatch(/<script/i);
  });

  it("het menu wijst Werken bij ons naar het vacatureoverzicht", () => {
    expect(lees("lib/marketing/site-nav.ts")).toContain('href: "/werken-bij"');
    expect(lees("lib/ontwerp/menu.ts")).toContain('{ href: "/werken-bij", label: vt("Werken bij ons") }');
  });
});
