import { describe, expect, it } from "vitest";
import { MODEL_C } from "@/lib/sales-partners/model";
import { UITNODIGING_GELDIG_DAGEN, aanhef, leesUitnodigingen, normaliseerEmail, verkoperMailTekst } from "@/lib/sales-partners/verkoper-uitnodiging";

// Beheer → Sales partners → "Verkoper uitnodigen" (12 dec 2026, eigenaar: "salespartner toevoegen stuurt geen
// uitnodigingslink"). De wachtlijst in KV en de twee mails (met en zonder bestaand account).

describe("wachtlijst van uitgenodigde verkopers", () => {
  it("leest een geldige lijst en vult gemaildOp aan met de eerste datum", () => {
    const set = leesUitnodigingen({
      "jan@voorbeeld.test": { naam: "Jan", door: "admin1", op: "2026-12-12T10:00:00.000Z" },
      "piet@voorbeeld.test": { naam: "Piet", door: "admin1", op: "2026-12-11T10:00:00.000Z", gemaildOp: "2026-12-12T12:00:00.000Z" },
    });
    expect(set["jan@voorbeeld.test"]).toEqual({ naam: "Jan", door: "admin1", op: "2026-12-12T10:00:00.000Z", gemaildOp: "2026-12-12T10:00:00.000Z" });
    expect(set["piet@voorbeeld.test"]?.gemaildOp).toBe("2026-12-12T12:00:00.000Z");
  });

  it("laat kapotte waarden en rare sleutels weg", () => {
    expect(leesUitnodigingen(null)).toEqual({});
    expect(leesUitnodigingen("x")).toEqual({});
    expect(leesUitnodigingen([1, 2])).toEqual({});
    expect(leesUitnodigingen({ geenadres: { door: "a", op: "2026-01-01" }, "ok@x.test": { door: "a" }, "ok2@x.test": 5 })).toEqual({});
    expect(Object.keys(leesUitnodigingen({ "ok@x.test": { door: "a", op: "2026-01-01T00:00:00.000Z" } }))).toEqual(["ok@x.test"]);
  });

  it("normaliseert e-mailadressen naar kleine letters zonder spaties", () => {
    expect(normaliseerEmail("  Jan@Voorbeeld.TEST ")).toBe("jan@voorbeeld.test");
    expect(normaliseerEmail(null)).toBe("");
  });

  it("maakt de aanhef met de voornaam, anders neutraal", () => {
    expect(aanhef("Jan de Vries")).toBe("Hoi Jan,");
    expect(aanhef("   ")).toBe("Hoi,");
  });
});

describe("de uitnodigingsmail aan een verkoper", () => {
  const url = "https://zekerflex.com/uitnodiging/verkoper?token=abc";

  it("zonder account: link om een account te maken, de geldigheid en wat hij verdient (per lead, niet per uur)", () => {
    const m = verkoperMailTekst({ naam: "Jan", url, heeftAccount: false });
    expect(m.subject).toContain("Uitnodiging");
    expect(m.text).toContain("Hoi Jan,");
    expect(m.text).toContain(url);
    expect(m.text).toContain(`€ ${MODEL_C.bonusCents / 100}`);
    expect(m.text).toContain(`${MODEL_C.naGewerkteUren} goedgekeurde uren`);
    expect(m.text).toContain(`${UITNODIGING_GELDIG_DAGEN} dagen geldig`);
    expect(m.text).toContain("per lead");
    expect(m.text).not.toMatch(/per uur|uurtarief|gratis maand/i);
    expect(m.knop).toBe("Account maken en starten");
  });

  it("met account: wijst naar inloggen en het dashboard, zonder 'account maken'", () => {
    const login = "https://zekerflex.com/login?callbackUrl=%2Fpartner";
    const m = verkoperMailTekst({ naam: "", url: login, heeftAccount: true });
    expect(m.text).toContain("Hoi,");
    expect(m.text).toContain(login);
    expect(m.text).toContain("Log in");
    expect(m.text).not.toContain("account maken");
    expect(m.knop).toBe("Naar mijn verkoopdashboard");
  });

  it("noemt in beide mails wat er in het dashboard staat: pitch, vier stappen, uitnodiging en status", () => {
    for (const heeftAccount of [true, false]) {
      const { text } = verkoperMailTekst({ naam: "Jan", url, heeftAccount });
      expect(text).toContain("pitch");
      expect(text).toContain("vier stappen");
      expect(text).toContain("status van elke lead");
    }
  });
});
