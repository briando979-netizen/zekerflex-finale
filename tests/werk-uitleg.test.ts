import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// "Zo werkt het" (26 dec 2026, components/marketing/WerkUitleg.tsx): één onderdeel voor de voorpagina
// en /flexwerk. Het rekenvoorbeeld moet met zichzelf kloppen en boven het minimumuurtarief van het platform liggen, en de
// schermpjes zijn versiering (aria-hidden), zodat een schermlezer de uitleg niet dubbel voorleest.
const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");
const BRON = lees("components/marketing/WerkUitleg.tsx");
const euro = (s: string) => Number(s.replace(/[^\d,]/g, "").replace(",", "."));

describe("WerkUitleg", () => {
  it("het voorbeeld klopt: uren × tarief = totaal, de tijden passen bij de uren en het tarief ligt boven € 16,50", () => {
    const m = BRON.match(/const VOORBEELD = \{ tarief: "([^"]+)", totaal: "([^"]+)", uren: (\d+), tijd: "(\d\d):00–(\d\d):00"/);
    expect(m).not.toBeNull();
    const [, tarief = "", totaal = "", uren = "0", van = "0", tot = "0"] = m ?? [];
    expect(euro(tarief) * Number(uren)).toBeCloseTo(euro(totaal), 2);
    expect(Number(tot) - Number(van)).toBe(Number(uren));
    expect(euro(tarief)).toBeGreaterThanOrEqual(16.5);
  });

  it("alleen /flexwerk gebruikt nog het gedeelde onderdeel; de voorpagina niet meer (28 dec 2026, eigenaar)", () => {
    // "Zo werkt het" is op 28 dec van de voorpagina gehaald (eigenaar) en komt niet terug; op /flexwerk blijft het.
    expect(lees("app/(marketing)/flexwerk/page.tsx")).toContain("<WerkStappen tx={tx} />");
    expect(lees("app/(marketing)/page.tsx")).not.toContain("WerkStappen");
    for (const f of ["app/(marketing)/page.tsx", "app/(marketing)/flexwerk/page.tsx"]) {
      const pagina = lees(f);
      // het blok "Waarom ZekerFlex" is op 27 dec weggehaald (eigenaar) en komt niet terug
      expect(pagina, f).not.toContain("WerkVoordelen");
      expect(pagina, f).not.toContain("Eerlijk werk, op jouw voorwaarden");
      expect(pagina, f).not.toContain("WERK_STAPPEN.map");
    }
  });

  it("de schermpjes en het rekenvoorbeeld zijn versiering voor een schermlezer", () => {
    expect(BRON.match(/aria-hidden/g)?.length ?? 0).toBeGreaterThanOrEqual(6);
    expect(BRON).toContain('id="hoe-het-werkt"');
  });
});
