import { beforeEach, describe, expect, it, vi } from "vitest";

// Het ophalen van de bedrijfscijfers (lib/employer/bedrijf-cijfers.ts) voor "Over {bedrijf}" op de kluspagina (9 dec 2026): strikt
// dit ene bedrijf, testklussen en testbedrijven eruit, en een storing in één bron laat de andere cijfers staan. De rekenregels zelf
// staan in tests/bedrijf-cijfers-kern.test.ts.

const h = vi.hoisted(() => ({
  klussen: [] as unknown[],
  facturen: [] as unknown[],
  klusFout: false,
  klusVragen: [] as Record<string, unknown>[],
  factuurVragen: [] as Record<string, unknown>[],
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    shift: {
      findMany: async (vraag: Record<string, unknown>) => {
        h.klusVragen.push(vraag);
        if (h.klusFout) throw new Error("database weg");
        return h.klussen;
      },
    },
    invoice: {
      findMany: async (vraag: Record<string, unknown>) => {
        h.factuurVragen.push(vraag);
        return h.facturen;
      },
    },
  },
}));
vi.mock("@/lib/logger", () => ({ logger: { warn: () => undefined, info: () => undefined, error: () => undefined, debug: () => undefined } }));

import { bedrijfCijfers } from "@/lib/employer/bedrijf-cijfers";
import type { CounterOffer } from "@/lib/offers/store";

const DAG = 86_400_000;
const NU = new Date("2026-12-09T12:00:00+01:00");
const dag = (geleden: number) => new Date(NU.getTime() - geleden * DAG);

const klusRij = (id: string, startDagenGeleden: number, status: string, toegewezen: number, opties: { title?: string; gemaaktDagenGeleden?: number } = {}) => ({
  id,
  title: opties.title ?? "Bediening",
  createdAt: dag(opties.gemaaktDagenGeleden ?? startDagenGeleden + 5),
  startsAt: dag(startDagenGeleden),
  status,
  _count: { assignments: toegewezen },
});

const factuurRij = (uitgegevenDagenGeleden: number, betaaldNa: number, klus: { title: string; gemaaktDagenGeleden: number } | null = { title: "Bediening", gemaaktDagenGeleden: 100 }) => {
  const uit = dag(uitgegevenDagenGeleden);
  return {
    issuedAt: uit,
    paidAt: new Date(uit.getTime() + betaaldNa * DAG),
    timesheet: klus ? { assignment: { shift: { title: klus.title, createdAt: dag(klus.gemaaktDagenGeleden) } } } : null,
  };
};

const reactie = (shiftId: string, status: CounterOffer["status"], antwoordNa: number | null): CounterOffer => ({
  id: `o-${shiftId}-${status}`,
  at: dag(20).toISOString(),
  userId: "w1",
  freelancerName: "Sam",
  shiftId,
  shiftTitle: "Bediening",
  branch: "Hoofdvestiging",
  listedRateCents: 1800,
  proposedRateCents: 1800,
  note: "",
  status,
  respondedAt: antwoordNa === null ? null : new Date(dag(20).getTime() + antwoordNa * DAG).toISOString(),
});

const GOEDE_KLUSSEN = () => [klusRij("k1", 10, "COMPLETED", 1), klusRij("k2", 20, "COMPLETED", 1), klusRij("k3", 30, "OPEN", 0), klusRij("k4", -3, "OPEN", 0)];
const GOEDE_FACTUREN = () => [factuurRij(60, 10), factuurRij(50, 20), factuurRij(40, 30)];
const GOEDE_REACTIES = () => [reactie("k1", "accepted", 1), reactie("k2", "declined", 2), reactie("k3", "accepted", 3)];

beforeEach(() => {
  h.klussen = GOEDE_KLUSSEN();
  h.facturen = GOEDE_FACTUREN();
  h.klusFout = false;
  h.klusVragen.length = 0;
  h.factuurVragen.length = 0;
});

type BedrijfInvoer = Parameters<typeof bedrijfCijfers>[0];
const vraag = (offers: BedrijfInvoer["offers"], rest: Partial<BedrijfInvoer> = {}): BedrijfInvoer => ({ tenantId: "t1", bedrijf: "Grand Café", offers, eigenTest: null, nu: NU, ...rest });

describe("bedrijfCijfers", () => {
  it("rekent de drie cijfers uit, en vraagt alleen de klussen en facturen van dit bedrijf op", async () => {
    const uit = await bedrijfCijfers(vraag(GOEDE_REACTIES()));
    expect(uit).toEqual({ reageertDagen: 2, kiestProcent: 67, betaaltDagen: 20 });
    expect(h.klusVragen).toHaveLength(1);
    expect(h.klusVragen[0]?.where).toMatchObject({ branch: { tenantId: "t1" } });
    expect(h.factuurVragen).toHaveLength(1);
    expect(h.factuurVragen[0]?.where).toMatchObject({ recipientTenantId: "t1", status: "PAID" });
  });

  it("een reactie op een klus van een ander bedrijf telt niet mee (de lijst bevat alle bedrijven)", async () => {
    const reacties = [reactie("k1", "accepted", 1), reactie("k2", "declined", 1), reactie("vreemd1", "accepted", 9), reactie("vreemd2", "accepted", 9), reactie("vreemd3", "accepted", 9)];
    expect((await bedrijfCijfers(vraag(reacties))).reageertDagen).toBeNull();
    // en een reactie die nog een Promise is (de pagina laadt hem tegelijk) werkt ook
    expect((await bedrijfCijfers(vraag(Promise.resolve([...reacties, reactie("k3", "accepted", 1)])))).reageertDagen).toBe(1);
  });

  it("testklussen tellen niet mee in het percentage", async () => {
    h.klussen = [
      ...GOEDE_KLUSSEN(),
      klusRij("t1", 5, "OPEN", 0, { title: "Testklus kassa" }),
      klusRij("t2", 6, "OPEN", 0, { title: "Test klus bar" }),
      klusRij("t3", 7, "OPEN", 0, { title: "Testklus keuken" }),
      klusRij("t4", 8, "OPEN", 0, { title: "Test-klus afwas" }),
    ];
    // 2 van de 3 echte klussen, niet 2 van de 7
    expect((await bedrijfCijfers(vraag(GOEDE_REACTIES()))).kiestProcent).toBe(67);
  });

  it("een testbedrijf krijgt nergens een cijfer, ook niet uit zijn facturen", async () => {
    const uit = await bedrijfCijfers(vraag(GOEDE_REACTIES(), { bedrijf: "Test Horeca" }));
    expect(uit).toEqual({ reageertDagen: null, kiestProcent: null, betaaltDagen: null });
    h.facturen = [factuurRij(60, 10, null), factuurRij(50, 20, null), factuurRij(40, 30, null)];
    expect((await bedrijfCijfers(vraag([], { bedrijf: "Test Horeca" }))).betaaltDagen).toBeNull();
    // hetzelfde zonder klus erachter bij een gewoon bedrijf: de factuur telt gewoon
    expect((await bedrijfCijfers(vraag([]))).betaaltDagen).toBe(20);
  });

  it("een eigen-testbedrijf telt alleen de klussen van na de markering als test", async () => {
    h.klussen = [
      klusRij("k1", 10, "COMPLETED", 1, { gemaaktDagenGeleden: 100 }),
      klusRij("k2", 20, "COMPLETED", 1, { gemaaktDagenGeleden: 100 }),
      klusRij("k3", 30, "OPEN", 0, { gemaaktDagenGeleden: 100 }),
      klusRij("x1", 5, "OPEN", 0, { gemaaktDagenGeleden: 40 }),
      klusRij("x2", 6, "OPEN", 0, { gemaaktDagenGeleden: 40 }),
      klusRij("x3", 7, "OPEN", 0, { gemaaktDagenGeleden: 40 }),
    ];
    const eigenTest = { tenants: { t1: dag(50).toISOString() }, users: {} };
    expect((await bedrijfCijfers(vraag(GOEDE_REACTIES(), { eigenTest }))).kiestProcent).toBe(67);
  });

  it("een storing bij de klussen laat de betaaltijd staan, en geeft geen cijfer voor wat van de klussen afhangt", async () => {
    h.klusFout = true;
    const uit = await bedrijfCijfers(vraag(GOEDE_REACTIES()));
    expect(uit).toEqual({ reageertDagen: null, kiestProcent: null, betaaltDagen: 20 });
  });

  it("een storing bij de reacties laat de rest staan", async () => {
    const uit = await bedrijfCijfers(vraag(Promise.reject(new Error("kv weg"))));
    expect(uit).toEqual({ reageertDagen: null, kiestProcent: 67, betaaltDagen: 20 });
  });

  it("te weinig gegevens geven geen cijfers (de algemene zinnen blijven staan)", async () => {
    h.klussen = [klusRij("k1", 10, "COMPLETED", 1)];
    h.facturen = [factuurRij(60, 10)];
    expect(await bedrijfCijfers(vraag([reactie("k1", "accepted", 1)]))).toEqual({ reageertDagen: null, kiestProcent: null, betaaltDagen: null });
  });
});
