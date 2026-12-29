import { beforeEach, describe, expect, it, vi } from "vitest";

// Een melding aan de beheerders een half uur vóór een sollicitatiegesprek (29 dec 2026, lib/sollicitaties/herinnering.ts).
// Het eerste gesprek met een verkoper van Indeed stond in het bord en werd toch vergeten: er kwam geen seintje.

const NU = new Date("2026-12-30T10:40:00+01:00");
const MINUUT = 60_000;

const h = vi.hoisted(() => ({
  kandidaten: [] as unknown[],
  kv: new Map<string, unknown>(),
  kvFout: false,
  pushes: [] as { ids: string[]; title: string; body: string; data: Record<string, string>; ttlSeconds: number }[],
  apparaten: 2,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { membership: { findMany: async () => [{ userId: "beheer-1" }, { userId: "beheer-2" }, { userId: "beheer-1" }] } },
}));
vi.mock("@/lib/storage/kv", () => ({
  kvSetIfAbsent: async (k: string, v: unknown) => {
    if (h.kvFout) throw new Error("kv weg");
    if (h.kv.has(k)) return false;
    h.kv.set(k, v);
    return true;
  },
}));
vi.mock("@/lib/sollicitaties/kandidaten", () => ({ lijstKandidaten: async () => h.kandidaten }));
vi.mock("@/lib/notifications/push", () => ({
  sendUserPush: async (ids: string[], p: { title: string; body: string; data: Record<string, string>; ttlSeconds: number }) => {
    h.pushes.push({ ids, ...p });
    return h.apparaten;
  },
}));

import type { Kandidaat } from "@/lib/sollicitaties/gesprek";
import { HERINNER_MINUTEN } from "@/lib/sollicitaties/gesprek";
import { VENSTER_MS, gesprekSleutel, herinnerBericht, herinnerGesprekken, teHerinneren } from "@/lib/sollicitaties/herinnering";

function kandidaat(over: Partial<Kandidaat> = {}): Kandidaat {
  return {
    id: "0b0828fd02e8",
    aangemaakt: "2026-12-29T02:31:29.076Z",
    bijgewerkt: "2026-12-29T02:31:29.076Z",
    naam: "Sam de Vries",
    functie: "verkoper",
    bron: "Indeed",
    status: "gepland",
    afspraak: "2026-12-30T10:00:00.000Z", // 11:00 Nederlandse tijd, 20 minuten na NU
    antwoorden: {},
    vlaggen: [],
    notities: [],
    ...over,
  };
}

beforeEach(() => {
  h.kandidaten = [];
  h.kv.clear();
  h.kvFout = false;
  h.pushes = [];
  h.apparaten = 2;
});

describe("welke gesprekken een melding krijgen", () => {
  it("een half uur vooraf, met 5 minuten speling voor de cron van elke 5 minuten", () => {
    expect(HERINNER_MINUTEN).toBe(30);
    expect(VENSTER_MS).toBe(35 * MINUUT);
    const op = (min: number) => kandidaat({ afspraak: new Date(NU.getTime() + min * MINUUT).toISOString() });
    expect(teHerinneren([op(20)], NU)).toHaveLength(1);
    expect(teHerinneren([op(35)], NU)).toHaveLength(1);
    expect(teHerinneren([op(36)], NU)).toHaveLength(0);
    expect(teHerinneren([op(0)], NU)).toHaveLength(0);
    expect(teHerinneren([op(-10)], NU)).toHaveLength(0);
  });

  it("geen afspraak, een onleesbare afspraak, of afgewezen en gestopt: geen melding", () => {
    const zonder = kandidaat();
    delete zonder.afspraak;
    expect(teHerinneren([zonder], NU)).toHaveLength(0);
    expect(teHerinneren([kandidaat({ afspraak: "onzin" })], NU)).toHaveLength(0);
    expect(teHerinneren([kandidaat({ status: "afgewezen" }), kandidaat({ status: "gestopt" })], NU)).toHaveLength(0);
    // ook nieuw, twijfelt en aangenomen kunnen een gesprek hebben
    expect(teHerinneren([kandidaat({ status: "nieuw" }), kandidaat({ status: "twijfelt" }), kandidaat({ status: "aangenomen" })], NU)).toHaveLength(3);
  });
});

describe("de tekst", () => {
  it("Nederlandse tijd, alleen de voornaam, waar het nummer staat", () => {
    const k = kandidaat();
    expect(herinnerBericht(k, k.afspraak ?? "", 20 * MINUUT)).toEqual({
      title: "Gesprek om 11:00",
      body: "Over 20 minuten: gesprek met Sam (verkoper). Nummer en script staan in Beheer → Sollicitaties.",
    });
    expect(herinnerBericht(kandidaat({ functie: "anders" }), k.afspraak ?? "", 40_000).body).toContain("Over 1 minuut: gesprek met Sam (sollicitatie)");
    expect(herinnerBericht(k, k.afspraak ?? "", 20 * MINUUT).body).not.toContain("de Vries");
  });
});

describe("het sturen", () => {
  it("één melding per gesprek aan elke beheerder; een verzet gesprek krijgt een nieuwe", async () => {
    h.kandidaten = [kandidaat(), kandidaat({ id: "aaaaaaaaaaaa", afspraak: "2026-12-31T10:00:00.000Z" })];
    expect(await herinnerGesprekken(NU)).toEqual({ gesprekken: 1, apparaten: 2 });
    expect(h.pushes).toHaveLength(1);
    const push = h.pushes[0];
    expect(push?.ids).toEqual(["beheer-1", "beheer-2"]);
    expect(push?.data).toEqual({ type: "GESPREK", url: "/admin/sollicitaties", tag: "gesprek-0b0828fd02e8" });
    expect(push?.ttlSeconds).toBe(20 * 60);
    expect(h.kv.has(gesprekSleutel(kandidaat(), "2026-12-30T10:00:00.000Z"))).toBe(true);
    expect(gesprekSleutel(kandidaat(), "x")).toBe("push-sent:gesprek:0b0828fd02e8:x");

    // vijf minuten later: dezelfde afspraak, geen tweede melding
    expect(await herinnerGesprekken(new Date(NU.getTime() + 5 * MINUUT))).toEqual({ gesprekken: 0, apparaten: 0 });
    expect(h.pushes).toHaveLength(1);

    // verzet naar 11:10: wel opnieuw
    h.kandidaten = [kandidaat({ afspraak: "2026-12-30T10:10:00.000Z" })];
    expect(await herinnerGesprekken(new Date(NU.getTime() + 5 * MINUUT))).toEqual({ gesprekken: 1, apparaten: 2 });
    expect(h.pushes).toHaveLength(2);
  });

  it("een KV-storing slaat de ronde over, zodat er niet elke 5 minuten dezelfde melding komt", async () => {
    h.kandidaten = [kandidaat()];
    h.kvFout = true;
    expect(await herinnerGesprekken(NU)).toEqual({ gesprekken: 0, apparaten: 0 });
    expect(h.pushes).toHaveLength(0);
  });

  it("zonder gesprek in het venster: niets opzoeken en niets sturen", async () => {
    h.kandidaten = [kandidaat({ afspraak: "2026-12-31T10:00:00.000Z" })];
    expect(await herinnerGesprekken(NU)).toEqual({ gesprekken: 0, apparaten: 0 });
    expect(h.kv.size).toBe(0);
  });
});
