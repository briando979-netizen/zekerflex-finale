import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { controleerTijden, geldigeTijden, minutenVan, tijdenLabel } from "@/lib/offers/tijden";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";

// Andere werktijden bij een reactie (9 dec 2026): de werker stelt een deel van de klus voor, het bedrijf ziet dat als tijden
// (niet als losse tekst), en de klus zelf verandert er nooit vanzelf door.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");
const klus = { van: "09:00", tot: "17:00" };
const nacht = { van: "22:00", tot: "06:00" };

describe("controleerTijden", () => {
  it("een deel van de klus is een voorstel", () => {
    expect(controleerTijden(klus, { van: "10:00", tot: "14:00" })).toEqual({ ok: true, tijden: { van: "10:00", tot: "14:00" } });
    expect(controleerTijden(klus, { van: "09:00", tot: "12:30" })).toEqual({ ok: true, tijden: { van: "09:00", tot: "12:30" } });
    expect(controleerTijden(klus, { van: "13:00", tot: "17:00" })).toEqual({ ok: true, tijden: { van: "13:00", tot: "17:00" } });
  });

  it("de hele klus is geen voorstel", () => {
    expect(controleerTijden(klus, { van: "09:00", tot: "17:00" })).toEqual({ ok: true, tijden: null });
    expect(controleerTijden(nacht, { van: "22:00", tot: "06:00" })).toEqual({ ok: true, tijden: null });
  });

  it("buiten de klus kan niet", () => {
    expect(controleerTijden(klus, { van: "08:00", tot: "12:00" })).toEqual({ ok: false, fout: "buiten" });
    expect(controleerTijden(klus, { van: "10:00", tot: "18:00" })).toEqual({ ok: false, fout: "buiten" });
    expect(controleerTijden(klus, { van: "17:00", tot: "17:30" })).toEqual({ ok: false, fout: "buiten" });
  });

  it("de eindtijd moet na de begintijd liggen", () => {
    expect(controleerTijden(klus, { van: "14:00", tot: "10:00" })).toEqual({ ok: false, fout: "volgorde" });
    expect(controleerTijden(klus, { van: "12:00", tot: "12:00" })).toEqual({ ok: false, fout: "volgorde" });
  });

  it("een klus over middernacht telt vanaf de begintijd", () => {
    expect(controleerTijden(nacht, { van: "23:00", tot: "03:00" })).toEqual({ ok: true, tijden: { van: "23:00", tot: "03:00" } });
    expect(controleerTijden(nacht, { van: "00:30", tot: "06:00" })).toEqual({ ok: true, tijden: { van: "00:30", tot: "06:00" } });
    expect(controleerTijden(nacht, { van: "21:00", tot: "02:00" })).toEqual({ ok: false, fout: "buiten" });
    expect(controleerTijden(nacht, { van: "23:00", tot: "07:00" })).toEqual({ ok: false, fout: "buiten" });
    expect(controleerTijden(nacht, { van: "03:00", tot: "23:00" })).toEqual({ ok: false, fout: "volgorde" });
  });

  it("geen geldige tijd = vorm", () => {
    expect(controleerTijden(klus, { van: "9:00", tot: "12:00" })).toEqual({ ok: false, fout: "vorm" });
    expect(controleerTijden(klus, { van: "10:00", tot: "24:00" })).toEqual({ ok: false, fout: "vorm" });
    expect(controleerTijden({ van: "", tot: "17:00" }, { van: "10:00", tot: "12:00" })).toEqual({ ok: false, fout: "vorm" });
  });
});

describe("hulpjes", () => {
  it("minutenVan en tijdenLabel", () => {
    expect(minutenVan("00:00")).toBe(0);
    expect(minutenVan("23:59")).toBe(1439);
    expect(minutenVan("12:60")).toBeNull();
    expect(tijdenLabel({ van: "10:00", tot: "14:00" })).toBe("10:00–14:00");
  });

  it("geldigeTijden: alleen een echt voorstel uit KV telt; oude reacties hebben geen veld", () => {
    expect(geldigeTijden(undefined)).toBeNull();
    expect(geldigeTijden(null)).toBeNull();
    expect(geldigeTijden("10:00-14:00")).toBeNull();
    expect(geldigeTijden({ van: "10:00" })).toBeNull();
    expect(geldigeTijden({ van: "10:00", tot: "10:00" })).toBeNull();
    expect(geldigeTijden({ van: "10:00", tot: "25:00" })).toBeNull();
    expect(geldigeTijden({ van: "10:00", tot: "14:00", extra: 1 })).toEqual({ van: "10:00", tot: "14:00" });
  });
});

describe("de weg van een voorstel door de app", () => {
  it("de reageer-sheet stuurt de tijden los mee, niet meer als Nederlandse zin in de toelichting", () => {
    const src = lees("components/app/ReageerModal.tsx");
    expect(src).not.toContain("Voorgestelde tijden:");
    expect(src).toContain("controleerTijden(");
    expect(src).toMatch(/counterOfferAction\(shiftId, rateCents, note, false, intrek, tijden\)/);
  });

  it("de server controleert en bewaart het voorstel; de klus zelf wordt niet aangepast", () => {
    const src = lees("app/dashboard/klussen/actions.ts");
    expect(src).toContain("controleerTijden(klusTijden");
    expect(src).toContain("...(voorgesteld ? { voorgesteld } : {})");
    // de actie verandert nooit de tijden van de klus
    expect(src).not.toMatch(/shift\.update\([^)]*startsAt/);
  });

  it("met andere tijden plant de vaste schil niet vanzelf in", () => {
    expect(lees("lib/pools/vaste-schil.ts")).toContain("if (offer.voorgesteld) return { ingepland: false };");
  });

  it("het bedrijf ziet het voorstel in de tabel en bij Accepteren, in het Nederlands en het Engels", () => {
    const src = lees("components/werkgever/ReactieLijst.tsx");
    expect(src).toContain("k.voorgesteldUitleg");
    expect(src).toContain("k.acceptTijden");
    for (const d of [nl, en]) {
      expect(d.klusPagina.acceptTijden).toContain("{voorstel}");
      expect(d.klusPagina.acceptTijden).toContain("{tijden}");
      expect(d.klusPagina.voorgesteldLabel).toContain("{tijden}");
    }
  });
});

describe("Accepteren: de klusregel en de kosten per werker", () => {
  it("toont titel, datum en tijd, plek, en per werker uren × tarief + platformkosten, excl. btw", () => {
    const src = lees("components/werkgever/ReactieLijst.tsx");
    expect(src).toContain("{k.acceptKlus}");
    expect(src).toContain("{k.acceptWanneer}");
    expect(src).toContain("{k.acceptWaar}");
    expect(src).toContain("k.acceptKosten,");
    expect(src).toContain("k.acceptKostenGratis,");
    expect(lees("app/werkgever/diensten/[shiftId]/page.tsx")).toContain('plaats: [s.branch, s.city].filter(Boolean).join(", ")');
    for (const d of [nl, en]) {
      for (const p of ["{uren}", "{tarief}", "{platform}", "{bedrag}"]) expect(d.klusPagina.acceptKosten).toContain(p);
      expect(d.klusPagina.acceptKostenGratis).not.toContain("{platform}");
    }
  });
});
