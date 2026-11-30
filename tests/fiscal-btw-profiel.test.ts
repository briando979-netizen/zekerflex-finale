import { beforeEach, describe, expect, it, vi } from "vitest";

// 30 nov 2026: de btw-controle van het fiscale formulier bleef in de fiscale KV. Matching, push en spoed lezen alleen
// FreelancerProfile.vatValid, dus een zzp'er met een gecontroleerd btw-nummer kreeg nooit een klus. Nu zet het opslaan
// de btw-vlag ook op het profiel, en een storing daarbij blokkeert het opslaan niet.

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  principal: { userId: "u1", grants: [] },
  vies: vi.fn(),
  updateMany: vi.fn(),
}));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => h.kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, v),
}));
vi.mock("@/lib/auth", () => ({ requirePrincipal: async () => h.principal, requireRole: vi.fn() }));
vi.mock("@/lib/integrations/vies", () => ({ checkVies: (...a: unknown[]) => h.vies(...a) }));
vi.mock("@/lib/compliance/documents", () => ({ flagIbanChanged: vi.fn() }));
vi.mock("@/lib/fiscal/iban-bevestiging", () => ({ bevestigIbanWijziging: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { freelancerProfile: { updateMany: (...a: unknown[]) => h.updateMany(...a) } } }));

const route = await import("@/app/api/me/fiscal/route");
const put = (body: unknown) => (route.PUT as (r: Request) => Promise<Response>)(new Request("http://localhost/api/me/fiscal", { method: "PUT", body: JSON.stringify(body) }));
const vies = (status: "valid" | "invalid" | "malformed" | "unavailable", vatNumber = "NL123456789B01") => ({
  vatNumber,
  countryCode: vatNumber.slice(0, 2),
  status,
  name: null,
  address: null,
});

beforeEach(() => {
  h.kv.clear();
  h.vies.mockReset();
  h.updateMany.mockReset();
  h.updateMany.mockResolvedValue({ count: 1 });
});

describe("btw-vlag naar het freelancerprofiel", () => {
  it("een geldig btw-nummer zet FreelancerProfile.vatValid op true", async () => {
    h.vies.mockResolvedValue(vies("valid"));
    const res = await put({ workerKind: "zzp", vatNumber: "NL123456789B01" });
    expect(res.status).toBe(200);
    expect(h.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { vatValid: true } });
  });

  it("een ongeldig btw-nummer zet de profielvlag op false", async () => {
    h.vies.mockResolvedValue(vies("invalid"));
    const res = await put({ workerKind: "zzp", vatNumber: "NL123456789B01" });
    expect(res.status).toBe(200);
    expect(h.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { vatValid: false } });
  });

  it("een opslaan zonder nieuw btw-nummer synchroniseert de bestaande stand (repareert eerdere gaten)", async () => {
    // een flexwerker met een eerder geldig btw-nummer: de route laat de geldige stand staan, en het profiel volgt
    h.kv.set("fiscal:u1", { workerKind: "flexwerker", vatRequested: true, vatNumber: "NL123456789B01", vatValid: true, vatStatus: "validated" });
    const res = await put({ workerKind: "flexwerker", vatRequested: true });
    expect(res.status).toBe(200);
    expect(h.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { vatValid: true } });
  });

  it("een storing van het profiel blokkeert het opslaan niet", async () => {
    h.vies.mockResolvedValue(vies("valid"));
    h.updateMany.mockRejectedValue(new Error("db weg"));
    const res = await put({ workerKind: "zzp", vatNumber: "NL123456789B01" });
    expect(res.status).toBe(200);
  });
});
