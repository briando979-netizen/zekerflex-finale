import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NAAR_BOVEN_NA_SCHERMEN, toonNaarBoven } from "@/lib/marketing/naar-boven";
import { KOP_TEKSTEN } from "@/lib/marketing/kop-teksten";

// Het pijltje "naar boven" op de openbare site (26 dec 2026): verschijnt vanzelf als je ver naar beneden bent.
const lees = (p: string) => readFileSync(p, "utf8");

describe("naar boven: wanneer het pijltje verschijnt", () => {
  it("bovenaan en in het eerste anderhalve scherm niet, daarna wel", () => {
    expect(NAAR_BOVEN_NA_SCHERMEN).toBe(1.5);
    expect(toonNaarBoven(0, 800)).toBe(false);
    expect(toonNaarBoven(1200, 800)).toBe(false);
    expect(toonNaarBoven(1201, 800)).toBe(true);
    expect(toonNaarBoven(5000, 800)).toBe(true);
  });

  it("zonder venstermaat (0 of onzin) nooit", () => {
    expect(toonNaarBoven(5000, 0)).toBe(false);
    expect(toonNaarBoven(5000, Number.NaN)).toBe(false);
  });
});

describe("naar boven: op de site", () => {
  const knop = lees("components/marketing/NaarBoven.tsx");

  it("staat in de layout van de openbare site", () => {
    const layout = lees("app/(marketing)/layout.tsx");
    expect(layout).toContain('import { NaarBoven } from "@/components/marketing/NaarBoven";');
    expect(layout).toContain("<NaarBoven />");
  });

  it("ligt recht boven de chatknop en een laag lager dan de chat, en wijkt voor de bezoekerstip", () => {
    expect(knop).toContain("fixed bottom-24 right-[26px] z-40");
    expect(knop).toContain("[html[data-tip-open]_&]:invisible");
    // verborgen = onzichtbaar (dus ook niet met de tab te bereiken), niet alleen doorzichtig
    expect(knop).toContain('"invisible translate-y-2 opacity-0"');
  });

  it("is een echte knop met een label in de taal van de site", () => {
    expect(knop).toContain('type="button"');
    expect(knop).toContain("aria-label={tx(KOP_TEKSTEN.naarBoven)}");
    expect(KOP_TEKSTEN.naarBoven).toBe("Naar boven");
  });

  it("scrollt via scroll-behavior van de pagina (meteen bij minder beweging), zonder eigen 'smooth'", () => {
    expect(knop).toContain("window.scrollTo({ top: 0 })");
    expect(knop).not.toContain('behavior: "smooth"');
  });
});
