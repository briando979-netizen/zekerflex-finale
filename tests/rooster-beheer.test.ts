import { beforeEach, describe, expect, it, vi } from "vitest";

// De werkgeverskant van de roosterkoppeling (lib/rooster/beheer.ts, app/api/werkgever/rooster/route.ts, lib/rooster/klus-bron.ts):
// het token gaat nooit terug naar de browser, een uitgezette koppeling of een lid zonder beheerdersrol krijgt 423 (geen 403:
// CrowdSec), bedragen uit het koppelscherm worden goed gelezen, en het label "Uit Shiftbase" kost niets als de koppeling uit staat.

const m = vi.hoisted(() => ({ kv: new Map<string, unknown>(), vlag: false, beheerder: true }));

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (m.kv.has(k) ? structuredClone(m.kv.get(k)) : null),
  kvGetMany: async (keys: string[]) => new Map(keys.filter((k) => m.kv.has(k)).map((k) => [k, structuredClone(m.kv.get(k))])),
  kvSet: async (k: string, v: unknown) => void m.kv.set(k, structuredClone(v)),
  kvDelete: async (k: string) => void m.kv.delete(k),
  kvListValues: async (p: string) => [...m.kv].filter(([k]) => k.startsWith(p)).map(([, v]) => structuredClone(v)),
  kvListEntries: async (p: string) => [...m.kv].filter(([k]) => k.startsWith(p)).map(([key, v]) => ({ key, value: structuredClone(v) })),
  kvSetIfAbsent: async () => true,
  kvVervangAlsVeld: async () => true,
  kvAppend: async () => undefined,
}));
vi.mock("@/lib/flags", () => ({ featureEnabled: async () => m.vlag }));
vi.mock("@/lib/audit", () => ({ recordAudit: async () => undefined }));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: async () => ({ ok: true }) }));
vi.mock("@/lib/run-after", () => ({ runAfter: () => undefined }));
vi.mock("@/lib/auth", () => ({ hasRole: () => m.beheerder, principalForUser: async () => null, requirePrincipal: async () => ({ userId: "u1" }) }));
vi.mock("@/lib/webhooks/employer", () => ({ employerTenant: async () => ({ principal: { userId: "u1" }, tenantId: "t1" }) }));

import { publiekeKoppeling } from "@/lib/rooster/beheer";
import { centenUitInvoer, invoerUitCenten } from "@/lib/rooster/invoer";
import { roosterBronnen } from "@/lib/rooster/klus-bron";
import { klusSleutel, type Koppeling } from "@/lib/rooster/model";
import { POST } from "@/app/api/werkgever/rooster/route";

const koppeling: Koppeling = {
  tenantId: "t1",
  provider: "shiftbase",
  credentialsSealed: "VERZEGELD-GEHEIM",
  account: { id: "a1", naam: "Proefbedrijf" },
  modus: "handmatig",
  minUrenVoorAanvang: 4,
  actief: true,
  verbondenDoorUserId: "u1",
  verbondenOp: "2026-11-30T10:00:00.000Z",
  laatstGesynchroniseerd: null,
  laatsteFout: null,
  vestigingen: {},
  functies: {},
  externeVestigingen: [],
  externeFuncties: [],
};

const verzoek = (body: unknown) => new Request("http://app:3000/api/werkgever/rooster", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

beforeEach(() => {
  m.kv.clear();
  m.vlag = false;
  m.beheerder = true;
});

describe("de koppeling naar de browser", () => {
  it("laat het verzegelde token weg", () => {
    const uit = publiekeKoppeling(koppeling);
    expect(JSON.stringify(uit)).not.toContain("VERZEGELD-GEHEIM");
    expect("credentialsSealed" in uit).toBe(false);
    expect(uit.account?.naam).toBe("Proefbedrijf");
  });
});

describe("POST /api/werkgever/rooster", () => {
  it("een uitgezette koppeling geeft 423 met de code ROOSTER_UIT, geen 403", async () => {
    const res = await POST(verzoek({ action: "ontkoppel", provider: "shiftbase" }));
    expect(res.status).toBe(423);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("ROOSTER_UIT");
  });

  it("een lid zonder beheerdersrol krijgt 423, geen 403", async () => {
    m.vlag = true;
    m.beheerder = false;
    const res = await POST(verzoek({ action: "ontkoppel", provider: "shiftbase" }));
    expect(res.status).toBe(423);
  });

  it("ontkoppelen wist de koppeling met het token meteen", async () => {
    m.vlag = true;
    m.kv.set("rooster:koppeling:t1:shiftbase", koppeling);
    const res = await POST(verzoek({ action: "ontkoppel", provider: "shiftbase" }));
    expect(res.status).toBe(200);
    expect(m.kv.has("rooster:koppeling:t1:shiftbase")).toBe(false);
  });

  it("een onbekend systeem of een te korte sleutel is een invoerfout (422)", async () => {
    m.vlag = true;
    expect((await POST(verzoek({ action: "koppel", provider: "planbord", token: "abcdefghij" }))).status).toBe(422);
    expect((await POST(verzoek({ action: "koppel", provider: "shiftbase", token: "kort" }))).status).toBe(422);
  });

  it("een koppeltabel voor een koppeling die er niet is, geeft een gewone melding", async () => {
    m.vlag = true;
    const res = await POST(verzoek({ action: "koppeltabel", provider: "shiftbase", vestigingen: {}, functies: {} }));
    expect(res.status).toBe(422);
  });
});

describe("bedragen in het koppelscherm", () => {
  it("leest komma en punt, en weigert onzin", () => {
    expect(centenUitInvoer("15,50")).toBe(1550);
    expect(centenUitInvoer("15.5")).toBe(1550);
    expect(centenUitInvoer(" € 16 ")).toBe(1600);
    expect(centenUitInvoer("")).toBeNull();
    expect(centenUitInvoer("vijftien")).toBeNull();
    expect(centenUitInvoer("15,555")).toBeNull();
    expect(centenUitInvoer("-3")).toBeNull();
  });

  it("schrijft centen terug zoals een Nederlandse werkgever typt", () => {
    expect(invoerUitCenten(1550)).toBe("15,50");
    expect(invoerUitCenten(1600)).toBe("16,00");
    expect(centenUitInvoer(invoerUitCenten(1437))).toBe(1437);
  });
});

describe('het label "Uit Shiftbase"', () => {
  it("geeft de naam van het systeem voor een klus uit het rooster", async () => {
    m.vlag = true;
    m.kv.set(klusSleutel("s1"), { tenantId: "t1", provider: "shiftbase", externId: "e1" });
    const uit = await roosterBronnen(["s1", "s2"]);
    expect(uit.get("s1")).toBe("Shiftbase");
    expect(uit.has("s2")).toBe(false);
  });

  it("leest niets als de koppeling uit staat", async () => {
    m.kv.set(klusSleutel("s1"), { tenantId: "t1", provider: "shiftbase", externId: "e1" });
    expect((await roosterBronnen(["s1"])).size).toBe(0);
  });
});
