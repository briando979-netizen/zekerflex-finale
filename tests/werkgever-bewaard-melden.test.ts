import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BEWAARD_NOTITIE_MAX, bewaardNotitie, bewaardPastBijZoek } from "@/lib/werkgever/bewaard";
import { MELD_REDENEN, MELD_TOELICHTING_MAX, MELD_TOELICHTING_MIN, controleerMelding, meldBericht } from "@/lib/werkgever/werker-melden";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";
import { SAMEN_GROEPEN } from "@/lib/werkgever/samen-tabs";
import { menuVoor } from "@/lib/werkgever/werkruimte";

// "Bewaard voor later" en "Werker melden" (9 dec 2026): de pure regels achter de knoppen bij een reactie, de profielkaart en
// de lijst /werkgever/bewaard (lib/werkgever/bewaard.ts, lib/werkgever/werker-melden.ts).

describe("bewaard voor later: de notitie", () => {
  it("haalt witruimte weg en knipt af op de grens", () => {
    expect(bewaardNotitie("  goed   met klanten \n ")).toBe("goed met klanten");
    expect(bewaardNotitie("")).toBeUndefined();
    expect(bewaardNotitie("   ")).toBeUndefined();
    expect(bewaardNotitie(null)).toBeUndefined();
    const lang = "x".repeat(BEWAARD_NOTITIE_MAX + 50);
    expect(bewaardNotitie(lang)).toHaveLength(BEWAARD_NOTITIE_MAX);
    expect(BEWAARD_NOTITIE_MAX).toBe(140);
  });

  it("zoeken kijkt naar naam en notitie, zonder hoofdletters en accenten", () => {
    const w = { naam: "Zoë B.", notitie: "Kan ook in het weekend" };
    expect(bewaardPastBijZoek(w, "")).toBe(true);
    expect(bewaardPastBijZoek(w, "zoe")).toBe(true);
    expect(bewaardPastBijZoek(w, "WEEKEND zoë")).toBe(true);
    expect(bewaardPastBijZoek(w, "nacht")).toBe(false);
    expect(bewaardPastBijZoek({ naam: "Jan D." }, "jan")).toBe(true);
  });

  it("is een tabblad onder Mijn werkers, maar staat nooit los in het menu", () => {
    expect(SAMEN_GROEPEN.werkers.tabs.map((t) => t.id)).toEqual(["favorieten", "bewaard", "geblokkeerd"]);
    for (const alleenFlexwerk of [false, true]) {
      expect(menuVoor({ inApp: false, alleenFlexwerk }).map((p) => p.sleutel)).not.toContain("bewaard");
    }
    expect(readFileSync("app/werkgever/bewaard/page.tsx", "utf8")).toMatch(/<SamenTabs groep="werkers" actief="bewaard" \/>/);
  });
});

describe("werker melden", () => {
  it("vraagt een bekende reden en een toelichting van een paar woorden", () => {
    expect(controleerMelding({ reden: "", toelichting: "Kwam twee uur te laat zonder bericht" })).toEqual({ ok: false, fout: "reden" });
    expect(controleerMelding({ reden: "iets", toelichting: "Kwam twee uur te laat zonder bericht" })).toEqual({ ok: false, fout: "reden" });
    expect(controleerMelding({ reden: "afspraak", toelichting: "   kort  " })).toEqual({ ok: false, fout: "toelichting" });
    expect(controleerMelding({ reden: "afspraak", toelichting: "x".repeat(MELD_TOELICHTING_MAX + 1) })).toEqual({ ok: false, fout: "toelichting" });
    expect(controleerMelding({ reden: "afspraak", toelichting: 42 })).toEqual({ ok: false, fout: "toelichting" });
    const goed = controleerMelding({ reden: "afspraak", toelichting: "  Kwam twee uur te laat\r\nzonder bericht " });
    expect(goed).toEqual({ ok: true, reden: "afspraak", toelichting: "Kwam twee uur te laat\nzonder bericht" });
    expect(MELD_TOELICHTING_MIN).toBeGreaterThan(0);
  });

  it("maakt het bericht voor Support in de taal van het bedrijf, met de klus als die er is", () => {
    const tekst = meldBericht(nl.melden, { naam: "Sanne V.", werkerId: "w1", klus: { titel: "Magazijn", id: "sh1" }, reden: "gedrag", toelichting: "Was onbeleefd tegen een klant." });
    expect(tekst.split("\n")).toEqual([
      "Melding over een werker",
      "Werker: Sanne V. (id w1)",
      "Klus: Magazijn (id sh1)",
      "Reden: Ongepast gedrag of taalgebruik",
      "",
      "Toelichting:",
      "Was onbeleefd tegen een klant.",
    ]);
    const zonderKlus = meldBericht(en.melden, { naam: "Sanne V.", werkerId: "w1", reden: "anders", toelichting: "Something else happened here." });
    expect(zonderKlus).not.toContain("Job:");
    expect(zonderKlus).toContain("Reason: Something else");
  });

  it("heeft voor elke reden een tekst in beide talen", () => {
    for (const r of MELD_REDENEN) {
      expect(nl.melden.redenen[r], r).toBeTruthy();
      expect(en.melden.redenen[r], r).toBeTruthy();
    }
  });
});
