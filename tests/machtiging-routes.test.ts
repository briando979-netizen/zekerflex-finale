import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { isPublicApiRoute } from "@/lib/auth/public-routes";

// De routes bij de machtiging om te factureren (16 dec 2026, lib/machtiging): de pagina leest en wijzigt de stand via
// /api/me/machtiging; een werker zonder machtiging kan een aanbod niet accepteren (/api/shifts/<id>/offer), maar het wel afslaan.

const m = vi.hoisted(() => ({
  principal: { userId: "usr_werker", email: "werker@zekerflex.test", fullName: "Wendy Werker" } as Record<string, unknown>,
  kv: new Map<string, unknown>(),
  audits: [] as { action: string }[],
  record: vi.fn(async () => ({ status: "ACCEPTED", shiftFilled: false })),
  taken: vi.fn(),
}));

vi.mock("@/lib/auth/handlers", async () => {
  const { toErrorBody } = await import("@/lib/errors");
  type H = (req: Request, ctx: { params: Record<string, string>; principal: Record<string, unknown> }) => Promise<Response>;
  const wrap = (handler: H) => async (req: Request) => {
    try {
      return await handler(req, { params: {}, principal: m.principal });
    } catch (e) {
      const { status, body } = toErrorBody(e, { logged: true });
      return Response.json(body, { status });
    }
  };
  return { withAuth: wrap };
});
vi.mock("@/lib/auth", () => ({ requirePrincipal: async () => ({ userId: "usr_werker", fullName: "Wendy Werker" }), requireRole: () => undefined }));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (m.kv.has(k) ? structuredClone(m.kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void m.kv.set(k, structuredClone(v)),
}));
vi.mock("@/lib/audit", () => ({ recordAudit: async (i: { action: string }) => void m.audits.push(i) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: async () => ({ createdAt: new Date("2026-03-01T10:00:00.000Z") }) },
    freelancerProfile: { findUnique: async () => ({ id: "fp1" }) },
  },
}));
// de route van het aanbod
vi.mock("@/lib/notifications/dispatcher", () => ({ recordOfferResponse: (...a: unknown[]) => m.record(...(a as [])) }));
vi.mock("@/lib/notifications/employer-push", () => ({ pushShiftTaken: (...a: unknown[]) => m.taken(...a) }));
vi.mock("@/lib/run-after", () => ({ runAfter: (fn: () => unknown) => void fn() }));
vi.mock("@/lib/matching/reactie", () => ({ REACTIE_KLAAR_TEKST: "klaar" }));
vi.mock("@/lib/werkrecht/store", () => ({ eisWerkrecht: async () => undefined }));
vi.mock("@/lib/fiscal/eligibility", () => ({ eisUitzendGegevens: async () => undefined }));
vi.mock("@/lib/uitzend/partners", () => ({ isUitzendPartnerKlus: async () => false }));
vi.mock("@/lib/belgie/klus", () => ({ isBelgischeKlusId: async () => false }));
vi.mock("@/lib/onboarding/werker-poort-server", () => ({ eisOnboardingVoorReageren: async () => undefined }));

const machtiging = await import("@/app/api/me/machtiging/route");
const aanbod = await import("@/app/api/shifts/[shiftId]/offer/route");

type Handler = (r: Request, ctx?: unknown) => Promise<Response>;
const get = (route: unknown) => (route as Handler)(new Request("http://localhost/x"));
const post = (route: unknown, body: unknown) => (route as Handler)(new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) }));
const aanbodPost = (decision: string) =>
  (aanbod.POST as unknown as Handler)(new Request("http://localhost/api/shifts/shift1/offer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }) }), { params: Promise.resolve({ shiftId: "shift1" }) });

beforeEach(() => {
  vi.clearAllMocks();
  m.kv.clear();
  m.audits.length = 0;
});

describe("GET /api/me/machtiging", () => {
  it("standaard actief, sinds de aanmelding", async () => {
    const res = await get(machtiging.GET);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ actief: true, actiefSinds: "2026-03-01T10:00:00.000Z", ingetrokkenOp: null });
  });
});

describe("POST /api/me/machtiging", () => {
  it("intrekken: ingetrokken, met de reden in het auditlog; opnieuw geven: weer actief", async () => {
    const weg = await post(machtiging.POST, { actie: "intrekken" });
    expect(weg.status).toBe(200);
    const stand = (await weg.json()) as { actief: boolean; ingetrokkenOp: string | null };
    expect(stand.actief).toBe(false);
    expect(typeof stand.ingetrokkenOp).toBe("string");
    expect(m.kv.get("machtiging:usr_werker")).toMatchObject({ stand: "ingetrokken" });

    const terug = await post(machtiging.POST, { actie: "opnieuw" });
    expect(terug.status).toBe(200);
    const nu = (await terug.json()) as { actief: boolean; actiefSinds: string | null; ingetrokkenOp: string | null };
    expect(nu.actief).toBe(true);
    expect(nu.ingetrokkenOp).toBeNull();
    expect(typeof nu.actiefSinds).toBe("string");
    expect(m.audits.map((a) => a.action)).toEqual(["machtiging.ingetrokken", "machtiging.opnieuw-gegeven"]);
  });

  it("een onbekende of ontbrekende actie is een 422 en verandert niets", async () => {
    for (const body of [{ actie: "wis" }, {}, null, { actie: 3 }]) {
      const res = await post(machtiging.POST, body);
      expect(res.status, JSON.stringify(body)).toBe(422);
    }
    expect(m.kv.size).toBe(0);
    expect(m.audits).toEqual([]);
  });
});

describe("POST /api/shifts/<id>/offer zonder machtiging", () => {
  it("accepteren: 412 met de sleutel, en er wordt niets vastgelegd", async () => {
    await post(machtiging.POST, { actie: "intrekken" });
    const res = await aanbodPost("ACCEPTED");
    expect(res.status).toBe(412);
    const body = (await res.json()) as { error: { code: string; sleutel: string } };
    expect(body.error).toMatchObject({ code: "PRECONDITION_FAILED", sleutel: "machtiging.ingetrokken" });
    expect(m.record).not.toHaveBeenCalled();
  });

  it("afslaan mag altijd", async () => {
    await post(machtiging.POST, { actie: "intrekken" });
    const res = await aanbodPost("DECLINED");
    expect(res.status).toBe(200);
    expect(m.record).toHaveBeenCalledWith("shift1", "fp1", "DECLINED");
  });

  it("met de machtiging, of na opnieuw geven, kan accepteren gewoon", async () => {
    expect((await aanbodPost("ACCEPTED")).status).toBe(200);
    await post(machtiging.POST, { actie: "intrekken" });
    await post(machtiging.POST, { actie: "opnieuw" });
    expect((await aanbodPost("ACCEPTED")).status).toBe(200);
    expect(m.record).toHaveBeenCalledTimes(2);
  });
});

describe("toegang", () => {
  const bron = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

  it("de route is niet openbaar, alleen voor werkers, en exporteert alleen handlers", () => {
    expect(isPublicApiRoute("/api/me/machtiging")).toBe(false);
    const route = bron("app/api/me/machtiging/route.ts");
    expect(route).toMatch(/export const GET = withAuth\(/);
    expect(route).toMatch(/export const POST = withAuth\(/);
    expect(route.match(/requireRole\(principal, "FREELANCER"\)/g)).toHaveLength(2);
    const exports = [...route.matchAll(/^export (?:const|async function|function) (\w+)/gm)].map((x) => x[1]).sort();
    expect(exports).toEqual(["GET", "POST", "dynamic", "runtime"]);
  });
});
