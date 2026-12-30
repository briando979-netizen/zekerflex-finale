import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Verkoop: wat wacht er op een mens (lib/admin/verkoop-wacht.ts). Sinds 22 nov 2026 (fase C) alleen concept-mails en
// warme leads; de gratis scans en de websitevoorstellen zijn weggehaald.

const live = vi.hoisted(() => ({
  outreach: [] as { createdAt: Date }[],
  leads: [] as { createdAt: Date }[],
  aanvragen: [] as { createdAt: Date }[],
  waar: [] as unknown[],
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    salesOutreach: { findMany: async () => live.outreach },
    // de open bedrijfsaanvragen vragen op bron; de warme leads niet
    salesLead: {
      findMany: async (a: { where?: { source?: unknown } }) => {
        live.waar.push(a.where);
        return a.where?.source ? live.aanvragen : live.leads;
      },
    },
  },
}));

import { bedrijfsaanvragenZonderAntwoord, openBedrijfsaanvragen, verkoopItems, verkoopWacht, wachtendeConcepten, warmeLeadsZonderConcept } from "@/lib/admin/verkoop-wacht";

const DAG = 86_400_000;
const NU = Date.parse("2026-11-14T04:00:00Z");
const geleden = (dagen: number) => new Date(NU - dagen * DAG);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NU));
  live.outreach = [];
  live.leads = [];
  live.aanvragen = [];
  live.waar = [];
});
afterEach(() => vi.useRealTimers());

describe("verkoop-wacht: de tellingen", () => {
  it("telt concept-mails vanaf 3 dagen, met het oudste aantal dagen", async () => {
    live.outreach = [{ createdAt: geleden(14) }, { createdAt: geleden(14) }, { createdAt: geleden(5) }, { createdAt: geleden(1) }];
    expect(await wachtendeConcepten()).toEqual({ aantal: 3, oudsteDagen: 14 });
    live.outreach = [];
    expect(await wachtendeConcepten()).toEqual({ aantal: 0, oudsteDagen: 0 });
  });

  it("warme leads zonder concept", async () => {
    live.leads = [{ createdAt: geleden(2) }, { createdAt: geleden(0) }];
    expect(await warmeLeadsZonderConcept()).toEqual({ aantal: 2, oudsteDagen: 2 });
  });
});

describe("verkoop-wacht: aanvragen van bedrijven zonder antwoord (30 dec)", () => {
  it("telt alleen aanvragen die een bedrijf zelf deed, nog NEW, van de laatste 30 dagen", async () => {
    live.aanvragen = [{ createdAt: geleden(6) }, { createdAt: geleden(0) }];
    expect(await bedrijfsaanvragenZonderAntwoord()).toEqual({ aantal: 2, oudsteDagen: 6 });
    const waar = live.waar.at(-1) as { source: { in: string[] }; status: string; suppressed: boolean; createdAt: { gte: Date } };
    expect(waar.source.in).toEqual(["klus-aanvraag", "demo-request"]);
    expect(waar.status).toBe("NEW");
    expect(waar.suppressed).toBe(false);
    expect(waar.createdAt.gte.getTime()).toBe(NU - 30 * DAG);
    expect((await openBedrijfsaanvragen())?.length).toBe(2);
  });

  it("gaat op de kaart altijd voor, ook als iets anders ouder is", () => {
    const k = verkoopItems({ aanvragen: { aantal: 1, oudsteDagen: 0 }, concepten: { aantal: 3, oudsteDagen: 14 }, warm: null });
    expect(k.items.map((i) => i.id)).toEqual(["aanvragen", "concepten"]);
    expect(k.items[0]).toMatchObject({ label: "1 aanvraag van een bedrijf zonder antwoord", href: "/admin/sales?weergave=leads&filter=NEW" });
    expect(verkoopItems({ aanvragen: { aantal: 2, oudsteDagen: 1 }, concepten: null, warm: null }).items[0]?.label).toBe("2 aanvragen van een bedrijf zonder antwoord");
    // niet gekeken (weggelaten) is iets anders dan onleesbaar
    expect(verkoopItems({ concepten: null, warm: null }).onbekend).toEqual(["concepten", "warm"]);
    expect(verkoopItems({ aanvragen: null, concepten: null, warm: null }).onbekend).toEqual(["aanvragen", "concepten", "warm"]);
  });
});

describe("verkoop-wacht: de kaart", () => {
  it("zet alleen soorten met werk op de kaart, de oudste eerst, met een link naar de juiste tab", () => {
    const k = verkoopItems({ concepten: { aantal: 3, oudsteDagen: 14 }, warm: { aantal: 2, oudsteDagen: 20 } });
    expect(k.totaal).toBe(5);
    expect(k.items.map((i) => i.id)).toEqual(["warm", "concepten"]);
    expect(k.items[1]).toMatchObject({ label: "3 concept-mails", href: "/admin/sales?weergave=leads&filter=wacht" });
    expect(k.onbekend).toEqual([]);
    // geen namen of adressen, alleen aantallen
    for (const i of k.items) expect(`${i.label} ${i.doen}`).not.toMatch(/@/);
  });

  it("enkelvoud en de onleesbare soorten", () => {
    const k = verkoopItems({ concepten: null, warm: { aantal: 1, oudsteDagen: 0 } });
    expect(k.items.map((i) => i.label)).toEqual(["1 warme lead zonder concept"]);
    expect(k.onbekend).toEqual(["concepten"]);
  });

  it("bij nul overal: geen items en totaal 0", async () => {
    expect((await verkoopWacht()).totaal).toBe(0);
    expect((await verkoopWacht()).items).toEqual([]);
  });

  it("verkoopWacht voegt alles samen", async () => {
    live.outreach = [{ createdAt: geleden(14) }];
    live.leads = [{ createdAt: geleden(3) }];
    const k = await verkoopWacht();
    expect(k.totaal).toBe(2);
    expect(k.items.map((i) => [i.id, i.oudsteDagen])).toEqual([["concepten", 14], ["warm", 3]]);
    live.aanvragen = [{ createdAt: geleden(1) }];
    expect((await verkoopWacht()).items.map((i) => i.id)).toEqual(["aanvragen", "concepten", "warm"]);
  });
});
