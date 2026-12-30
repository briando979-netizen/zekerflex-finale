import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NOG_NIET_GEREAGEERD, REACTIE_INGETROKKEN } from "@/lib/employer/kandidaat-code";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";

// 30 dec 2026, eigenaar: "Kon dit profiel niet laden" bij een werker die haar reactie net had ingetrokken. De kaart zegt nu
// wat er aan de hand is, en de route geeft daarvoor geen 403 meer (CrowdSec, AGENTS.md).
const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("ingetrokken reactie op de profielkaart", () => {
  const route = lees("app/api/werkgever/kandidaat/route.ts");
  const kaart = lees("components/app/CandidateCardButton.tsx");

  it("de route zegt 409 met een eigen code bij een ingetrokken reactie, en 423 als er nog niet is gereageerd", () => {
    expect(REACTIE_INGETROKKEN).toBe("REACTIE_INGETROKKEN");
    expect(NOG_NIET_GEREAGEERD).toBe("NOG_NIET_GEREAGEERD");
    expect(route).toMatch(/code: REACTIE_INGETROKKEN[\s\S]{0,160}status: 409/);
    expect(route).toMatch(/code: NOG_NIET_GEREAGEERD[\s\S]{0,160}status: 423/);
    expect(route).not.toContain("(nog) niet op deze klus gereageerd\" } }, { status: 403 }");
  });

  it("een ingetrokken reactie geeft nog steeds geen inzage in het profiel", () => {
    expect(route).toContain('opDezeKlus.some((o) => o.status !== "withdrawn") || assignCount > 0');
  });

  it("de kaart toont de eigen melding in plaats van de foutmelding", () => {
    expect(kaart).toContain("fout?.error?.code === REACTIE_INGETROKKEN");
    expect(kaart).toContain("fmt(k.reactieIngetrokken, { naam: name })");
  });

  it("de tekst staat in het Nederlands en het Engels, met de naam", () => {
    expect(nl.kandidaatKaart.reactieIngetrokken).toContain("{naam}");
    expect(nl.kandidaatKaart.reactieIngetrokken).toContain("ingetrokken");
    expect(en.kandidaatKaart.reactieIngetrokken).toContain("{naam}");
    expect(en.kandidaatKaart.reactieIngetrokken).toContain("withdrew");
  });
});
