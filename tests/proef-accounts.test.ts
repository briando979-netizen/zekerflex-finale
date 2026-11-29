import { beforeEach, describe, expect, it, vi } from "vitest";

// 29 nov 2026 (eigenaar): "een inlog van elke dashboardtype waarmee ik alles kan doen, volledig geverifieerd". De proefaccounts
// (lib/demo/proef-accounts.ts) moeten eigen test zijn (geen echte werkers bereiken), kosteloos, goedgekeurd, en nergens
// meetellen; opnieuw klaarzetten maakt niets dubbel.

interface U { id: string; email: string; kycStatus?: string; emailVerifiedAt?: Date | null; memberships: { tenantId: string; role: string }[] }
const users: U[] = [];
const tenants: { id: string; name: string }[] = [];
const profielen = new Map<string, Record<string, unknown>>();
const vestigingen = new Map<string, Record<string, unknown>>();
const kv = new Map<string, unknown>();
let teller = 0;

const prismaMock = {
  user: {
    findUnique: async ({ where }: { where: { email: string } }) => users.find((u) => u.email === where.email) ?? null,
    findMany: async ({ where }: { where: { email: { in: string[] } } }) => users.filter((u) => where.email.in.includes(u.email)),
    create: async ({ data }: { data: { email: string; memberships: { create: { tenantId: string; role: string } } } }) => {
      const u: U = { id: `u${++teller}`, email: data.email, memberships: [data.memberships.create] };
      users.push(u);
      return { id: u.id };
    },
    update: async ({ where, data }: { where: { id: string }; data: Partial<U> }) => {
      const u = users.find((x) => x.id === where.id);
      if (u) Object.assign(u, data);
      return u;
    },
    updateMany: async () => ({ count: 0 }),
  },
  tenant: {
    create: async ({ data }: { data: { name: string } }) => {
      const t = { id: `t${++teller}`, name: data.name };
      tenants.push(t);
      return { id: t.id };
    },
  },
  freelancerProfile: {
    upsert: async ({ where, create }: { where: { userId: string }; create: Record<string, unknown> }) => {
      if (!profielen.has(where.userId)) profielen.set(where.userId, create);
      return profielen.get(where.userId);
    },
  },
  branch: {
    upsert: async ({ where, create }: { where: { id: string }; create: Record<string, unknown> }) => {
      if (!vestigingen.has(where.id)) vestigingen.set(where.id, create);
      return vestigingen.get(where.id);
    },
  },
  $transaction: async <T,>(fn: (tx: unknown) => Promise<T>) => fn(prismaMock),
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const eigenTest: { soort: string; id: string }[] = [];
const goedgekeurd: string[] = [];
const kosteloos: { userId: string; tenantIds: string[] }[] = [];
const dashboards: { tenantId: string; soort: string }[] = [];
vi.mock("@/lib/admin/eigen-test", () => ({ zetEigenTest: async (soort: string, id: string) => void eigenTest.push({ soort, id }) }));
vi.mock("@/lib/company/verified", () => ({ setTenantApproval: async (id: string, aan: boolean) => void (aan && goedgekeurd.push(id)) }));
vi.mock("@/lib/billing/comp", () => ({ setComp: async (i: { userId: string; tenantIds: string[] }) => void kosteloos.push(i) }));
vi.mock("@/lib/werkgever/werkruimte-server", () => ({ voegDashboardToe: async (tenantId: string, soort: string) => void dashboards.push({ tenantId, soort }) }));
vi.mock("@/lib/fiscal/store", () => ({ setFiscal: async () => undefined }));
vi.mock("@/lib/auth/sessie-intrekken", () => ({ trekSessiesIn: async () => undefined }));
vi.mock("@/lib/audit", () => ({ recordAudit: async () => undefined }));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void kv.set(k, v),
}));

const { zetProefAccountsKlaar, proefAccountStatus, proefWachtwoordTonen } = await import("@/lib/demo/proef-accounts");
const { PROEF_SOORTEN, proefEmail } = await import("@/lib/demo/proef-soorten");
const { isReservedTestAddress } = await import("@/lib/mail/test-adres");
const { isTestAccount } = await import("@/lib/admin/onboarding-model");

const door = { userId: "admin1", name: "eigenaar" };

describe("proefaccounts per dashboard", () => {
  beforeEach(() => {
    users.length = 0;
    tenants.length = 0;
    profielen.clear();
    vestigingen.clear();
    kv.clear();
    eigenTest.length = 0;
    goedgekeurd.length = 0;
    kosteloos.length = 0;
    dashboards.length = 0;
  });

  it("één werker en één bedrijf per dashboard, op een .test-adres dat nergens meetelt", () => {
    expect(PROEF_SOORTEN).toEqual(["werker", "personeel", "rijschool", "horeca", "website", "webshop"]);
    for (const s of PROEF_SOORTEN) {
      expect(isReservedTestAddress(proefEmail(s)), s).toBe(true);
      expect(isTestAccount({ email: proefEmail(s), rollen: ["HQ_ADMIN"], disabledAt: null, tenantNamen: [] }), s).toBe(true);
    }
  });

  it("zet alles klaar: geverifieerd, eigen test, goedgekeurd, kosteloos, met het juiste dashboard", async () => {
    const w = await zetProefAccountsKlaar(door);
    expect(w).toMatch(/^Proef-[A-Z2-9]{5}-[A-Z2-9]{5}$/);
    expect(await proefWachtwoordTonen()).toBe(w);
    expect(users).toHaveLength(6);
    expect(users.every((u) => u.kycStatus === "VERIFIED" && u.emailVerifiedAt instanceof Date)).toBe(true);
    // werker: FREELANCER op het platform, met profiel (woonplek), eigen test
    const werker = users.find((u) => u.email === proefEmail("werker"));
    expect(werker?.memberships).toEqual([{ tenantId: "org_platform", role: "FREELANCER" }]);
    expect(profielen.has(werker?.id ?? "")).toBe(true);
    // vijf bedrijven: elk eigen test, goedgekeurd, kosteloos en met zijn eigen dashboard
    expect(tenants).toHaveLength(5);
    expect(eigenTest.filter((e) => e.soort === "tenant").map((e) => e.id).sort()).toEqual(tenants.map((t) => t.id).sort());
    expect(eigenTest.filter((e) => e.soort === "user")).toHaveLength(6);
    expect(goedgekeurd.sort()).toEqual(tenants.map((t) => t.id).sort());
    expect(kosteloos).toHaveLength(5);
    expect(dashboards.map((d) => d.soort)).toEqual(["personeel", "rijschool", "horeca", "website", "webshop"]);
    expect([...vestigingen.keys()].sort()).toEqual(["proef_loc_horeca", "proef_loc_personeel", "proef_loc_rijschool"]);
  });

  it("opnieuw klaarzetten maakt niets dubbel en houdt het wachtwoord", async () => {
    const w1 = await zetProefAccountsKlaar(door);
    const w2 = await zetProefAccountsKlaar(door);
    expect(w2).toBe(w1);
    expect(users).toHaveLength(6);
    expect(tenants).toHaveLength(5);
    expect(Object.values(await proefAccountStatus()).every(Boolean)).toBe(true);
  });
});
