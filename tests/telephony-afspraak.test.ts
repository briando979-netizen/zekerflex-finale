import { beforeEach, describe, expect, it, vi } from "vitest";

// Belafspraken door de AI-beller (13 dec 2026). Bewaakt: de beller zegt alleen "genoteerd" als de afspraak echt is
// vastgelegd, de markering wordt nooit uitgesproken, en een bezette of verzonnen tijd wordt niet geboekt.
const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGetMany: vi.fn(async (keys: string[]) => new Map(keys.filter((k) => kv.has(k)).map((k) => [k, kv.get(k)]))),
  kvSetIfAbsent: vi.fn(async (k: string, v: unknown) => (kv.has(k) ? false : (kv.set(k, v), true))),
}));
const aanvragen: { date: string; time: string }[] = [];
const saveDemoRequest = vi.fn(async (input: Record<string, unknown>) => ({ id: "abc123", at: "x", ...input }));
vi.mock("@/lib/demo/store", () => ({
  listDemoRequests: vi.fn(async () => aanvragen),
  saveDemoRequest: (input: Record<string, unknown>) => saveDemoRequest(input),
}));
const alertOwner = vi.fn(async (_a: unknown) => "sent");
vi.mock("@/lib/ops/alert", () => ({ alertOwner: (a: unknown) => alertOwner(a) }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));

import { afspraakRegels, spreekTijd, verwerkAfspraak, vrijeTijden } from "@/lib/telephony/afspraak";
import type { CallRecord } from "@/lib/telephony/store";

// vrijdag 11 december 2026, 12:00 in Nederland: de eerstvolgende werkdagen zijn maandag 14 en dinsdag 15 december
const NU = new Date("2026-12-11T11:00:00Z");
const rec = { id: "c1", direction: "outbound", toNumber: "+31201234567", fromNumber: "+3197000000000" } as unknown as CallRecord;

beforeEach(() => {
  kv.clear();
  aanvragen.length = 0;
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NU, toFake: ["Date"] });
});

describe("vrije tijden", () => {
  it("biedt tijden op de eerstvolgende twee werkdagen, verspreid over de dag", async () => {
    const vrij = await vrijeTijden(NU);
    expect(vrij.map((v) => `${v.date} ${v.time}`)).toEqual([
      "2026-12-14 10:00", "2026-12-14 13:30", "2026-12-14 15:30",
      "2026-12-15 10:00", "2026-12-15 13:30", "2026-12-15 15:30",
    ]);
    expect(vrij[0]!.gesproken).toBe("maandag 14 december om 10 uur");
    expect(vrij[1]!.gesproken).toBe("maandag 14 december om half 2");
  });

  it("slaat tijden over die al gekozen zijn, in een gesprek of via de site", async () => {
    kv.set("tel:afspraak:2026-12-14T10:00", { callId: "x" });
    aanvragen.push({ date: "2026-12-14", time: "13:30" });
    const vrij = await vrijeTijden(NU);
    expect(vrij.filter((v) => v.date === "2026-12-14").map((v) => v.time)).toEqual(["10:30", "14:00", "15:30"]);
  });

  it("zegt tijden zoals aan de telefoon", () => {
    expect(spreekTijd("09:00")).toBe("9 uur");
    expect(spreekTijd("16:30")).toBe("half 5");
  });

  it("zonder vrije tijden krijgt het model geen afspraakregels", () => {
    expect(afspraakRegels([])).toBe("");
  });
});

describe("een afspraak vastleggen", () => {
  it("met een geldige markering: vastgelegd, eigenaar gemeld, vaste bevestiging zonder markering", async () => {
    const vrij = await vrijeTijden(NU);
    const uit = await verwerkAfspraak("Prima, dat regel ik. [AFSPRAAK 2026-12-15 13:30]", rec, vrij, NU);
    expect(uit).toBe("Dat staat genoteerd: dinsdag 15 december om half 2 belt een collega van ZekerFlex u op dit nummer. Kan ik verder nog iets voor u doen?");
    expect(saveDemoRequest).toHaveBeenCalledWith(expect.objectContaining({ date: "2026-12-15", time: "13:30", kind: "call", phone: "+31201234567" }));
    expect(alertOwner).toHaveBeenCalledTimes(1);
    expect(kv.has("tel:afspraak:2026-12-15T13:30")).toBe(true);
  });

  it("zonder markering verandert het antwoord niet en wordt er niets vastgelegd", async () => {
    const vrij = await vrijeTijden(NU);
    expect(await verwerkAfspraak("Past maandag 14 december om 10 uur?", rec, vrij, NU)).toBe("Past maandag 14 december om 10 uur?");
    expect(saveDemoRequest).not.toHaveBeenCalled();
  });

  it("een tijd die niet is aangeboden wordt niet geboekt; de beller biedt een andere tijd aan", async () => {
    const vrij = await vrijeTijden(NU);
    const uit = await verwerkAfspraak("Goed. [AFSPRAAK 2026-12-20 03:00]", rec, vrij, NU);
    expect(uit).toContain("kan ik helaas niet vastleggen");
    expect(uit).not.toContain("AFSPRAAK");
    expect(saveDemoRequest).not.toHaveBeenCalled();
  });

  it("is de tijd intussen door een ander gekozen, dan geen dubbele afspraak", async () => {
    const vrij = await vrijeTijden(NU);
    kv.set("tel:afspraak:2026-12-14T10:00", { callId: "ander" });
    const uit = await verwerkAfspraak("Genoteerd. [AFSPRAAK 2026-12-14 10:00]", rec, vrij, NU);
    expect(uit).toContain("kan ik helaas niet vastleggen");
    expect(uit).not.toContain("maandag 14 december om 10 uur");
    expect(saveDemoRequest).not.toHaveBeenCalled();
  });

  it("lukt opslaan niet, dan zegt de beller niet dat het genoteerd is", async () => {
    const vrij = await vrijeTijden(NU);
    saveDemoRequest.mockRejectedValueOnce(new Error("db weg"));
    const uit = await verwerkAfspraak("Top. [AFSPRAAK 2026-12-14 10:00]", rec, vrij, NU);
    expect(uit).not.toContain("genoteerd");
    expect(uit).toContain("Het vastleggen lukt nu niet");
  });

  it("een kapotte markering wordt nooit uitgesproken", async () => {
    const vrij = await vrijeTijden(NU);
    expect(await verwerkAfspraak("Dat is goed. [AFSPRAAK morgen]", rec, vrij, NU)).toBe("Dat is goed.");
  });
});
