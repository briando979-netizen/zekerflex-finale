import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VACATURES, VACATURE_TELEFONISCH, VACATURE_VERKOPER, vacatureJsonLd, vacaturePad, vacaturePlaats, vulVacature } from "@/lib/marketing/werken-bij";
import * as WERVING from "@/lib/marketing/verkopers-werving";
import { SALES_PARTNER } from "@/lib/sales-partner";
import { MODEL_C } from "@/lib/sales-partners/model";

// De vacatures van ZekerFlex zelf (26 dec 2026, /werken-bij). Een vacature belooft precies wat het salesdashboard
// uitbetaalt, heeft een eigen pagina, staat in de sitemap en levert een JobPosting die Google Vacatures accepteert.
const ROOT = process.cwd();
const lees = (f: string) => readFileSync(path.join(ROOT, f), "utf8");

describe("vacatures op zekerflex.com", () => {
  it("elke vacature noemt het bedrag en de uren uit MODEL_C, zonder losse plaatshouders", () => {
    expect(SALES_PARTNER.perLeadEur).toBe(MODEL_C.bonusCents / 100);
    for (const v of VACATURES) {
      const alles = [v.kort, v.beloning, ...v.watBiedenWij].map(vulVacature).join("\n");
      expect(alles, v.slug).toContain(`€ ${(MODEL_C.bonusCents / 100).toFixed(0)}`);
      expect(alles, v.slug).toContain(`${MODEL_C.naGewerkteUren}`);
      expect(alles, v.slug).not.toMatch(/\{\w+\}/);
    }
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

  it("de thuiswerkvacature is TELECOMMUTE binnen Nederland, zonder adres (zo wil Google het)", () => {
    const ld = vacatureJsonLd(VACATURE_TELEFONISCH, "https://zekerflex.com");
    expect(ld.jobLocationType).toBe("TELECOMMUTE");
    expect(ld.applicantLocationRequirements).toEqual({ "@type": "Country", name: "NL" });
    expect(ld.jobLocation).toBeUndefined();
    expect(ld.url).toBe("https://zekerflex.com/werken-bij/telefonisch-verkoper");
    expect(vacaturePlaats(VACATURE_TELEFONISCH)).toMatch(/vanuit huis/i);
    expect(vacaturePlaats(VACATURE_VERKOPER)).toBe("Amsterdam · Rotterdam");
  });

  it("de slugs zijn uniek", () => {
    expect(new Set(VACATURES.map((v) => v.slug)).size).toBe(VACATURES.length);
  });

  it("het menu wijst Werken bij ons naar het vacatureoverzicht", () => {
    expect(lees("lib/marketing/site-nav.ts")).toContain('href: "/werken-bij"');
    expect(lees("lib/ontwerp/menu.ts")).toContain('{ href: "/werken-bij", label: vt("Werken bij ons") }');
  });
});

// 27 dec 2026 (eigenaar: "zo eentje als salesprofessionals.eu"): /werken-bij is de wervingspagina voor verkopers. Wat daar
// staat, moet gelijk zijn aan het belpakket dat kandidaten krijgen: bedragen alleen via {bedrag}/{uren} (MODEL_C), geen
// verzonnen reviews of aantallen, en een rekenvoorbeeld dat zegt dat het geen belofte is.
describe("de wervingspagina /werken-bij", () => {
  const teksten = JSON.stringify(Object.values(WERVING));
  const pagina = lees("app/(marketing)/werken-bij/page.tsx");

  it("geen los bedrag in de teksten: alleen {bedrag}, zodat de pagina nooit iets anders zegt dan het dashboard uitbetaalt", () => {
    expect(teksten).not.toMatch(/€\s?\d/);
    expect(pagina).not.toMatch(/tx\("[^"]*€\s?\d/);
    expect(teksten).toContain("{bedrag}");
  });

  it("geen verzonnen reviews, sterren of aantallen verkopers", () => {
    const alles = (teksten + pagina).toLowerCase();
    expect(alles).not.toMatch(/\d[,.]\d\s*(op|sterren|\/\s*5)|google-?review|trustpilot|\d+\+?\s*(verkopers|salesprofessionals)/);
  });

  it("het rekenvoorbeeld zegt dat het geen belofte is, en de test belooft geen baan", () => {
    expect(WERVING.REKEN_TEKSTEN.geenBelofte).toMatch(/geen belofte/i);
    expect(WERVING.CHECK_VRAGEN).toHaveLength(3);
    expect(lees("components/marketing/VerkoperCheck.tsx")).not.toMatch(/fetch\(/);
  });

  it("de pagina heeft de test, het rekenvoorbeeld, alle vacatures en de knop naar het formulier", () => {
    for (const stuk of ["<VerkoperCheck", "<VerkoperRekenhulp", "VACATURES.map", "SOLLICITEER_PAD", 'id="vacatures"', 'id="verdiensten"']) {
      expect(pagina, stuk).toContain(stuk);
    }
    expect(WERVING.SOLLICITEER_PAD).toBe(`${vacaturePad(VACATURE_VERKOPER)}#aanmelden`);
    expect(lees("components/marketing/SalesPartnerForm.tsx")).toContain('id="aanmelden"');
  });

  it("de clientonderdelen krijgen al hun zinnen via <SiteZinnen>", () => {
    for (const f of ["components/marketing/VerkoperCheck.tsx", "components/marketing/VerkoperRekenhulp.tsx"]) {
      const s = lees(f);
      expect(s).toMatch(/^"use client"/);
      expect(s).not.toMatch(/@\/lib\/(prisma|kv|mail)|from "zod"/);
    }
    for (const z of [...WERVING.CHECK_VRAGEN, ...Object.values(WERVING.CHECK_TEKSTEN), ...Object.values(WERVING.REKEN_TEKSTEN)]) {
      expect(WERVING.VERKOPER_KLIENT_ZINNEN).toContain(z);
    }
  });
});
