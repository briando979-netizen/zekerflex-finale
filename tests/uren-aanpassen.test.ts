import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_AANPASSINGEN,
  aanpassingSleutel,
  aanpassingenUit,
  isAangepast,
  metAanpassing,
  naIndienenAangepast,
  redenProbleem,
  stand,
  type UrenAanpassing,
} from "@/lib/timesheets/aanpassing";

// Uren aanpassen, ook na het indienen, altijd met een reden die het bedrijf ziet (26 dec 2026, eigenaar).

const ROOT = path.resolve(__dirname, "..");
const bron = (f: string) => readFileSync(path.join(ROOT, f), "utf8").split("\r\n").join("\n");
const om = (hhmm: string) => `2026-12-28T${hhmm}:00+01:00`;
/** zoals de browser het stuurt (toISOString, met Z) */
const iso = (hhmm: string) => new Date(om(hhmm)).toISOString();

const h = vi.hoisted(() => ({
  ts: null as null | Record<string, unknown>,
  kv: new Map<string, unknown>(),
  updates: [] as { where: unknown; data: Record<string, unknown> }[],
  pushes: [] as unknown[][],
  tasks: [] as Promise<unknown>[],
}));

vi.mock("@/lib/run-after", () => ({ runAfter: (t: () => Promise<unknown>) => void h.tasks.push(t()) }));
vi.mock("@/lib/notifications/employer-push", () => ({ pushHoursAangepast: async (...a: unknown[]) => void h.pushes.push(a) }));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: async () => undefined }));
vi.mock("@/lib/redis", () => ({ acquireLock: async () => async () => undefined }));
vi.mock("@/lib/audit", () => ({ recordAudit: async () => undefined }));
vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return {
    ...actual,
    requirePrincipal: async () => ({
      userId: "w1",
      fullName: "Sanne de Vries",
      email: "sanne@werker.test",
      grants: [{ role: "FREELANCER", organizationId: null, locationIds: [] }],
      memberships: [],
      managedBranchIds: [],
    }),
  };
});
vi.mock("@/lib/prisma", () => ({
  prisma: {
    freelancerProfile: { findUnique: async () => ({ id: "fp1" }) },
    timesheet: {
      findFirst: async () => h.ts,
      updateMany: async (args: { where: unknown; data: Record<string, unknown> }) => (h.updates.push(args), { count: 1 }),
    },
    keyValueStore: {
      findUnique: async ({ where }: { where: { key: string } }) => (h.kv.has(where.key) ? { key: where.key, value: h.kv.get(where.key) } : null),
      upsert: async ({ where, create }: { where: { key: string }; create: { value: unknown } }) => void h.kv.set(where.key, create.value),
    },
  },
}));

import { POST } from "@/app/api/timesheets/[timesheetId]/aanpassen/route";

function ingediend(extra: Record<string, unknown> = {}) {
  return {
    id: "ts1",
    status: "SUBMITTED",
    scheduledStart: new Date(om("09:00")),
    scheduledEnd: new Date(om("17:00")),
    actualStart: new Date(om("09:00")),
    actualEnd: new Date(om("17:00")),
    breakMinutes: 30,
    billableMinutes: 450,
    assignment: { shiftId: "sh1", shift: { breakMinutes: 30 } },
    ...extra,
  };
}

function verzoek(body: Record<string, unknown>) {
  return POST(new Request("http://app:3000/api/timesheets/ts1/aanpassen", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ timesheetId: "ts1" }),
  });
}

beforeEach(() => {
  h.ts = ingediend();
  h.kv.clear();
  h.updates.length = 0;
  h.pushes.length = 0;
  h.tasks.length = 0;
});

describe("de regels", () => {
  it("een verschil onder de minuut telt niet als aanpassing; een minuut of een andere pauze wel", () => {
    const voor = { start: "2026-12-28T08:00:00.000Z", end: "2026-12-28T16:00:40.000Z", pauze: 30 };
    expect(isAangepast({ voor, na: { start: "2026-12-28T08:00:00.000Z", end: "2026-12-28T16:00:00.000Z", pauze: 30 } })).toBe(false);
    expect(isAangepast({ voor, na: { start: "2026-12-28T08:00:00.000Z", end: "2026-12-28T16:01:40.000Z", pauze: 30 } })).toBe(true);
    expect(isAangepast({ voor, na: { ...voor, pauze: 15 } })).toBe(true);
  });

  it("een reden is verplicht en zegt iets", () => {
    expect(redenProbleem(undefined)).toBe("leeg");
    expect(redenProbleem("   ")).toBe("leeg");
    expect(redenProbleem("ok")).toBe("kort");
    expect(redenProbleem("Half uur langer op verzoek van de chef")).toBeNull();
  });

  it("bewaart de laatste aanpassingen en herkent een aanpassing na het indienen", () => {
    const a = (i: number, moment: UrenAanpassing["moment"] = "bij-indienen"): UrenAanpassing => ({
      moment,
      reden: `reden ${i}`,
      op: "2026-12-28T12:00:00.000Z",
      van: stand({ start: om("09:00"), end: om("17:00"), pauze: 30, minuten: 450 }),
      naar: stand({ start: om("09:00"), end: om("17:30"), pauze: 30, minuten: 480 }),
    });
    let lijst: UrenAanpassing[] = [];
    for (let i = 0; i < MAX_AANPASSINGEN + 3; i++) lijst = metAanpassing(lijst, a(i));
    expect(lijst).toHaveLength(MAX_AANPASSINGEN);
    expect(lijst[0]?.reden).toBe("reden 3");
    expect(naIndienenAangepast(lijst)).toBe(false);
    expect(naIndienenAangepast(metAanpassing(lijst, a(99, "na-indienen")))).toBe(true);
    expect(aanpassingenUit([a(1), { moment: "ooit" }, null])).toHaveLength(1);
    expect(aanpassingenUit("kapot")).toEqual([]);
    expect(aanpassingSleutel("ts1")).toBe("timesheet-aanpassing:ts1");
  });
});

describe("POST /api/timesheets/:id/aanpassen", () => {
  it("past ingediende uren aan, met reden: nieuwe minuten, opnieuw ter goedkeuring, reden bewaard, bedrijf gemeld", async () => {
    const res = await verzoek({ actualStart: iso("09:00"), actualEnd: iso("17:30"), breakMinutes: 30, reden: "Half uur langer op verzoek van de chef" });
    expect(res.status).toBe(200);
    expect(h.updates).toHaveLength(1);
    expect(h.updates[0]?.where).toMatchObject({ id: "ts1", status: "SUBMITTED" });
    expect(h.updates[0]?.data.billableMinutes).toBe(480);
    expect(h.updates[0]?.data.submittedAt).toBeInstanceOf(Date);
    const lijst = aanpassingenUit(h.kv.get("timesheet-aanpassing:ts1"));
    expect(lijst).toHaveLength(1);
    expect(lijst[0]).toMatchObject({ moment: "na-indienen", reden: "Half uur langer op verzoek van de chef" });
    expect(lijst[0]?.van.minuten).toBe(450);
    expect(lijst[0]?.naar.minuten).toBe(480);
    await Promise.all(h.tasks);
    expect(h.pushes[0]).toEqual(["sh1", "ts1", "Sanne de Vries", 480, "Half uur langer op verzoek van de chef"]);
  });

  it("zonder reden kan het niet", async () => {
    const res = await verzoek({ actualStart: iso("09:00"), actualEnd: iso("17:30"), breakMinutes: 30, reden: "" });
    expect(res.status).toBe(422);
    expect(h.updates).toHaveLength(0);
  });

  it("niets veranderd: geen aanpassing", async () => {
    const res = await verzoek({ actualStart: iso("09:00"), actualEnd: iso("17:00"), breakMinutes: 30, reden: "Gewoon nog een keer" });
    expect(res.status).toBe(422);
    expect(h.updates).toHaveLength(0);
  });

  it("al goedgekeurd, nog niet ingediend of in een correctie: niet via deze weg", async () => {
    for (const status of ["APPROVED", "PAID", "DRAFT", "DISPUTED"]) {
      h.ts = ingediend({ status });
      const res = await verzoek({ actualStart: iso("09:00"), actualEnd: iso("17:30"), breakMinutes: 30, reden: "Half uur langer gebleven" });
      expect(res.status, status).toBe(412);
    }
    expect(h.updates).toHaveLength(0);
  });

  it("eerder naar huis gestuurd door het bedrijf: ook na aanpassen de geplande uren", async () => {
    h.kv.set("timesheet-naar-huis:ts1", { door: "bedrijf", reden: "geen-werk", op: "2026-12-28T11:00:00.000Z" });
    h.ts = ingediend({ actualEnd: new Date(om("12:00")), billableMinutes: 450 });
    const res = await verzoek({ actualStart: iso("09:00"), actualEnd: iso("12:15"), breakMinutes: 0, reden: "Kwartier later weg dan ik invulde" });
    expect(res.status).toBe(200);
    expect(h.updates[0]?.data.billableMinutes).toBe(450);
  });
});

describe("alleen na het indienen is de reden verplicht (eigenaar 27 dec), en het bedrijf ziet hem", () => {
  it("de eerste keer indienen vraagt geen verplichte reden", () => {
    const s = bron("app/api/timesheets/[timesheetId]/submit/route.ts");
    expect(s).not.toContain("redenProbleem(");
    expect(s).not.toContain("voegAanpassingToe(");
    const f = bron("components/app/TimesheetSubmitForm.tsx");
    expect(f).not.toContain("T.redenVerplicht");
    expect(f).toContain("<UrenAanpassen");
  });

  it("aanpassen na het indienen vraagt de reden wel", () => {
    expect(bron("components/app/UrenAanpassen.tsx")).toContain("T.redenVerplicht");
    expect(bron("app/api/timesheets/[timesheetId]/aanpassen/route.ts")).toContain('moment: "na-indienen"');
  });

  it("aangepaste uren gaan niet vanzelf: niet in bulk, niet automatisch, en het bedrijf ziet de reden", () => {
    expect(bron("app/werkgever/uren/page.tsx")).toContain("naIndienenAangepast(");
    expect(bron("app/werkgever/uren/page.tsx")).toContain("h.aangepastNa");
    expect(bron("lib/autopilot/actions.ts")).toContain("naIndienenAangepast(");
  });
});
