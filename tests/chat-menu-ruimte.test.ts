import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// 29 dec 2026 (schermafbeelding eigenaar, /werkgever/berichten): het menu van een bericht klapte naar boven en werd door de
// berichtenlijst afgeknipt, en de taalkeuze bovenin toonde de vlag twee keer.
const bron = (p: string) => readFileSync(p, "utf8");

describe("menu van een chatbericht", () => {
  it("kiest de kant met de meeste ruimte binnen de berichtenlijst, niet binnen het hele scherm", () => {
    const s = bron("components/chat/MessageBubble.tsx");
    expect(s).toContain("function scrollOuder(");
    expect(s).toMatch(/const lijst = scrollOuder\(rij\)/);
    expect(s).not.toContain("window.innerHeight / 2");
  });
});

describe("taalkeuze in de werkgeversapp", () => {
  it("zet geen tweede vlag voor de lijst (elke taal heeft zijn vlag al in de naam)", () => {
    const s = bron("components/app/EmployerShell.tsx");
    expect(s).toContain("LOCALE_LABELS[code]");
    expect(s).not.toMatch(/locale === "nl" \? "🇳🇱"/);
  });
});
