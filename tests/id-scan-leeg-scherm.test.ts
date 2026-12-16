import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ontbrekendeFoto } from "@/lib/kyc/id-scan-fotos";

// 16 dec 2026: meerdere werkers (vaak via de browser in TikTok) kwamen na "Indienen" in de ID-scan op een leeg scherm met
// alleen "Vorige stap", en moesten telkens opnieuw. Oorzaak: "Toch doorgaan" na een mislukte gezichtsmeting bewaarde de
// selfie niet; afronden() stopte daarna stil omdat er een foto ontbrak, terwijl het overzicht al was weggehaald.

const BRON = readFileSync(path.join(process.cwd(), "components/app/IdScan.tsx"), "utf8");

describe("ID-scan: nooit een leeg scherm na Indienen", () => {
  it("geeft de eerste foto die ontbreekt, of null als alles er is", () => {
    expect(ontbrekendeFoto({ voor: 1, achter: 1, selfie: 1 }, false)).toBeNull();
    expect(ontbrekendeFoto({ achter: 1, selfie: 1 }, false)).toBe("voor");
    expect(ontbrekendeFoto({ voor: 1, selfie: 1 }, false)).toBe("achter");
    expect(ontbrekendeFoto({ voor: 1, achter: 1 }, false)).toBe("selfie");
  });

  it("een paspoort (geen achterkant) gaat terug naar de voorkant, niet naar een achterkant die niet bestaat", () => {
    expect(ontbrekendeFoto({ voor: 1, selfie: 1 }, true)).toBe("voor");
  });

  it("afronden stopt niet meer stil: bij een ontbrekende foto gaat de scan naar die stap", () => {
    const afronden = BRON.slice(BRON.indexOf("async function afronden("), BRON.indexOf("function verder("));
    expect(afronden).toContain("ontbrekendeFoto(f, zonderAchter)");
    expect(afronden).toMatch(/if \(mist\) \{[\s\S]*?setStap\(mist\);[\s\S]*?return;/);
  });

  it("'Toch doorgaan' bij de selfie bewaart de selfie ook in de foto's", () => {
    const i = BRON.indexOf('verder("selfie", alle)');
    expect(i).toBeGreaterThan(0);
    const blok = BRON.slice(Math.max(0, i - 600), i);
    expect(blok).toContain("const alle = { ...fotos, selfie: voorbeeld.file }");
    expect(blok).toContain("setFotos(alle)");
    expect(BRON).not.toContain('verder("selfie", { ...fotos, selfie: voorbeeld.file })');
  });

  it("met de chip (Android-app) krijgt een paspoort ook zijn achterkant (= de voorkant)", () => {
    const chip = BRON.slice(BRON.indexOf("if (kanChip && k === mrzKant"), BRON.indexOf('setStap("chip");'));
    expect(chip).toContain("achter: alle.voor");
  });
});
