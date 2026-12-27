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

// 27 dec 2026 (eigenaar): op de telefoon lagen het pijltje en de chatknop helemaal onderaan over de juridische links.
// Tailwind-stap = 4 px: bottom-24 = 96, h-11 = 44, bottom-5 = 20, h-14 = 56.
describe("naar boven: de voettekst houdt de laatste regel vrij van de vaste knoppen", () => {
  const voet = lees("components/marketing/SiteFooter.tsx");
  const chat = lees("components/marketing/ChatWidget.tsx");
  const knop = lees("components/marketing/NaarBoven.tsx");

  it("onder lg genoeg ruimte onder de laatste regel, vanaf lg weer gewoon", () => {
    const m = /pb-\[(\d+)px\] pt-6 [^"]*lg:pb-6/.exec(voet);
    expect(m, "onderste rij van de voettekst zonder vaste ruimte onderaan").not.toBeNull();
    const ruimte = Number(m?.[1] ?? 0);
    // verschuift het pijltje of de chatknop, dan moet deze ruimte mee
    expect(knop).toContain("fixed bottom-24 right-[26px] z-40 flex h-11 w-11");
    expect(chat).toContain("fixed bottom-5 right-5 z-50 flex h-14 w-14");
    const bovenkantPijltje = 24 * 4 + 11 * 4;
    const bovenkantChat = 5 * 4 + 14 * 4;
    expect(ruimte).toBeGreaterThan(Math.max(bovenkantPijltje, bovenkantChat));
  });
});
