import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { leesKlusTekst, leesRegel, platteTekst } from "@/lib/tekst/klus-opmaak";
import { VAARDIGHEID_SUGGESTIES, vaardigheidSuggesties } from "@/lib/werkgever/vaardigheid-suggesties";

// De opmaak van de omschrijving van een klus (9 dec 2026): vet, schuin, lijsten en regelovergangen worden blokken en stukjes
// tekst (lib/tekst/klus-opmaak.ts), die components/app/KlusTekst.tsx als gewone React-tekst tekent. Nooit HTML uit de tekst.

describe("een regel in stukjes", () => {
  it("herkent vet en schuin, ook samen", () => {
    expect(leesRegel("Neem **je ID** mee")).toEqual([
      { tekst: "Neem ", vet: false, schuin: false },
      { tekst: "je ID", vet: true, schuin: false },
      { tekst: " mee", vet: false, schuin: false },
    ]);
    expect(leesRegel("*graag* op tijd")).toEqual([
      { tekst: "graag", vet: false, schuin: true },
      { tekst: " op tijd", vet: false, schuin: false },
    ]);
    expect(leesRegel("**let *goed* op**")).toEqual([
      { tekst: "let ", vet: true, schuin: false },
      { tekst: "goed", vet: true, schuin: true },
      { tekst: " op", vet: true, schuin: false },
    ]);
  });

  it("laat losse sterretjes en rekensommen staan", () => {
    expect(leesRegel("2 * 3 = 6")).toEqual([{ tekst: "2 * 3 = 6", vet: false, schuin: false }]);
    expect(leesRegel("**niet dicht")).toEqual([{ tekst: "**niet dicht", vet: false, schuin: false }]);
    expect(leesRegel("** spatie **")).toEqual([{ tekst: "** spatie **", vet: false, schuin: false }]);
  });

  it("laat HTML gewoon tekst zijn (React tekent hem als tekst)", () => {
    expect(leesRegel("<script>alert(1)</script> **vet**")).toEqual([
      { tekst: "<script>alert(1)</script> ", vet: false, schuin: false },
      { tekst: "vet", vet: true, schuin: false },
    ]);
  });
});

describe("de hele tekst in blokken", () => {
  it("alinea's met regels, en een lijst van opeenvolgende lijstregels", () => {
    const tekst = "Welkom bij ons team!\nJe werkt in de bediening.\n\nNeem mee:\n- zwarte broek\n* **witte** blouse\n• je ID\n\nTot dan";
    expect(leesKlusTekst(tekst).map((b) => b.soort)).toEqual(["alinea", "alinea", "lijst", "alinea"]);
    const [eerste, , lijst] = leesKlusTekst(tekst);
    expect(eerste?.soort === "alinea" && eerste.regels.length).toBe(2);
    expect(lijst?.soort === "lijst" && lijst.punten.map((p) => p.map((s) => s.tekst).join(""))).toEqual(["zwarte broek", "witte blouse", "je ID"]);
  });

  it("lege tekst, Windows-regeleinden en lege lijstpunten", () => {
    expect(leesKlusTekst("")).toEqual([]);
    expect(leesKlusTekst(null)).toEqual([]);
    expect(leesKlusTekst("a\r\nb").length).toBe(1);
    expect(leesKlusTekst("- \n- echt")).toEqual([{ soort: "lijst", punten: [[{ tekst: "echt", vet: false, schuin: false }]] }]);
    // een minteken zonder spatie is geen lijst
    expect(leesKlusTekst("-5 graden in de vriescel")[0]?.soort).toBe("alinea");
  });
});

describe("platte tekst voor kaartjes, feeds en zoekmachines", () => {
  it("haalt de opmaaktekens weg en houdt alinea's en regels", () => {
    expect(platteTekst("**Let op:** *op tijd*\n\n- broek\n- blouse")).toBe("Let op: op tijd\n\n• broek\n• blouse");
    expect(platteTekst(undefined)).toBe("");
  });
});

describe("waar de omschrijving staat", () => {
  it("tekent de omschrijving overal met KlusTekst en nergens met HTML uit de tekst", () => {
    for (const f of ["components/werkgever/KlusInformatie.tsx", "app/dashboard/klussen/[shiftId]/page.tsx", "app/(marketing)/klussen/[id]/page.tsx", "components/app/NewShiftForm.tsx"]) {
      expect(readFileSync(f, "utf8"), f).toContain("<KlusTekst ");
    }
    for (const f of ["components/app/KlusTekst.tsx", "lib/tekst/klus-opmaak.ts"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/dangerouslySetInnerHTML=/);
    for (const f of ["app/vacatures.xml/route.ts", "lib/public-shifts.ts", "components/app/TemplatesBoard.tsx"]) expect(readFileSync(f, "utf8"), f).toContain("platteTekst(");
  });
});

describe("voorgestelde vaardigheden per branche", () => {
  it("heeft voor elke branche een korte lijst in beide talen, elk binnen de grens van 60 tekens", () => {
    for (const [branche, l] of Object.entries(VAARDIGHEID_SUGGESTIES)) {
      expect(l.nl.length, branche).toBeGreaterThanOrEqual(4);
      expect(l.nl.length, branche).toBe(l.en.length);
      for (const v of [...l.nl, ...l.en]) {
        expect(v.length, v).toBeLessThanOrEqual(60);
        expect(v, v).not.toContain(",");
      }
    }
    expect(vaardigheidSuggesties("horeca", "nl")).toContain("Tappen");
    expect(vaardigheidSuggesties("horeca", "en")).toContain("Pulling pints");
    expect(vaardigheidSuggesties("horeca", "de")).toContain("Pulling pints");
  });
});
