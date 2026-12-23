import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_PAGINA } from "@/lib/marketing/app-pagina";

// /app (23 dec 2026): uitleg en vragen onder de downloadknoppen. Eerlijk: geen bedragen, geen beloftes, en nergens de bewering
// dat ZekerFlex een uitzendbureau is.
const alles = (): string[] => [
  APP_PAGINA.watKop,
  APP_PAGINA.watIntro,
  ...APP_PAGINA.punten.flat(),
  APP_PAGINA.voorWieKop,
  ...APP_PAGINA.voorWie.flat(),
  APP_PAGINA.faqKop,
  ...APP_PAGINA.faq.flatMap((v) => [v.q, v.a]),
];

describe("/app: uitleg onder de knoppen", () => {
  it("noemt de zoekwoorden waarop de pagina getoond wordt", () => {
    const tekst = alles().join("\n").toLowerCase();
    expect(tekst).toContain("flexwerk-app");
    expect(tekst).toContain("uitzendbureau");
    expect(tekst).toContain("iphone en android");
  });

  it("belooft niets: geen bedragen, geen aantallen, geen snelheid", () => {
    for (const zin of alles()) {
      expect(zin, zin).not.toMatch(/€|\d+ (klussen|diensten|werkers)|gegarandeerd|altijd werk|binnen \d+/i);
    }
    expect(APP_PAGINA.faq.find((v) => /uitzendbureau/.test(v.q))?.a).toMatch(/^Nee\./);
  });

  it("elke vraag is uniek en elke link is een eigen pad", () => {
    const vragen = APP_PAGINA.faq.map((v) => v.q);
    expect(new Set(vragen).size).toBe(vragen.length);
    for (const v of APP_PAGINA.faq) expect(v.q).toMatch(/\?$/);
    for (const [href] of APP_PAGINA.links) expect(href).toMatch(/^\/[a-z0-9/-]+$/);
  });

  it("de pagina tekent de uitleg en zet de vragen in de gestructureerde gegevens", () => {
    const pagina = readFileSync(join(process.cwd(), "app/(marketing)/app/page.tsx"), "utf8");
    expect(pagina).toContain("APP_PAGINA.punten");
    expect(pagina).toContain('"@type": "FAQPage"');
    expect(pagina).toContain("<AppDownload standalone />");
  });
});
