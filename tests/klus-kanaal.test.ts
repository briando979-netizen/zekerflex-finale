import { beforeEach, describe, expect, it, vi } from "vitest";

// De eigen kanalen van /klus-plaatsen (?via=flyer, bellen, facebook, …): een vaste lijst en een totaal per maand, geen persoon.

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  limiet: vi.fn(async (_a: unknown) => undefined),
}));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: vi.fn(async (k: string) => h.kv.get(k) ?? null),
  kvSet: vi.fn(async (k: string, v: unknown) => {
    h.kv.set(k, v);
  }),
}));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: h.limiet, privateRateLimitIdentifier: (s: string) => `hmac-${s.length}` }));
vi.mock("@/lib/http/request", () => ({ clientIp: () => "203.0.113.9" }));

import { KANALEN, KANAAL_NAAM, kanaalLink, kanaalSleutel, leesKanaal, leesKanalenTelling, telKanaalStap } from "@/lib/klusconcept/kanaal";
import { leesVia } from "@/lib/klusconcept/via";
import { leesKlusKanalen, leesKlusVia, telKlusKanaal } from "@/lib/klusconcept/via-opslag";
import { POST } from "@/app/api/klus-plaatsen/via/route";

beforeEach(() => {
  h.kv.clear();
  h.limiet.mockClear();
});

describe("het kanaal uit de link", () => {
  it("neemt alleen een naam uit de vaste lijst over", () => {
    expect(leesKanaal("flyer")).toBe("flyer");
    expect(leesKanaal(" Facebook ")).toBe("facebook");
    expect(leesKanaal(["bellen", "x"])).toBe("bellen");
    expect(leesKanaal("flyer-rotterdam")).toBeNull();
    expect(leesKanaal("werker")).toBeNull();
    expect(leesKanaal(undefined)).toBeNull();
    expect(leesKanaal(7)).toBeNull();
  });

  it("de bron werker is geen kanaal en een kanaal is geen werker", () => {
    for (const k of KANALEN) expect(leesVia(k)).toBeNull();
  });

  it("elk kanaal heeft een naam voor het beheer en een link", () => {
    for (const k of KANALEN) expect(KANAAL_NAAM[k].length).toBeGreaterThan(2);
    expect(kanaalLink("https://zekerflex.com/", "flyer")).toBe("https://zekerflex.com/klus-plaatsen?via=flyer");
  });

  it("de sleutel is de Amsterdamse maand, zonder gebruiker", () => {
    expect(kanaalSleutel(new Date("2026-12-10T10:00:00+01:00"))).toBe("meting:klus-kanaal:2026-12");
    expect(kanaalSleutel(new Date("2026-11-30T23:30:00Z"))).toBe("meting:klus-kanaal:2026-12");
  });

  it("telt per kanaal en herstelt een kapot bewaard object", () => {
    const leeg = leesKanalenTelling(null);
    expect(Object.keys(leeg)).toEqual([...KANALEN]);
    expect(leeg.flyer).toEqual({ bezoek: 0, concept: 0 });
    const t = telKanaalStap({ flyer: { bezoek: 2, concept: -4 }, onbekend: { bezoek: 9 } }, "flyer", "concept");
    expect(t.flyer).toEqual({ bezoek: 2, concept: 1 });
    expect(t.bellen).toEqual({ bezoek: 0, concept: 0 });
    expect("onbekend" in t).toBe(false);
  });
});

describe("de opslag en de route", () => {
  const post = (body: unknown) =>
    new Request("https://zekerflex.com/api/klus-plaatsen/via", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

  it("bewaart één object per maand met alleen getallen", async () => {
    const nu = new Date("2026-12-10T10:00:00+01:00");
    await telKlusKanaal("flyer", "bezoek", nu);
    await telKlusKanaal("flyer", "concept", nu);
    await telKlusKanaal("bellen", "bezoek", nu);
    expect([...h.kv.keys()]).toEqual(["meting:klus-kanaal:2026-12"]);
    const t = await leesKlusKanalen(nu);
    expect(t.flyer).toEqual({ bezoek: 1, concept: 1 });
    expect(t.bellen).toEqual({ bezoek: 1, concept: 0 });
    expect((await leesKlusKanalen(new Date("2027-01-10T10:00:00+01:00"))).flyer).toEqual({ bezoek: 0, concept: 0 });
  });

  it("de route telt een kanaal apart van de tip van een werker", async () => {
    expect((await POST(post({ via: "flyer", stap: "bezoek" }))).status).toBe(200);
    expect((await POST(post({ via: "werker", stap: "bezoek" }))).status).toBe(200);
    expect((await leesKlusKanalen()).flyer.bezoek).toBe(1);
    expect((await leesKlusVia()).bezoek).toBe(1);
    expect(h.limiet).toHaveBeenCalledTimes(2);
  });

  it("een onbekend kanaal of een onbekende stap telt niet", async () => {
    await POST(post({ via: "flyer-jan", stap: "bezoek" }));
    await POST(post({ via: "flyer", stap: "persoon" }));
    expect(h.kv.size).toBe(0);
  });
});
