import { beforeEach, describe, expect, it, vi } from "vitest";

// Beheer → Medewerkers & rechten (29 dec 2026): het model, en de API die alles via de bestaande functies laat lopen
// (klantenservice en verkopers, met hun eigen audit en uitnodigingsmail). Prisma, KV en mail zijn nagemaakt.

const m = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  users: [] as { id: string; email: string; fullName: string; admin: boolean }[],
  mails: [] as { to: string; subject: string; text: string }[],
  audits: [] as { action: string; summary: string }[],
  mailLukt: true,
  rol: "PLATFORM_ADMIN",
}));

const alsUser = (u: (typeof m.users)[number]) => ({ id: u.id, email: u.email, fullName: u.fullName, lastLoginAt: null, memberships: u.admin ? [{ id: "lid" }] : [] });

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: async ({ where }: { where: { id?: string; email?: string } }) => {
        const u = m.users.find((x) => x.id === where.id || x.email === where.email);
        return u ? alsUser(u) : null;
      },
      findMany: async ({ where }: { where: { id: { in: string[] } } }) => m.users.filter((u) => where.id.in.includes(u.id)).map(alsUser),
    },
  },
}));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => structuredClone(m.kv.get(k) ?? null),
  kvSet: async (k: string, v: unknown) => void m.kv.set(k, structuredClone(v)),
  kvGetMany: async () => new Map(),
}));
vi.mock("@/lib/audit", () => ({ recordAudit: async (a: { action: string; summary: string }) => void m.audits.push(a) }));
vi.mock("@/lib/mail", () => ({
  sendMail: async (x: { to: string; subject: string; text: string }) => {
    m.mails.push(x);
    return { delivered: m.mailLukt };
  },
  mailShell: (_k: string, html: string) => html,
  mailButton: () => "",
  escapeHtml: (s: string) => s,
}));
vi.mock("@/lib/auth", async () => {
  const { AppError } = await import("@/lib/errors");
  return {
    requirePrincipal: async () => ({ userId: "baas" }),
    requireRole: (_p: unknown, ...rollen: string[]) => {
      if (!rollen.includes(m.rol)) throw AppError.forbidden();
    },
    assertOrganizationAccess: () => undefined,
    assertBranchAccess: () => undefined,
  };
});

import { POST } from "@/app/api/admin/medewerkers/route";
import { medewerkersOverzicht } from "@/lib/medewerkers/overzicht";
import { BEHEERDER_LABEL, DASHBOARDS, DASHBOARD_IDS } from "@/lib/medewerkers/rechten";

const KS = "systeem:klantenservice";
const VK = "systeem:salespartners";

async function post(body: unknown) {
  const res = await POST(new Request("http://localhost/api/admin/medewerkers", { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({}) });
  return { status: res.status, data: (await res.json()) as Record<string, any> };
}

beforeEach(() => {
  m.kv.clear();
  m.mails.length = 0;
  m.audits.length = 0;
  m.mailLukt = true;
  m.rol = "PLATFORM_ADMIN";
  m.users = [
    { id: "u1", email: "een@voorbeeld.test", fullName: "Testpersoon Een", admin: false },
    { id: "baas", email: "baas@voorbeeld.test", fullName: "Testbaas", admin: true },
  ];
});

describe("de lijst met dashboards", () => {
  it("heeft klantenservice en verkoper, en nooit volledig beheer", () => {
    expect(DASHBOARDS.map((d) => d.id)).toEqual([...DASHBOARD_IDS]);
    expect(DASHBOARDS.map((d) => d.adres)).toEqual(["/klantenservice", "/partner"]);
    expect(DASHBOARD_IDS.some((id) => /admin|beheer/i.test(id))).toBe(false);
    expect(BEHEERDER_LABEL).toBe("Beheerder (alles)");
  });
});

describe("een recht aan- en uitzetten", () => {
  it("gebruikt per dashboard de bestaande functie, met audit, en stuurt geen mail", async () => {
    const aan = await post({ actie: "recht", userId: "u1", dashboard: "klantenservice", aan: true });
    expect(aan.status).toBe(200);
    expect(Object.keys(m.kv.get(KS) as object)).toEqual(["u1"]);
    expect(aan.data.overzicht.medewerkers[0]).toMatchObject({ userId: "u1", beheerder: false, rechten: { klantenservice: expect.any(String) } });

    await post({ actie: "recht", userId: "u1", dashboard: "verkoper", aan: true });
    expect(Object.keys(m.kv.get(VK) as object)).toEqual(["u1"]);

    const uit = await post({ actie: "recht", userId: "u1", dashboard: "klantenservice", aan: false });
    expect(m.kv.get(KS)).toEqual({});
    expect(Object.keys(uit.data.overzicht.medewerkers[0].rechten)).toEqual(["verkoper"]);
    expect(m.audits.map((a) => a.action)).toEqual(["klantenservice.aan", "salespartner.aan", "klantenservice.uit"]);
    expect(m.mails).toHaveLength(0);
  });

  it("uitzetten haalt ook een oude uitnodiging weg", async () => {
    m.kv.set("systeem:klantenservice-uitnodigingen", { "een@voorbeeld.test": { naam: "", door: "baas", op: "2026-12-29T10:00:00.000Z" } });
    await post({ actie: "recht", userId: "u1", dashboard: "klantenservice", aan: false });
    expect((await medewerkersOverzicht()).uitnodigingen).toEqual([]);
  });

  it("beschermt een beheerder en kent geen beheerrecht", async () => {
    m.kv.set(VK, { baas: "2026-12-01T10:00:00.000Z" });
    const r = await post({ actie: "recht", userId: "baas", dashboard: "verkoper", aan: false });
    expect(r.status).toBe(412);
    expect(Object.keys(m.kv.get(VK) as object)).toEqual(["baas"]);
    expect((await medewerkersOverzicht()).medewerkers[0]?.beheerder).toBe(true);
    expect((await post({ actie: "recht", userId: "u1", dashboard: "PLATFORM_ADMIN", aan: true })).status).toBe(422);
    expect((await post({ actie: "uitnodigen", email: "baas@voorbeeld.test", dashboards: ["verkoper"] })).status).toBe(412);
    expect(m.mails).toHaveLength(0);
  });

  it("is alleen voor de platformbeheerder", async () => {
    m.rol = "HQ_ADMIN";
    const r = await post({ actie: "recht", userId: "u1", dashboard: "klantenservice", aan: true });
    expect(r.status).toBe(403);
    expect(m.kv.size).toBe(0);
  });
});

describe("een nieuwe medewerker uitnodigen", () => {
  const nieuw = { actie: "uitnodigen", naam: "Testpersoon Twee", email: "Twee@voorbeeld.test", dashboards: ["klantenservice", "verkoper"] };

  it("zonder account: een link per dashboard, nooit een wachtwoord, en op de wachtlijst", async () => {
    const r = await post(nieuw);
    expect(r.status).toBe(200);
    expect(r.data.resultaten.map((x: { status: string }) => x.status)).toEqual(["uitgenodigd", "uitgenodigd"]);
    expect(m.mails).toHaveLength(2);
    expect(m.mails.map((x) => x.to)).toEqual(["twee@voorbeeld.test", "twee@voorbeeld.test"]);
    expect(m.mails[0]?.text).toContain("/uitnodiging/klantenservice?token=");
    expect(m.mails[1]?.text).toContain("/uitnodiging/verkoper?token=");
    for (const mail of m.mails) expect(mail.text).not.toMatch(/wachtwoord|password/i);
    expect(m.kv.has(KS)).toBe(false);
    expect(r.data.overzicht.uitnodigingen).toHaveLength(2);
    for (const a of m.audits) expect(a.summary).not.toMatch(/Testpersoon|@/);

    const weg = await post({ actie: "intrekken", email: "twee@voorbeeld.test", dashboard: "verkoper" });
    expect(weg.data.overzicht.uitnodigingen.map((u: { dashboard: string }) => u.dashboard)).toEqual(["klantenservice"]);
    expect((await post({ actie: "intrekken", email: "twee@voorbeeld.test", dashboard: "verkoper" })).status).toBe(404);
  });

  it("met account: het recht staat meteen aan; een mislukte mail wordt eerlijk gemeld", async () => {
    m.mailLukt = false;
    const r = await post({ ...nieuw, email: "een@voorbeeld.test", dashboards: ["klantenservice"] });
    expect(r.data.resultaten).toEqual([{ dashboard: "klantenservice", status: "partner", gemaild: false }]);
    expect(Object.keys(m.kv.get(KS) as object)).toEqual(["u1"]);
  });

  it("zonder account en mail mislukt: een fout, niets op de wachtlijst", async () => {
    m.mailLukt = false;
    const r = await post(nieuw);
    expect(r.status).toBe(412);
    expect((await medewerkersOverzicht()).uitnodigingen).toEqual([]);
  });

  it("vraagt om een e-mailadres en een dashboard", async () => {
    expect((await post({ ...nieuw, email: "geen" })).status).toBe(422);
    expect((await post({ ...nieuw, dashboards: [] })).status).toBe(422);
  });
});
