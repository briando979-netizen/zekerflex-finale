import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Principal } from "@/lib/auth";
import { nl } from "@/lib/i18n/dictionaries";

// Klus bewerken (9 dec 2026): de kostenplaats (ook een nieuwe, die dan eerst op de lijst van het bedrijf komt, alleen door een
// beheerder) en "favorieten automatisch accepteren" voor alle favorieten of één groep van het eigen bedrijf.

const h = vi.hoisted(() => ({
  kp: null as string | null,
  updates: [] as { data: Record<string, unknown> }[],
  voegToe: vi.fn(async (_tenantId: string, _naam: unknown): Promise<{ ok: boolean; fout?: string; lijst?: string[] }> => ({ ok: true, lijst: [] })),
  zetAuto: vi.fn(async (_shiftId: string, _aan: boolean, _poolId: string | null): Promise<void> => undefined),
  poolVan: vi.fn(async (_tenantId: string, _poolId: string): Promise<boolean> => true),
}));

vi.mock("@/lib/run-after", () => ({ runAfter: () => undefined }));
const requirePrincipal = vi.fn();
vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return { ...actual, requirePrincipal: () => requirePrincipal() };
});
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/dashboard/employer", () => ({ resolveEmployerScope: async () => ({ tenantIds: ["org1"], branchIds: null }) }));
vi.mock("@/lib/audit", () => ({ recordAudit: async () => undefined }));
vi.mock("@/lib/messaging/store", () => ({ ensureDirectThread: async () => ({ id: "t1" }), postMessage: async () => undefined }));
vi.mock("@/lib/i18n/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/i18n/server")>()),
  getDict: async () => (await import("@/lib/i18n/dictionaries")).nl,
}));
vi.mock("@/lib/profile/store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/profile/store")>()),
  getOrgProfileExtra: async () => ({ costCentres: ["Keuken", "PO-123"] }),
}));
vi.mock("@/lib/werkgever/kostenplaatsen", () => ({ voegKostenplaatsToeVoor: (t: string, n: unknown) => h.voegToe(t, n) }));
vi.mock("@/lib/shifts/auto-accept", () => ({
  zetKlusAutoAccept: (s: string, aan: boolean, poolId: string | null = null) => h.zetAuto(s, aan, poolId),
  klusAutoAccept: async () => false,
  klusAutoAcceptInstelling: async () => ({ aan: false, poolId: null }),
}));
vi.mock("@/lib/pools/store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pools/store")>()),
  isPoolVanBedrijf: (t: string, p: string) => h.poolVan(t, p),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    shift: {
      findFirst: async () => ({
        id: "sh1",
        title: "Bar",
        description: null,
        status: "OPEN",
        visibility: "PUBLIC",
        startsAt: new Date("2026-12-12T09:00:00Z"),
        endsAt: new Date("2026-12-12T17:00:00Z"),
        breakMinutes: 30,
        hourlyRateCents: 1800,
        positions: 2,
        viaUitzendbureau: false,
        kostenplaats: h.kp,
        branch: { id: "b1", name: "Centrum", tenantId: "org1", postalCode: "9671AB" },
        assignments: [],
      }),
      update: (args: { data: Record<string, unknown> }) => (h.updates.push(args), args),
    },
    timesheet: { updateMany: (args: unknown) => args },
    $transaction: async (ops: unknown[]) => ops,
  },
}));

import { updateShiftAction } from "@/app/werkgever/diensten/[shiftId]/actions";

const principal = (role: string) =>
  ({
    userId: "u1",
    email: "iemand@example.com",
    fullName: "Iemand",
    emailVerifiedAt: new Date(),
    grants: [{ role, organizationId: "org1", locationIds: ["b1"] }],
    memberships: [],
    managedBranchIds: ["b1"],
  }) as unknown as Principal;

beforeEach(() => {
  requirePrincipal.mockResolvedValue(principal("LOCAL_MANAGER"));
  h.kp = null;
  h.updates.length = 0;
  h.voegToe.mockClear();
  h.zetAuto.mockClear();
  h.poolVan.mockClear();
  h.poolVan.mockResolvedValue(true);
});

describe("klus bewerken: kostenplaats", () => {
  it("een naam van de lijst (hoofdletters tellen niet) komt op de klus, de lijst blijft gelijk", async () => {
    const r = await updateShiftAction("sh1", { kostenplaats: "  keuken " });
    expect(r.ok).toBe(true);
    expect(h.updates[0]?.data).toEqual({ kostenplaats: "Keuken" });
    expect(h.voegToe).not.toHaveBeenCalled();
  });

  it("leeg haalt de kostenplaats van de klus", async () => {
    h.kp = "Keuken";
    expect((await updateShiftAction("sh1", { kostenplaats: "" })).ok).toBe(true);
    expect(h.updates[0]?.data).toEqual({ kostenplaats: null });
  });

  it("een nieuwe naam: een locatiemanager mag hem niet toevoegen", async () => {
    const r = await updateShiftAction("sh1", { kostenplaats: "Terras" });
    expect(r).toEqual({ ok: false, message: nl.newShiftForm.kostenplaatsAlleenBeheer });
    expect(h.updates).toHaveLength(0);
    expect(h.voegToe).not.toHaveBeenCalled();
  });

  it("een nieuwe naam: een beheerder zet hem eerst op de lijst en dan op de klus", async () => {
    requirePrincipal.mockResolvedValue(principal("HQ_ADMIN"));
    const r = await updateShiftAction("sh1", { kostenplaats: "Terras" });
    expect(r.ok).toBe(true);
    expect(h.voegToe).toHaveBeenCalledWith("org1", "Terras");
    expect(h.updates[0]?.data).toEqual({ kostenplaats: "Terras" });
  });

  it("een volle lijst: een duidelijke melding en niets opgeslagen", async () => {
    requirePrincipal.mockResolvedValue(principal("HQ_ADMIN"));
    h.voegToe.mockResolvedValueOnce({ ok: false, fout: "vol" });
    const r = await updateShiftAction("sh1", { kostenplaats: "Terras" });
    expect(r).toEqual({ ok: false, message: nl.newShiftForm.kostenplaatsVol });
    expect(h.updates).toHaveLength(0);
  });
});

describe("klus bewerken: favorieten automatisch accepteren", () => {
  it("voor één groep van het eigen bedrijf", async () => {
    const r = await updateShiftAction("sh1", { autoAccept: { aan: true, poolId: "p1" } });
    expect(r.ok).toBe(true);
    expect(h.poolVan).toHaveBeenCalledWith("org1", "p1");
    expect(h.zetAuto).toHaveBeenCalledWith("sh1", true, "p1");
  });

  it("voor alle favorieten", async () => {
    expect((await updateShiftAction("sh1", { autoAccept: { aan: true, poolId: null } })).ok).toBe(true);
    expect(h.poolVan).not.toHaveBeenCalled();
    expect(h.zetAuto).toHaveBeenCalledWith("sh1", true, null);
  });

  it("uit: de groep valt weg", async () => {
    expect((await updateShiftAction("sh1", { autoAccept: { aan: false, poolId: "p1" } })).ok).toBe(true);
    expect(h.zetAuto).toHaveBeenCalledWith("sh1", false, null);
  });

  it("een groep van een ander bedrijf (of een verwijderde): geweigerd, niets veranderd", async () => {
    h.poolVan.mockResolvedValue(false);
    const r = await updateShiftAction("sh1", { autoAccept: { aan: true, poolId: "vreemd" } });
    expect(r).toEqual({ ok: false, message: nl.newShiftForm.autoAcceptGroepWeg });
    expect(h.zetAuto).not.toHaveBeenCalled();
    expect(h.updates).toHaveLength(0);
  });

  it("zonder deze velden blijft alles zoals het was (oude formulieren)", async () => {
    expect((await updateShiftAction("sh1", { title: "Bar (terras)" })).ok).toBe(true);
    expect(h.updates[0]?.data).toEqual({ title: "Bar (terras)" });
    expect(h.zetAuto).not.toHaveBeenCalled();
    expect(h.voegToe).not.toHaveBeenCalled();
  });
});
