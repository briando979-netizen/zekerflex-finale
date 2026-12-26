import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Principal } from "@/lib/auth";

// "Eerder naar huis sturen" door het bedrijf (lib/timesheets/naar-huis.ts, 26 dec 2026): geen werk = de geplande uren (100%),
// een uitzondering = de gewerkte uren; alleen tijdens de klus, één keer, en de kracht krijgt een push.

const h = vi.hoisted(() => ({
  ts: null as null | Record<string, unknown>,
  kv: new Map<string, unknown>(),
  updates: [] as { where: unknown; data: { actualEnd: Date; billableMinutes: number } }[],
  pushes: [] as { ids: string[]; push: { title: string; body: string } }[],
  tasks: [] as Promise<unknown>[],
}));

vi.mock("@/lib/run-after", () => ({ runAfter: (t: () => Promise<unknown>) => void h.tasks.push(t()) }));
vi.mock("@/lib/notifications/push", () => ({
  sendUserPush: async (ids: string[], push: { title: string; body: string }) => (h.pushes.push({ ids, push }), 1),
}));
const requirePrincipal = vi.fn();
vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return { ...actual, requirePrincipal: () => requirePrincipal() };
});
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/dashboard/employer", () => ({ resolveEmployerScope: async () => ({ tenantIds: ["org1"], branchIds: null }) }));
vi.mock("@/lib/audit", () => ({ recordAudit: async () => undefined }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    shift: {
      findFirst: async () => ({
        id: "sh1",
        title: "Bediening",
        status: "FILLED",
        startsAt: new Date("2026-12-28T09:00:00+01:00"),
        endsAt: new Date("2026-12-28T17:00:00+01:00"),
        breakMinutes: 30,
        hourlyRateCents: 1800,
        positions: 1,
        branch: { id: "b1", name: "Terras", tenantId: "org1", postalCode: "1011AB" },
        assignments: [{ id: "a1", freelancer: { id: "fp1", userId: "w1", user: { fullName: "Sanne de Vries" } } }],
      }),
    },
    timesheet: {
      findFirst: async () => h.ts,
      updateMany: async (args: { where: unknown; data: { actualEnd: Date; billableMinutes: number } }) => (h.updates.push(args), { count: 1 }),
    },
    keyValueStore: {
      findUnique: async ({ where }: { where: { key: string } }) => (h.kv.has(where.key) ? { key: where.key, value: h.kv.get(where.key) } : null),
      upsert: async ({ where, create }: { where: { key: string }; create: { value: unknown } }) => void h.kv.set(where.key, create.value),
    },
    user: { findMany: async () => [] },
  },
}));

import { stuurNaarHuisAction } from "@/app/werkgever/diensten/[shiftId]/actions";

const manager = {
  userId: "mgr1",
  email: "manager@example.test",
  fullName: "Manager",
  emailVerifiedAt: new Date(),
  grants: [{ role: "LOCAL_MANAGER", organizationId: "org1", locationIds: ["b1"] }],
  memberships: [],
  managedBranchIds: ["b1"],
} as unknown as Principal;

function briefje(extra: Record<string, unknown> = {}) {
  return {
    id: "ts1",
    status: "DRAFT",
    scheduledStart: new Date("2026-12-28T09:00:00+01:00"),
    scheduledEnd: new Date("2026-12-28T17:00:00+01:00"),
    actualStart: new Date("2026-12-28T08:55:00+01:00"),
    actualEnd: null,
    breakMinutes: 30,
    freelancer: { userId: "w1", user: { fullName: "Sanne de Vries" } },
    ...extra,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-28T12:00:00+01:00"));
  requirePrincipal.mockResolvedValue(manager);
  h.ts = briefje();
  h.kv.clear();
  h.updates.length = 0;
  h.pushes.length = 0;
  h.tasks.length = 0;
});
afterEach(() => vi.useRealTimers());

describe("stuurNaarHuisAction", () => {
  it("geen werk om 12:00: de geplande 7,5 uur, vastgelegd, en de kracht krijgt een push", async () => {
    const r = await stuurNaarHuisAction("sh1", "ts1", "geen-werk");
    expect(r.ok).toBe(true);
    expect(r.message).toContain("Sanne");
    expect(h.updates).toHaveLength(1);
    expect(h.updates[0]?.data.billableMinutes).toBe(450);
    expect(h.updates[0]?.data.actualEnd.toISOString()).toBe("2026-12-28T11:00:00.000Z");
    expect(h.kv.get("timesheet-naar-huis:ts1")).toMatchObject({ door: "bedrijf", reden: "geen-werk" });
    await Promise.all(h.tasks);
    expect(h.pushes[0]?.ids).toEqual(["w1"]);
    expect(h.pushes[0]?.push.title).toContain("Bediening");
  });

  it("een uitzondering (legitimatie, vereiste): alleen de gewerkte uren", async () => {
    const r = await stuurNaarHuisAction("sh1", "ts1", "uitzondering");
    expect(r.ok).toBe(true);
    // 08:55 tot 12:00 = 185 minuten, min de geplande pauze van 30
    expect(h.updates[0]?.data.billableMinutes).toBe(155);
    expect(h.kv.get("timesheet-naar-huis:ts1")).toMatchObject({ door: "bedrijf", reden: "uitzondering" });
  });

  it("vóór de start kan het niet: dan is het annuleren", async () => {
    vi.setSystemTime(new Date("2026-12-28T08:30:00+01:00"));
    const r = await stuurNaarHuisAction("sh1", "ts1", "geen-werk");
    expect(r.ok).toBe(false);
    expect(h.updates).toHaveLength(0);
  });

  it("in het laatste kwartier valt er niets meer eerder te stoppen", async () => {
    vi.setSystemTime(new Date("2026-12-28T16:50:00+01:00"));
    const r = await stuurNaarHuisAction("sh1", "ts1", "geen-werk");
    expect(r.ok).toBe(false);
    expect(h.updates).toHaveLength(0);
  });

  it("één keer: al naar huis gestuurd of de uren al ingediend gaat niet nog eens", async () => {
    h.kv.set("timesheet-naar-huis:ts1", { door: "bedrijf", reden: "geen-werk", op: "2026-12-28T10:00:00.000Z" });
    expect((await stuurNaarHuisAction("sh1", "ts1", "geen-werk")).ok).toBe(false);
    h.kv.clear();
    h.ts = briefje({ status: "SUBMITTED" });
    expect((await stuurNaarHuisAction("sh1", "ts1", "geen-werk")).ok).toBe(false);
    expect(h.updates).toHaveLength(0);
  });

  it("al eerder uitgecheckt: die tijd blijft staan", async () => {
    h.ts = briefje({ actualEnd: new Date("2026-12-28T11:30:00+01:00") });
    const r = await stuurNaarHuisAction("sh1", "ts1", "geen-werk");
    expect(r.ok).toBe(true);
    expect(h.updates[0]?.data.actualEnd.toISOString()).toBe("2026-12-28T10:30:00.000Z");
    expect(h.updates[0]?.data.billableMinutes).toBe(450);
  });

  it("een onbekende reden wordt geweigerd", async () => {
    const r = await stuurNaarHuisAction("sh1", "ts1", "ruzie" as never);
    expect(r.ok).toBe(false);
    expect(h.updates).toHaveLength(0);
  });
});
