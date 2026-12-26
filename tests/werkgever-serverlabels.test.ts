import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/storage/kv", () => ({ kvGet: vi.fn(), kvSet: vi.fn(), kvDelete: vi.fn() }));

import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";
import { labelVoor } from "@/lib/i18n/label-voor";
import { AVAILABLE_SCOPES } from "@/lib/integrations/scopes";
import { WEBHOOK_EVENTS } from "@/lib/webhooks/manage";
import { CHAT_HOOK_EVENTS } from "@/lib/integrations/employer-links";
import { MATCH_TEKSTEN_NL, explainMatch } from "@/lib/matching/explain";
import { PLAN_TEKSTEN_NL, maandPrijs, planRegels, uitbreidingen } from "@/lib/abonnement/overzicht";
import { SAAS_PLAN_KEYS } from "@/lib/billing/saas-plans";
import { maakSiteT } from "@/lib/i18n/site";

// 27 dec 2026 (eigenaar: "alles vertaald"): labels die van de server komen (API-rechten, webhook-gebeurtenissen,
// pakketten, de match-uitleg) staan ook in het werkgeverswoordenboek, zodat de talenmotor ze in elke taal zet. Nederlands
// blijft woord voor woord wat de tabel zegt.

describe("labels van koppelingen", () => {
  const tabellen = [
    ["apiSleutels.rechten", AVAILABLE_SCOPES, nl.apiSleutels.rechten, en.apiSleutels.rechten],
    ["webhooks.gebeurtenissen", WEBHOOK_EVENTS, nl.webhooks.gebeurtenissen, en.webhooks.gebeurtenissen],
    ["koppelingen.chatGebeurtenissen", CHAT_HOOK_EVENTS, nl.koppelingen.chatGebeurtenissen, en.koppelingen.chatGebeurtenissen],
  ] as const;

  it("elke sleutel uit de tabel staat in het woordenboek, Nederlands gelijk aan de tabel, Engels vertaald", () => {
    for (const [naam, tabel, nlT, enT] of tabellen) {
      expect(Object.keys(nlT).length, naam).toBe(tabel.length);
      for (const { key, label } of tabel) {
        expect(labelVoor(nlT, key, "?"), `${naam} ${key}`).toBe(label);
        const vertaald = labelVoor(enT, key, "?");
        expect(vertaald, `${naam} ${key}`).not.toBe("?");
        expect(vertaald, `${naam} ${key}`).not.toBe(label);
      }
    }
  });

  it("zonder vertaling blijft het label uit de tabel staan", () => {
    expect(labelVoor({}, "shifts:read", "Diensten lezen")).toBe("Diensten lezen");
    expect(labelVoor({ shift_matched: "Assigned" }, "shift.matched", "x")).toBe("Assigned");
  });
});

describe("de match-uitleg", () => {
  const q = { score: 0.8, travelMinutes: 12, distanceMeters: 3400, withinGeofence: true, breakdown: { reliability: 0.9, skill: 0.5, badge: 1, penalties: ["travel estimated"] } };

  it("het woordenboek heeft dezelfde Nederlandse woorden als explain.ts", () => {
    expect(nl.matchUitleg).toEqual(MATCH_TEKSTEN_NL);
    expect(Object.keys(en.matchUitleg).sort()).toEqual(Object.keys(MATCH_TEKSTEN_NL).sort());
  });

  it("Nederlands is gelijk aan wat er stond; Engels komt uit het woordenboek", () => {
    const ex = explainMatch(q);
    expect(ex.verdict).toBe("Sterke match");
    expect(ex.reasons.map((r) => `${r.label}: ${r.detail}`)).toEqual([
      "Betrouwbaarheid: 90% op basis van eerdere diensten",
      "Vaardigheid: voldoende voor deze klus",
      "Reistijd: 12 min · 3.4 km · in de buurt",
      "Badge-bonus: extra punten voor een aangetoond keurmerk",
      "Let op: reistijd is geschat uit de afstand (geen live route)",
    ]);
    const exEn = explainMatch(q, en.matchUitleg);
    expect(exEn.verdict).toBe("Strong match");
    expect(exEn.reasons[0]).toMatchObject({ label: "Reliability", detail: "90% based on previous shifts" });
    expect(exEn.reasons[2]?.detail).toBe("12 min · 3.4 km · nearby");
  });
});

describe("het abonnementsscherm", () => {
  const huidig = { plan: "starter" as const, status: "actief" as const, tot: null };

  it("het woordenboek heeft dezelfde Nederlandse woorden als de pakketten", () => {
    const a = nl.abonnement;
    expect({ prijsOpAanvraag: a.prijsOpAanvraag, prijsGratis: a.prijsGratis, prijsPerMaand: a.prijsPerMaand, prijsVolgt: a.prijsVolgt, plannen: a.plannen }).toEqual(PLAN_TEKSTEN_NL);
    for (const k of SAAS_PLAN_KEYS) expect(en.abonnement.plannen[k].punten.length, k).toBe(PLAN_TEKSTEN_NL.plannen[k].punten.length);
  });

  it("Nederlands blijft gelijk; Engels uit het woordenboek", () => {
    expect(maandPrijs(149_00)).toBe("€ 149 per maand");
    expect(maandPrijs(149_00, en.abonnement)).toBe("€ 149 per month");
    expect(maandPrijs(null, en.abonnement)).toBe("On request");
    const pro = planRegels(huidig, false, { teksten: en.abonnement }).find((p) => p.sleutel === "pro");
    expect(pro?.punten).toContain("Fast payout / factoring");
    expect(pro?.tagline).toBe(en.abonnement.plannen.pro.tagline);
  });

  it("in de app vallen uitbetalen en factoring weg, ook in een andere taal (getoetst vóór het vertalen)", () => {
    const pro = planRegels(huidig, false, { teksten: en.abonnement, inApp: true }).find((p) => p.sleutel === "pro");
    expect(pro?.punten).not.toContain("Fast payout / factoring");
    expect(pro?.punten).toContain("Everything in Starter");
  });

  it("uitbreidingen gaan door de sitevertaling; zonder prijs staat er de vertaalde 'Prijs volgt'", () => {
    const tx = maakSiteT({ Personeel: "Staff", Gratis: "Free" });
    const groepen = uitbreidingen(false, tx, "Price to follow");
    expect(groepen.find((g) => g.pijler === "personeel")?.naam).toBe("Staff");
    const items = groepen.flatMap((g) => g.items);
    expect(items.some((i) => i.prijs === "Free")).toBe(true);
    expect(items.some((i) => i.prijs === "Gratis")).toBe(false);
    expect(uitbreidingen().flatMap((g) => g.items).some((i) => i.prijs === "Gratis")).toBe(true);
  });
});
