import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// De aanbrengbonus op de server (lib/rewards/aanbrengbonus-server.ts) met een KV en database in het geheugen: vastleggen bij
// het aanmelden (alleen nieuw, de eerste werker telt), de toekenning na goedkeuring (precies één keer, ook als twee
// goedkeuringen tegelijk komen) en "markeer als uitbetaald" (datum en wie).

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  vlag: true,
  push: vi.fn(),
  audit: vi.fn(),
  koppeling: null as unknown,
  tenantGemaakt: new Date("2026-12-10T08:59:00.000Z"),
  uren: [] as { userId: string; minuten: number; titel: string; iban?: string | null }[],
  leden: [{ id: "b1", email: "petra@bakkerij-jansen.nl", phone: "+31201234567", fullName: "Petra Jansen", iban: null as string | null }],
  codes: { SAM123: "w1", KIM456: "w2", PET789: "b1" } as Record<string, string>,
  queries: 0,
  zelfdeNaam: 0,
}));

vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => h.kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, v),
  kvSetIfAbsent: async (k: string, v: unknown) => (h.kv.has(k) ? false : (h.kv.set(k, v), true)),
  kvVervangAlsVeld: async (k: string, veld: string, oud: string | null, nieuw: unknown) => {
    const cur = h.kv.get(k) as Record<string, unknown> | undefined;
    if (!cur || (cur[veld] ?? null) !== oud) return false;
    h.kv.set(k, nieuw);
    return true;
  },
  kvListEntries: async (prefix: string) => [...h.kv.entries()].filter(([k]) => k.startsWith(prefix)).map(([key, value]) => ({ key, value })),
  kvFindByField: async (prefix: string, field: string, eq: string) =>
    [...h.kv.entries()].filter(([k, v]) => k.startsWith(prefix) && (v as Record<string, unknown>)[field] === eq).map(([, v]) => v),
}));
vi.mock("@/lib/flags", () => ({ featureEnabled: async () => h.vlag }));
vi.mock("@/lib/audit", () => ({ recordAudit: async (a: unknown) => void h.audit(a) }));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/env", () => ({ env: { APP_BASE_URL: "https://zekerflex.test" } }));
vi.mock("@/lib/rewards/referral", () => ({
  codeFor: async (userId: string) => Object.entries(h.codes).find(([, u]) => u === userId)?.[0] ?? "NIEUW1",
  userForCode: async (code: string) => h.codes[code.toUpperCase()] ?? null,
}));
vi.mock("@/lib/introducties/kv", () => ({ leesKoppeling: async () => h.koppeling }));
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => ({ tenants: {}, users: {} }) }));
vi.mock("@/lib/notifications/localized-push", async () => {
  const { WORKER_PUSH } = await import("@/lib/i18n/worker-push");
  return {
    sendLocalizedPush: async (ids: string[], build: (t: unknown, l: string) => unknown) => {
      h.push(ids, build(WORKER_PUSH.nl, "nl"));
      return 1;
    },
  };
});

const persoon = (id: string) => {
  if (id === "w1") return { id: "w1", email: "sam.werker@gmail.com", phone: "+31612345678", fullName: "Sam de Vries", freelancerProfile: { payoutIban: "NL91ABNA0417164300" } };
  if (id === "w2") return { id: "w2", email: "kim@hotmail.com", phone: null, fullName: "Kim Bos", freelancerProfile: { payoutIban: null } };
  const l = h.leden.find((x) => x.id === id);
  return l ? { id: l.id, email: l.email, phone: l.phone, fullName: l.fullName, freelancerProfile: l.iban ? { payoutIban: l.iban } : null } : null;
};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        h.queries++;
        const p = persoon(where.id);
        return p ? { ...p, disabledAt: null, memberships: [{ role: "FREELANCER" }] } : null;
      },
      findMany: async () => ["w1", "w2"].map((id) => ({ id, fullName: persoon(id)?.fullName, email: persoon(id)?.email })),
    },
    membership: {
      findFirst: async ({ where }: { where: { userId: string } }) =>
        h.leden.some((l) => l.id === where.userId) ? { tenant: { id: "t1", createdAt: h.tenantGemaakt } } : null,
      findMany: async () => h.leden.map((l) => ({ user: persoon(l.id) })),
    },
    tenant: { findUnique: async () => ({ name: "Bakkerij Jansen", createdAt: h.tenantGemaakt }), count: async () => h.zelfdeNaam },
    deviceFingerprint: { findMany: async () => [] },
    timesheet: {
      findUnique: async ({ where }: { where: { id: string } }) => (where.id === "ts-t1" ? { branch: { tenantId: "t1" } } : { branch: { tenantId: "t-zonder" } }),
      findMany: async () =>
        h.uren.map((u) => ({
          billableMinutes: u.minuten,
          freelancer: { userId: u.userId, payoutIban: u.iban ?? null },
          assignment: { shift: { title: u.titel, createdAt: new Date("2026-12-01T10:00:00Z") } },
        })),
    },
    freelancerProfile: { findUnique: async () => ({ payoutIban: "NL91ABNA0417164300" }) },
  },
}));

import {
  aanbrengLink,
  aanbrengRonde,
  beheerHandeling,
  claimSleutel,
  controleerBedrijf,
  controleerNaGoedkeuring,
  legAanbrengVast,
  mijnAanbrengingen,
  recenteAanbrengMeldingen,
  recordSleutel,
  type AanbrengRecord,
} from "@/lib/rewards/aanbrengbonus-server";

const NU = new Date("2026-12-10T10:00:00+01:00");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NU);
  h.kv.clear();
  h.vlag = true;
  h.push.mockClear();
  h.audit.mockClear();
  h.koppeling = null;
  h.tenantGemaakt = new Date("2026-12-10T08:59:00.000Z");
  h.uren = [];
  h.queries = 0;
  h.zelfdeNaam = 0;
  h.leden = [{ id: "b1", email: "petra@bakkerij-jansen.nl", phone: "+31201234567", fullName: "Petra Jansen", iban: null }];
});
afterEach(() => vi.useRealTimers());

const record = () => h.kv.get(recordSleutel("w1", "t1")) as AanbrengRecord | undefined;

describe("de persoonlijke link", () => {
  it("hergebruikt de code van het oude doorverwijzen, onder /tip/", async () => {
    expect(await aanbrengLink("w1")).toBe("https://zekerflex.test/tip/SAM123");
  });
});

describe("vastleggen bij het aanmelden", () => {
  it("een nieuw bedrijf via de link van een werker: gekoppeld, status aangemeld", async () => {
    expect(await legAanbrengVast({ code: "sam123", nieuweUserId: "b1", nu: NU })).toBe("aangemeld");
    expect(h.kv.get(claimSleutel("t1"))).toMatchObject({ userId: "w1", code: "SAM123" });
    expect(record()).toMatchObject({ userId: "w1", tenantId: "t1", bedrijf: "Bakkerij Jansen", status: "aangemeld", minuten: 0, redenen: [] });
  });

  it("de eerste werker telt: een tweede code verandert niets", async () => {
    await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU });
    expect(await legAanbrengVast({ code: "KIM456", nieuweUserId: "b1", nu: NU })).toBeNull();
    expect(h.kv.get(claimSleutel("t1"))).toMatchObject({ userId: "w1" });
    expect(h.kv.has(recordSleutel("w2", "t1"))).toBe(false);
  });

  it("niet met de vlag uit, niet met een onbekende of eigen code", async () => {
    h.vlag = false;
    expect(await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU })).toBeNull();
    h.vlag = true;
    expect(await legAanbrengVast({ code: "ONBEKEND", nieuweUserId: "b1", nu: NU })).toBeNull();
    expect(await legAanbrengVast({ code: "PET789", nieuweUserId: "b1", nu: NU })).toBeNull();
    expect(h.kv.size).toBe(0);
  });

  it("een bedrijf dat al bestond telt niet (wel vastgelegd, zodat het niet later via een ander alsnog telt)", async () => {
    h.tenantGemaakt = new Date("2026-12-01T10:00:00.000Z");
    expect(await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU })).toBe("afgewezen");
    expect(record()?.redenen).toEqual(["geen-nieuw-bedrijf"]);
  });

  it("een oudere bedrijfsnaam die al bestaat: een mens kijkt bij de drempel", async () => {
    h.zelfdeNaam = 1;
    expect(await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU })).toBe("aangemeld");
    expect(record()?.redenen).toEqual(["naam-bestaat-al"]);
    h.uren = [{ userId: "x1", minuten: 480, titel: "Bediening" }];
    expect(await controleerBedrijf("t1", NU)).toBe("beoordelen");
  });

  it("het eigen bedrijf (zelfde rekeningnummer) telt niet", async () => {
    h.leden = [{ ...h.leden[0]!, iban: "NL91 ABNA 0417 1643 00" }];
    expect(await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU })).toBe("afgewezen");
    expect(record()?.redenen).toEqual(["zelfde-iban"]);
  });
});

describe("toekennen na goedkeuring", () => {
  beforeEach(async () => {
    await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU });
    h.audit.mockClear();
  });

  it("onder 8 uur: wachten en de telling bijwerken; eigen uren en testklussen tellen niet", async () => {
    h.uren = [
      { userId: "x1", minuten: 300, titel: "Bediening" },
      { userId: "w1", minuten: 600, titel: "Bediening" },
      { userId: "x2", minuten: 300, titel: "Testklus afwas" },
    ];
    expect(await controleerBedrijf("t1", NU)).toBe("wachten");
    expect(record()).toMatchObject({ status: "aangemeld", minuten: 300 });
    expect(h.push).not.toHaveBeenCalled();
    expect((await mijnAanbrengingen("w1"))[0]).toMatchObject({ bedrijf: "Bakkerij Jansen", weergave: "bezig", uren: 5 });
  });

  it("op 8 uur: verdiend, met push in de taal van de werker, precies één keer (ook bij twee goedkeuringen tegelijk)", async () => {
    h.uren = [
      { userId: "x1", minuten: 300, titel: "Bediening" },
      { userId: "x2", minuten: 180, titel: "Keuken" },
    ];
    const uit = await Promise.all([controleerBedrijf("t1", NU), controleerBedrijf("t1", NU), controleerNaGoedkeuring("ts-t1")]);
    expect(uit.filter((u) => u === "verdiend")).toHaveLength(1);
    expect(record()).toMatchObject({ status: "verdiend", centen: 3000, verdiendOp: NU.toISOString(), minuten: 480 });
    expect(h.push).toHaveBeenCalledTimes(1);
    const [ids, push] = h.push.mock.calls[0] as [string[], { title: string; body: string; data: Record<string, string> }];
    expect(ids).toEqual(["w1"]);
    expect(push.title).toBe("🎉 Je hebt € 30 aanbrengbonus verdiend");
    expect(push.body).toContain("Bakkerij Jansen");
    expect(push.data).toMatchObject({ url: "/dashboard/aanbrengbonus", tag: "aanbrengbonus-t1" });
    // daarna gebeurt er niets meer
    expect(await controleerBedrijf("t1", NU)).toBe("niets");
    expect(h.push).toHaveBeenCalledTimes(1);
    expect(await recenteAanbrengMeldingen("w1", NU.getTime())).toEqual([{ tenantId: "t1", bedrijf: "Bakkerij Jansen", soort: "verdiend", at: NU.toISOString(), centen: 3000 }]);
  });

  it("twijfel op de drempel (zelfde telefoon): beoordelen, geen push; beheer kent toe en dan pas de push", async () => {
    h.leden = [{ ...h.leden[0]!, phone: "06 12345678" }];
    h.uren = [{ userId: "x1", minuten: 480, titel: "Bediening" }];
    expect(await controleerBedrijf("t1", NU)).toBe("beoordelen");
    expect(record()).toMatchObject({ status: "beoordelen", redenen: ["zelfde-telefoon"] });
    expect(h.push).not.toHaveBeenCalled();
    const r = await beheerHandeling("t1", "goedkeuren", { userId: "admin1", naam: "Beheer" }, NU);
    expect(r.ok).toBe(true);
    expect(record()).toMatchObject({ status: "verdiend", beoordeeldDoor: "admin1" });
    expect(h.push).toHaveBeenCalledTimes(1);
  });

  it("de vangnetronde vindt een lopend bedrijf en kent toe", async () => {
    h.uren = [{ userId: "x1", minuten: 500, titel: "Bediening" }];
    expect(await aanbrengRonde(NU)).toEqual({ bekeken: 1, verdiend: 1, beoordelen: 0, afgewezen: 0 });
    expect(await aanbrengRonde(NU)).toEqual({ bekeken: 0, verdiend: 0, beoordelen: 0, afgewezen: 0 });
  });

  it("een goedkeuring bij een bedrijf zonder aanbreng doet niets verder", async () => {
    h.queries = 0;
    expect(await controleerNaGoedkeuring("ts-ander")).toBe("geen");
    expect(h.queries).toBe(0);
  });

  it("met de vlag uit: geen nieuwe bonussen", async () => {
    h.vlag = false;
    h.uren = [{ userId: "x1", minuten: 500, titel: "Bediening" }];
    expect(await controleerBedrijf("t1", NU)).toBe("niets");
    expect(record()?.status).toBe("aangemeld");
  });
});

describe("markeer als uitbetaald", () => {
  it("legt datum en wie vast, één keer; daarna staat hij in de bel als uitbetaald", async () => {
    await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU });
    h.uren = [{ userId: "x1", minuten: 480, titel: "Bediening" }];
    await controleerBedrijf("t1", NU);
    const later = new Date("2026-12-15T12:00:00+01:00");
    expect((await beheerHandeling("t1", "uitbetaald", { userId: "admin1", naam: "Beheer" }, later)).ok).toBe(true);
    expect(record()).toMatchObject({ status: "uitbetaald", uitbetaaldOp: later.toISOString(), uitbetaaldDoor: "admin1", uitbetaaldDoorNaam: "Beheer" });
    expect(h.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "sales.aanbrengbonus.uitbetaald", actorUserId: "admin1", targetId: "t1" }));
    expect((await beheerHandeling("t1", "uitbetaald", { userId: "admin1", naam: "Beheer" }, later)).ok).toBe(false);
    expect((await recenteAanbrengMeldingen("w1", later.getTime()))[0]).toMatchObject({ soort: "uitbetaald" });
  });

  it("niet uitbetalen wat nog niet verdiend is", async () => {
    await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU });
    expect((await beheerHandeling("t1", "uitbetaald", { userId: "admin1", naam: "Beheer" }, NU)).ok).toBe(false);
    expect(record()?.status).toBe("aangemeld");
  });

  it("het auditspoor en de push noemen nooit een rekeningnummer", async () => {
    await legAanbrengVast({ code: "SAM123", nieuweUserId: "b1", nu: NU });
    h.uren = [{ userId: "x1", minuten: 480, titel: "Bediening" }];
    await controleerBedrijf("t1", NU);
    await beheerHandeling("t1", "uitbetaald", { userId: "admin1", naam: "Beheer" }, NU);
    const alles = JSON.stringify([h.audit.mock.calls, h.push.mock.calls, [...h.kv.values()]]);
    expect(alles).not.toMatch(/NL91|ABNA|0417164300/i);
  });
});
