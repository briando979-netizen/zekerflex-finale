import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

// De werker vraagt zelf om een KVK-controle met de hand (3 dec 2026, lib/kvk/verzoek.ts en verzoek-server.ts): lukt de
// automatische controle in stap 3 van de aanmelding niet, dan kiest hij "Met de hand laten controleren en verder". Het verzoek
// komt in Beheer → KVK-controle en de beheerders krijgen één push.

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  profiel: null as { kvkNumber: string; kvkValid: boolean } | null,
  ander: null as { id: string } | null,
  pushes: [] as { ids: string[]; title: string; body: string; url: string }[],
}));

vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (h.kv.has(k) ? structuredClone(h.kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, structuredClone(v)),
  kvDelete: async (k: string) => void h.kv.delete(k),
  kvListEntries: async (prefix: string) => [...h.kv].filter(([k]) => k.startsWith(prefix)).map(([key, value]) => ({ key, value: structuredClone(value) })),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    freelancerProfile: {
      findUnique: async () => (h.profiel ? { ...h.profiel } : null),
      findFirst: async () => h.ander,
    },
    user: { findUnique: async () => ({ fullName: "Sam de Vries" }) },
  },
}));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/run-after", () => ({ runAfter: (f: () => Promise<unknown>) => void f() }));
vi.mock("@/lib/messaging/contacts", () => ({ platformAdminIds: async () => ["admin1", "admin2", "w1"] }));
vi.mock("@/lib/notifications/push", () => ({
  sendUserPush: async (ids: string[], p: { title: string; body: string; data: { url: string } }) => {
    h.pushes.push({ ids, title: p.title, body: p.body, url: p.data.url });
    return ids.length;
  },
}));

import { isNieuwVerzoek, redenVanMislukt, standVanWerkerKvk, verzoekReden, KVK_VERZOEK_PREFIX } from "@/lib/kvk/verzoek";
import { alleKvkVerzoeken, kvkVerzoekVan, vraagKvkHandmatig, wisKvkVerzoek } from "@/lib/kvk/verzoek-server";

const nu = new Date("2026-12-03T12:35:00+01:00");
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  h.kv.clear();
  h.profiel = { kvkNumber: "92728243", kvkValid: false };
  h.ander = null;
  h.pushes.length = 0;
});

describe("redenVanMislukt", () => {
  it("geeft de reden van een mislukte controle", () => {
    expect(redenVanMislukt({ limiet: null, code: null, fout: false })).toBe("niet-gevonden");
    expect(redenVanMislukt({ limiet: "tegoed", code: "UPSTREAM_UNAVAILABLE", fout: true })).toBe("tegoed");
    expect(redenVanMislukt({ limiet: "minuut", code: "UPSTREAM_UNAVAILABLE", fout: true })).toBe("storing");
    expect(redenVanMislukt({ limiet: null, code: "UPSTREAM_UNAVAILABLE", fout: true })).toBe("storing");
    expect(redenVanMislukt({ limiet: null, code: "NOT_FOUND", fout: true })).toBe("niet-gevonden");
    expect(redenVanMislukt({ limiet: null, code: "VALIDATION_FAILED", fout: true })).toBe("niet-gevonden");
    expect(redenVanMislukt({ limiet: null, code: null, fout: true })).toBe("storing");
  });
});

describe("verzoekReden", () => {
  it("'dubbel' bepaalt alleen de server", () => {
    expect(verzoekReden({ opEigenProfiel: false, opAnderProfiel: true, gevraagd: "tegoed" })).toBe("dubbel");
    expect(verzoekReden({ opEigenProfiel: true, opAnderProfiel: false, gevraagd: "dubbel" })).toBe("storing");
  });
  it("neemt een geldige reden van de werker over en valt anders terug op 'storing'", () => {
    expect(verzoekReden({ opEigenProfiel: true, opAnderProfiel: false, gevraagd: "tegoed" })).toBe("tegoed");
    expect(verzoekReden({ opEigenProfiel: true, opAnderProfiel: false, gevraagd: "onzin" })).toBe("storing");
  });
  it("een nummer dat nergens staat: geen verzoek", () => {
    expect(verzoekReden({ opEigenProfiel: false, opAnderProfiel: false, gevraagd: "tegoed" })).toBeNull();
  });
  it("isNieuwVerzoek", () => {
    expect(isNieuwVerzoek(null, "12345678")).toBe(true);
    expect(isNieuwVerzoek({ kvkNumber: "12345678", reden: "tegoed", op: "x" }, "12345678")).toBe(false);
    expect(isNieuwVerzoek({ kvkNumber: "12345678", reden: "tegoed", op: "x" }, "87654321")).toBe(true);
  });
});

describe("standVanWerkerKvk (Belasting & werkvorm)", () => {
  const basis = {
    nummer: "12345678",
    profielNummer: "12345678",
    profielGeldig: false,
    heeftInschrijving: false,
    opAnderProfiel: false,
    verzoek: null,
    inWacht: false,
    opgegeven: null,
  };

  it("geen 8 cijfers: geen stand", () => {
    expect(standVanWerkerKvk({ ...basis, nummer: "1234" })).toBeNull();
  });

  it("gecontroleerd op het eigen profiel: geldig", () => {
    expect(standVanWerkerKvk({ ...basis, profielGeldig: true })).toEqual({ stand: "geldig" });
  });

  it("al met de hand aangevraagd voor dit nummer", () => {
    expect(standVanWerkerKvk({ ...basis, verzoek: { kvkNumber: "12345678", reden: "tegoed", op: "2026-12-04T10:00:00Z" } })).toEqual({ stand: "handmatig", nummer: "12345678" });
  });

  it("een verzoek voor een ander nummer telt niet", () => {
    expect(standVanWerkerKvk({ ...basis, inWacht: true, verzoek: { kvkNumber: "87654321", reden: "tegoed", op: "2026-12-04T10:00:00Z" } })).toEqual({ stand: "mislukt", reden: "tegoed", nummer: "12345678" });
  });

  it("nummer van een ander account: dubbel", () => {
    expect(standVanWerkerKvk({ ...basis, profielNummer: "pending-abc", opAnderProfiel: true })).toEqual({ stand: "mislukt", reden: "dubbel", nummer: "12345678" });
  });

  it("nummer niet op het profiel en niet van een ander: geen stand (de volgende opslag controleert het)", () => {
    expect(standVanWerkerKvk({ ...basis, profielNummer: "87654321" })).toBeNull();
  });

  it("de reden: wacht → tegoed, inschrijving of opgegeven → niet gevonden, anders storing", () => {
    expect(standVanWerkerKvk({ ...basis, inWacht: true })).toMatchObject({ reden: "tegoed" });
    expect(standVanWerkerKvk({ ...basis, heeftInschrijving: true })).toMatchObject({ reden: "niet-gevonden" });
    expect(standVanWerkerKvk({ ...basis, opgegeven: "12345678" })).toMatchObject({ reden: "niet-gevonden" });
    expect(standVanWerkerKvk({ ...basis, opgegeven: "87654321" })).toMatchObject({ reden: "storing" });
    expect(standVanWerkerKvk(basis)).toMatchObject({ reden: "storing" });
  });
});

describe("vraagKvkHandmatig", () => {
  it("bewaart het verzoek en stuurt de beheerders één push (niet aan de werker zelf)", async () => {
    const uit = await vraagKvkHandmatig({ userId: "w1", kvkNumber: "92 72 82 43", reden: "tegoed", nu });
    await flush();
    expect(uit).toEqual({ alGeldig: false, verzoek: { kvkNumber: "92728243", reden: "tegoed", op: nu.toISOString() } });
    expect(h.kv.get(`${KVK_VERZOEK_PREFIX}w1`)).toEqual({ kvkNumber: "92728243", reden: "tegoed", op: nu.toISOString() });
    expect(h.pushes).toHaveLength(1);
    expect(h.pushes[0]?.ids).toEqual(["admin1", "admin2"]);
    expect(h.pushes[0]?.url).toBe("/admin/kvk-controle");
    expect(h.pushes[0]?.body).toContain("Sam de Vries");
    expect(h.pushes[0]?.body).not.toContain("92728243");
  });

  it("hetzelfde nummer nog eens: geen tweede push, het tijdstip blijft", async () => {
    await vraagKvkHandmatig({ userId: "w1", kvkNumber: "92728243", reden: "tegoed", nu });
    await vraagKvkHandmatig({ userId: "w1", kvkNumber: "92728243", reden: "storing", nu: new Date("2026-12-03T15:00:00+01:00") });
    await flush();
    expect(h.pushes).toHaveLength(1);
    expect((await kvkVerzoekVan("w1"))?.op).toBe(nu.toISOString());
  });

  it("een nummer op het profiel van een ander account wordt 'dubbel', wat de werker ook stuurt", async () => {
    h.profiel = { kvkNumber: "pending-cmx7j1nt", kvkValid: false };
    h.ander = { id: "fp-ander" };
    const uit = await vraagKvkHandmatig({ userId: "w1", kvkNumber: "92728243", reden: "tegoed", nu });
    expect(uit.verzoek?.reden).toBe("dubbel");
  });

  it("een nummer dat niet is opgeslagen en nergens staat: 422", async () => {
    h.profiel = { kvkNumber: "pending-cmx7j1nt", kvkValid: false };
    await expect(vraagKvkHandmatig({ userId: "w1", kvkNumber: "12345678", reden: "tegoed", nu })).rejects.toMatchObject({ status: 422 });
    expect(h.kv.size).toBe(0);
  });

  it("al geldig: niets te doen", async () => {
    h.profiel = { kvkNumber: "92728243", kvkValid: true };
    const uit = await vraagKvkHandmatig({ userId: "w1", kvkNumber: "92728243", reden: "tegoed", nu });
    expect(uit).toEqual({ verzoek: null, alGeldig: true });
    expect(h.kv.size).toBe(0);
    expect(h.pushes).toHaveLength(0);
  });

  it("geen 8 cijfers, of nog geen profiel: 422", async () => {
    await expect(vraagKvkHandmatig({ userId: "w1", kvkNumber: "1234", reden: "tegoed", nu })).rejects.toBeInstanceOf(AppError);
    h.profiel = null;
    await expect(vraagKvkHandmatig({ userId: "w1", kvkNumber: "92728243", reden: "tegoed", nu })).rejects.toMatchObject({ status: 422 });
  });

  it("wissen en alles lezen", async () => {
    await vraagKvkHandmatig({ userId: "w1", kvkNumber: "92728243", reden: "tegoed", nu });
    expect(await alleKvkVerzoeken()).toEqual([{ userId: "w1", verzoek: { kvkNumber: "92728243", reden: "tegoed", op: nu.toISOString() } }]);
    await wisKvkVerzoek("w1");
    expect(await kvkVerzoekVan("w1")).toBeNull();
  });
});
