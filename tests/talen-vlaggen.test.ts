import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCALE_LABELS, LOCALES, TAAL_VLAG } from "@/lib/i18n/config";

// 25 dec 2026 (eigenaar): "ik wil vanaf nu dat de talen een vlag krijgen van het land". Elke taalkiezer toont LOCALE_LABELS,
// dus de vlag staat daar vooraan. Windows tekent vlag-emoji niet zelf: het eigen lettertype in app/fonts.css doet dat.

const lees = (pad: string) => readFileSync(pad, "utf8");

describe("vlaggen bij de talen", () => {
  it("elke taal heeft een vlag van twee landletters, en die staat vooraan in de kiezertekst", () => {
    for (const l of LOCALES) {
      expect([...TAAL_VLAG[l]].length, l).toBe(2);
      expect(TAAL_VLAG[l], l).toMatch(/^[\u{1F1E6}-\u{1F1FF}]{2}$/u);
      expect(LOCALE_LABELS[l].startsWith(`${TAAL_VLAG[l]} `), l).toBe(true);
    }
    expect(TAAL_VLAG.nl).toBe("🇳🇱");
    expect(TAAL_VLAG.en).toBe("🇬🇧");
    expect(TAAL_VLAG.uk).toBe("🇺🇦");
  });

  it("het vlaggenlettertype staat zelf gehost, alleen voor de vlaggen, vooraan in de lettertypes van de site", () => {
    const css = lees("app/fonts.css");
    const bestand = /url\(\/fonts\/(twemoji-country-flags\.[0-9a-f]{8}\.woff2)\)/.exec(css)?.[1];
    expect(bestand).toBeDefined();
    expect(existsSync(`public/fonts/${bestand}`)).toBe(true);
    expect(css).toContain("unicode-range: u+1f1e6-1f1ff");
    expect(css).toContain('--font-sans: "Twemoji Country Flags", "Instrument Sans"');
    expect(css).toContain('--font-display: "Twemoji Country Flags", "Bricolage Grotesque"');
    // de vlaggen zijn Twemoji onder CC-BY 4.0: de naamsvermelding hoort erbij
    expect(lees("public/fonts/README.txt")).toMatch(/Twemoji[\s\S]*CC-BY 4\.0/);
  });

  it("geen losse vlaggetjes meer in een kiezer (anders twee vlaggen)", () => {
    expect(lees("components/app/EmployerShell.tsx")).not.toContain('code === "nl" ? "🇳🇱 "');
  });
});
