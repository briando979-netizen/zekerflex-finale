import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { sectorMinimumCents } from "@/lib/zzp/tariefgrens";
import { createShiftSchema } from "@/lib/shifts/create";

describe("createShiftSchema — branchId vs adHocAddress", () => {
  const base = {
    title: "Demo op locatie",
    startsAt: "2027-01-10T09:00",
    endsAt: "2027-01-10T17:00",
    hourlyRateCents: 1700,
  };
  const address = { label: "Dam 1, Amsterdam", postalCode: "1012JS", city: "Amsterdam", latitude: 52.37, longitude: 4.89 };

  it("accepts a saved vestiging without an ad-hoc address", () => {
    expect(createShiftSchema.safeParse({ ...base, branchId: "b1" }).success).toBe(true);
  });

  it("accepts an ad-hoc address without a branchId", () => {
    expect(createShiftSchema.safeParse({ ...base, adHocAddress: address }).success).toBe(true);
  });

  it("rejects neither branchId nor adHocAddress", () => {
    expect(createShiftSchema.safeParse({ ...base }).success).toBe(false);
  });

  it("rejects both branchId and adHocAddress at once", () => {
    expect(createShiftSchema.safeParse({ ...base, branchId: "b1", adHocAddress: address }).success).toBe(false);
  });
});

const resolveEmployerScope = vi.fn();
const branchCreate = vi.fn();
const shiftCreate = vi.fn();
const txRunner = vi.fn(async (fn: (tx: unknown) => unknown) =>
  fn({ shift: { create: (...a: unknown[]) => shiftCreate(...a) }, shiftPoolInvite: { createMany: vi.fn() } }),
);

vi.mock("@/lib/company/verified", () => ({ isTenantVerified: async () => true, assertMayPlaceShift: async () => ({ test: false }), UNVERIFIED_ASSIGN_MESSAGE: "x" }));
vi.mock("@/lib/dashboard/employer", () => ({ resolveEmployerScope: (...a: unknown[]) => resolveEmployerScope(...a) }));
// de tariefgrens voor zzp-klussen (lib/zzp/tariefgrens.ts): standaard uit in deze tests, aan in het blok onderaan
const grens = vi.hoisted(() => ({ aan: false, sector: false }));
vi.mock("@/lib/zzp/tariefgrens-server", () => ({ tariefgrensAan: async () => grens.aan, sectorMinimumAan: async () => grens.sector }));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/matching/engine", () => ({ runMatchingForShift: vi.fn().mockResolvedValue({ rankedCount: 0 }) }));
vi.mock("@/lib/pools/store", () => ({ listPools: vi.fn().mockResolvedValue([]) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    branch: { create: (...a: unknown[]) => branchCreate(...a), findFirst: vi.fn() },
    $transaction: (fn: (tx: unknown) => unknown) => txRunner(fn),
  },
}));

import { createShift } from "@/lib/shifts/create";

afterEach(() => vi.clearAllMocks());

// Tijdbom (12 nov): de dienst op 10 januari 2027 moet "in de toekomst" liggen. Vanaf die dag faalde de test en hield
// hij elke uitrol tegen (de live-zetter draait vitest related). Daarom staat de klok hier vast.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-01T12:00:00+01:00"));
});
afterAll(() => vi.useRealTimers());

describe("createShift — eenmalige locatie", () => {
  it("creates an AD_HOC branch with a wider default geofence and uses it for the shift", async () => {
    resolveEmployerScope.mockResolvedValue({ tenantIds: ["t1"], branchIds: null });
    branchCreate.mockResolvedValue({ id: "adhoc1", name: "Eenmalige locatie — Dam 1, Amsterdam", matchingConfig: {}, tenantId: "t1" });
    shiftCreate.mockResolvedValue({ id: "shift1" });

    await createShift(
      { userId: "u1", email: "a@b.nl" } as never,
      {
        adHocAddress: { label: "Dam 1, Amsterdam", postalCode: "1012JS", city: "Amsterdam", latitude: 52.37, longitude: 4.89 },
        title: "Demo op locatie",
        startsAt: "2027-01-10T09:00",
        endsAt: "2027-01-10T17:00",
        hourlyRateCents: 1700,
        breakMinutes: 0,
        positions: 1,
      } as never,
    );

    expect(branchCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ tenantId: "t1", kind: "AD_HOC", geofenceRadiusMeters: 300 }),
      }),
    );
    expect(shiftCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ branchId: "adhoc1" }) }),
    );
  });
});

describe("createShift — tariefgrens voor zzp-klussen", () => {
  const klus = (hourlyRateCents: number) =>
    ({
      adHocAddress: { label: "Dam 1, Amsterdam", postalCode: "1012JS", city: "Amsterdam", latitude: 52.37, longitude: 4.89 },
      title: "Barmedewerker",
      startsAt: "2027-01-10T09:00",
      endsAt: "2027-01-10T17:00",
      hourlyRateCents,
      breakMinutes: 30,
      positions: 1,
    }) as never;

  afterEach(() => {
    grens.aan = false;
    grens.sector = false;
  });

  it("weigert een zzp-klus onder de grens en noemt het bedrag en de weg via loondienst", async () => {
    grens.aan = true;
    resolveEmployerScope.mockResolvedValue({ tenantIds: ["t1"], branchIds: null });
    branchCreate.mockResolvedValue({ id: "adhoc1", name: "Eenmalige locatie", matchingConfig: {}, tenantId: "t1" });
    await expect(createShift({ userId: "u1", email: "a@b.nl" } as never, klus(2000))).rejects.toThrow(/39,00.*loondienst/);
    expect(shiftCreate).not.toHaveBeenCalled();
  });

  // de klus is in januari 2027: grens € 39, en "€ 39 of minder" valt onder het rechtsvermoeden
  it("weigert een zzp-klus precies op de grens", async () => {
    grens.aan = true;
    resolveEmployerScope.mockResolvedValue({ tenantIds: ["t1"], branchIds: null });
    branchCreate.mockResolvedValue({ id: "adhoc1", name: "Eenmalige locatie", matchingConfig: {}, tenantId: "t1" });
    await expect(createShift({ userId: "u1", email: "a@b.nl" } as never, klus(3900))).rejects.toThrow(/boven € 39,00/);
    expect(shiftCreate).not.toHaveBeenCalled();
  });

  it("laat een zzp-klus boven de grens door", async () => {
    grens.aan = true;
    resolveEmployerScope.mockResolvedValue({ tenantIds: ["t1"], branchIds: null });
    branchCreate.mockResolvedValue({ id: "adhoc1", name: "Eenmalige locatie", matchingConfig: {}, tenantId: "t1" });
    shiftCreate.mockResolvedValue({ id: "shift1" });
    await expect(createShift({ userId: "u1", email: "a@b.nl" } as never, klus(3950))).resolves.toMatchObject({ shiftId: "shift1" });
  });

  // 10 dec 2026: staat de tariefgrens uit, dan geldt het minimum van de sector (de titel "Barmedewerker" valt in geen sector: algemeen)
  it("tariefgrens uit, sectorminimum aan: weigert onder het minimum van de sector en noemt het bedrag", async () => {
    grens.sector = true;
    resolveEmployerScope.mockResolvedValue({ tenantIds: ["t1"], branchIds: null });
    branchCreate.mockResolvedValue({ id: "adhoc1", name: "Eenmalige locatie", matchingConfig: {}, tenantId: "t1" });
    const minimum = sectorMinimumCents("algemeen", "2027-01-10");
    expect(minimum).toBeGreaterThan(1620);
    await expect(createShift({ userId: "u1", email: "a@b.nl" } as never, klus(minimum - 1))).rejects.toThrow(/dit werk is het uurtarief minimaal € 23,00/);
    expect(shiftCreate).not.toHaveBeenCalled();
  });

  it("tariefgrens uit, sectorminimum aan: laat een klus op het minimum van de sector door", async () => {
    grens.sector = true;
    resolveEmployerScope.mockResolvedValue({ tenantIds: ["t1"], branchIds: null });
    branchCreate.mockResolvedValue({ id: "adhoc1", name: "Eenmalige locatie", matchingConfig: {}, tenantId: "t1" });
    shiftCreate.mockResolvedValue({ id: "shift1" });
    await expect(createShift({ userId: "u1", email: "a@b.nl" } as never, klus(sectorMinimumCents("algemeen", "2027-01-10")))).resolves.toMatchObject({ shiftId: "shift1" });
  });

  it("beide schakelaars uit: het gewone minimum, zoals voor 8 december 2026", async () => {
    resolveEmployerScope.mockResolvedValue({ tenantIds: ["t1"], branchIds: null });
    branchCreate.mockResolvedValue({ id: "adhoc1", name: "Eenmalige locatie", matchingConfig: {}, tenantId: "t1" });
    shiftCreate.mockResolvedValue({ id: "shift1" });
    await expect(createShift({ userId: "u1", email: "a@b.nl" } as never, klus(1650))).resolves.toMatchObject({ shiftId: "shift1" });
  });
});
