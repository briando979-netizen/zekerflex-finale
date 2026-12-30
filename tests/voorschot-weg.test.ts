import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FREELANCER_DICTS } from "@/lib/i18n/freelancer";

// 30 dec 2026, eigenaar: "haal voorschotten weg" ("alleen voorschotten"). Het voorschot liep via ZekerFlex Bank (uit,
// BANK_AAN) en er is er nooit een uitgegeven. De werker ziet het woord nergens meer: niet op de pagina Uitbetalingen en
// niet op de knop na het indienen van de uren. Snel uitbetalen (direct of binnen 3 werkdagen) blijft.
const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("voorschot weg uit de werkersapp", () => {
  it("de pagina Uitbetalingen heeft geen voorschotblok meer, wel de keuze hoe snel", () => {
    const paneel = lees("components/app/PayoutSpeedPanel.tsx");
    expect(paneel).not.toMatch(/requestAdvance|eyebrowAdvance|advTitle|t\.request\b|BANK_AAN/);
    expect(paneel).toContain("t.speedTitle");
  });

  it("de knop na het indienen heet gewoon uitbetalingen", () => {
    const formulier = lees("components/app/TimesheetSubmitForm.tsx");
    expect(formulier).toContain("T.naarUitbetalingen");
    expect(formulier).not.toContain("payoutsAndAdvance");
  });

  it("de nieuwe knoptekst noemt in geen enkele taal een voorschot", () => {
    for (const [taal, dict] of Object.entries(FREELANCER_DICTS)) {
      const tekst = dict.ts.naarUitbetalingen;
      expect(tekst, taal).toBeTruthy();
      expect(tekst, taal).not.toMatch(/voorschot|advance|zaliczk|avans|аванс/i);
    }
  });
});
