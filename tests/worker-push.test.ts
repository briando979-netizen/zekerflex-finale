import { beforeEach, describe, expect, it, vi } from "vitest";

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void kv.set(k, v),
}));
const sent: { userIds: string[]; title: string }[] = [];
vi.mock("@/lib/notifications/push", () => ({
  sendUserPush: async (userIds: string[], p: { title: string }) => {
    sent.push({ userIds, title: p.title });
    return 1;
  },
}));
let assignments: unknown[] = [];
/** inschrijvingen waarvan de dienst net is afgelopen en waar nog geen uren voor zijn ingediend */
let afgelopen: unknown[] = [];
/** inschrijvingen waarvan de klus al een kwartier loopt zonder check-in */
let teLaat: unknown[] = [];
vi.mock("@/lib/prisma", () => ({
  prisma: {
    shiftAssignment: {
      // honour the "recently assigned" filter the real query uses for 'uitgekozen'
      findMany: async (args: { where: { acceptedAt?: { gte: Date }; shift?: { endsAt?: unknown }; OR?: unknown; timesheet?: unknown } }) =>
        args.where.timesheet
          ? [] // beoordelingsverzoek (lib/notifications/afhandel-ronde.ts)
          : args.where.shift?.endsAt
          ? afgelopen
          : args.where.OR
          ? teLaat
          : args.where.acceptedAt
          ? (assignments as { acceptedAt: Date }[]).filter((a) => a.acceptedAt >= args.where.acceptedAt!.gte)
          : assignments,
    },
    user: { findMany: async () => [] },
  },
}));

const { sweepWorkerPushes } = await import("@/lib/notifications/worker-push");

const now = new Date("2026-10-22T08:00:00Z");
const H = 3_600_000;
function row(id: string, startsInMs: number, assignedAgoMs: number) {
  return {
    id,
    acceptedAt: new Date(now.getTime() - assignedAgoMs),
    freelancer: { userId: `u-${id}` },
    shift: { id: `s-${id}`, title: "Bediening", startsAt: new Date(now.getTime() + startsInMs), branch: { name: "Grand Café", tenant: { name: "Grand Café BV" } } },
  };
}

beforeEach(() => {
  kv.clear();
  sent.length = 0;
  afgelopen = [];
  teLaat = [];
});

describe("werknemer pushes", () => {
  it("een kwartier na de start nog niet ingecheckt: één seintje aan de werker, verder verandert er niets", async () => {
    assignments = [];
    teLaat = [{ ...row("laat", -20 * 60_000, 3 * 24 * H), timesheet: { id: "ts-9" }, freelancer: { userId: "u-laat", user: { fullName: "Sanne" } } }];
    const r = await sweepWorkerPushes(now);
    expect(r.afhandel).toBe(1);
    expect(sent.map((s) => `${s.userIds[0]}:${s.title}`)).toContain("u-laat:Nog niet ingecheckt: Bediening");
    expect((await sweepWorkerPushes(now)).afhandel).toBe(0);
  });

  it("na afloop van de dienst: één keer 'dien je uren in', ook bij een tweede ronde", async () => {
    assignments = [];
    afgelopen = [{ ...row("klaar", -9 * H, 3 * 24 * H), timesheet: { id: "ts-1" } }, { ...row("zonder", -9 * H, 3 * 24 * H), timesheet: null }];
    const r = await sweepWorkerPushes(now);
    expect(r.uren).toBe(2);
    const titles = sent.map((s) => `${s.userIds[0]}:${s.title}`);
    expect(titles).toContain("u-klaar:🏁 Je dienst zit erop");
    expect(titles).toContain("u-zonder:🏁 Je dienst zit erop");
    expect((await sweepWorkerPushes(now)).uren).toBe(0);
    expect(sent.length).toBe(2);
  });

  it("sends the right reminder per moment, once", async () => {
    assignments = [
      row("day", 23 * H, 3 * 24 * H), // tomorrow
      row("soon", 1.5 * H, 3 * 24 * H), // in 1,5 hours
      row("start", -10 * 60_000, 3 * 24 * H), // started 10 min ago
      row("far", 3 * 24 * H, 3 * 24 * H), // in 3 days — nothing yet
    ];
    await sweepWorkerPushes(now);
    const titles = sent.map((s) => `${s.userIds[0]}:${s.title}`);
    expect(titles).toContain("u-day:📅 Morgen werken");
    expect(titles).toContain("u-soon:⏰ Over 2 uur begint je klus");
    expect(titles).toContain("u-start:▶️ Je klus begint nu");
    expect(titles.some((t) => t.startsWith("u-far:"))).toBe(false);

    const count = sent.length;
    await sweepWorkerPushes(now); // second sweep: nothing new
    expect(sent.length).toBe(count);
  });

  it("skips 'vergeet niet in te checken' at the start for a company that turned check-in off (lib/checkin/vereist.ts), but not the other reminders", async () => {
    const zonder = (id: string, startsInMs: number) => {
      const r = row(id, startsInMs, 3 * 24 * H);
      return { ...r, shift: { ...r.shift, branch: { ...r.shift.branch, tenantId: "tnt-zonder" } } };
    };
    kv.set("incheck:instelling:tnt-zonder", { vereist: false, sinds: now.toISOString() });
    assignments = [zonder("zstart", -10 * 60_000), zonder("zsoon", 1.5 * H), row("start", -10 * 60_000, 3 * 24 * H)];
    await sweepWorkerPushes(now);
    const titles = sent.map((s) => `${s.userIds[0]}:${s.title}`);
    expect(titles).toContain("u-zsoon:⏰ Over 2 uur begint je klus");
    expect(titles).toContain("u-start:▶️ Je klus begint nu"); // een bedrijf zonder keuze: inchecken blijft nodig
    expect(titles.some((t) => t.startsWith("u-zstart:"))).toBe(false);
  });

  it("sends 'uitgekozen' for a fresh assignment and skips the 'morgen' reminder right after it", async () => {
    assignments = [row("new", 20 * H, 10 * 60_000)];
    await sweepWorkerPushes(now);
    expect(sent.map((s) => s.title)).toEqual(["🎉 Je bent uitgekozen!"]);
  });
});
