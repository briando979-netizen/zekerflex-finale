import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  maakLos,
  MAX_VASTGEZET,
  moetGeluid,
  ongelezenVoorGeluid,
  pastInFilter,
  vastgezetBoven,
  vastgezetPlek,
  zetVast,
} from "@/lib/chat/gesprekkenlijst";

// WhatsApp-uitbouw (9 dec 2026): chats vastzetten (hooguit 3), de filterknop Groepen en het meldingsgeluid. Vastzetten
// staat in de bestaande chatinstellingen per gebruiker (KV chat-prefs:<userId>), geen migratie.

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (kv.has(k) ? structuredClone(kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void kv.set(k, structuredClone(v)),
}));

const prefs = await import("@/lib/messaging/thread-prefs");
const lees = (pad: string) => readFileSync(pad, "utf8");

beforeEach(() => kv.clear());

describe("vastzetten (puur)", () => {
  it("nieuwste bovenaan, dubbel verandert niets, hooguit 3", () => {
    expect(MAX_VASTGEZET).toBe(3);
    expect(zetVast([], "t1")).toEqual(["t1"]);
    expect(zetVast(["t1"], "t2")).toEqual(["t2", "t1"]);
    expect(zetVast(["t2", "t1"], "t1")).toEqual(["t2", "t1"]);
    expect(zetVast(["t3", "t2", "t1"], "t4")).toBeNull();
    expect(zetVast(["t3", "t2", "t1"], "t2")).toEqual(["t3", "t2", "t1"]);
    expect(maakLos(["t3", "t2", "t1"], "t2")).toEqual(["t3", "t1"]);
    expect(vastgezetPlek(["t3", "t1"], "t1")).toBe(1);
    expect(vastgezetPlek(["t3", "t1"], "t9")).toBeNull();
  });

  it("vastgezet bovenaan in hun eigen volgorde, de rest in de volgorde van de server", () => {
    const rijen = [
      { id: "a", vastgezet: null },
      { id: "b", vastgezet: 1 },
      { id: "c" },
      { id: "d", vastgezet: 0 },
    ];
    expect(vastgezetBoven(rijen).map((r) => r.id)).toEqual(["d", "b", "a", "c"]);
  });
});

describe("filterknoppen", () => {
  const rij = { kind: "direct", unread: 0 };
  it("Alle, Ongelezen (ook gemarkeerd), Favorieten, Groepen en eigen lijsten", () => {
    expect(pastInFilter(rij, "all")).toBe(true);
    expect(pastInFilter(rij, "unread")).toBe(false);
    expect(pastInFilter({ ...rij, unread: 2 }, "unread")).toBe(true);
    expect(pastInFilter({ ...rij, gemarkeerd: true }, "unread")).toBe(true);
    expect(pastInFilter({ ...rij, favorite: true }, "fav")).toBe(true);
    expect(pastInFilter(rij, "fav")).toBe(false);
    expect(pastInFilter({ ...rij, kind: "group" }, "groups")).toBe(true);
    expect(pastInFilter(rij, "groups")).toBe(false);
    expect(pastInFilter({ ...rij, lists: ["Werk"] }, "list:Werk")).toBe(true);
    expect(pastInFilter(rij, "list:Werk")).toBe(false);
  });
});

describe("meldingsgeluid", () => {
  const rijen = [
    { id: "t1", unread: 2 },
    { id: "t2", unread: 1, muted: true },
    { id: "t3", unread: 4, archived: true },
    { id: "t4", unread: 3, locked: true },
    { id: "t5", unread: 5 },
  ];
  it("telt niet gedempt, niet gearchiveerd, niet vergrendeld en niet het open gesprek", () => {
    expect(ongelezenVoorGeluid(rijen, null)).toBe(7);
    expect(ongelezenVoorGeluid(rijen, "t5")).toBe(2);
  });
  it("alleen als er sinds de vorige poll iets bij kwam; de eerste stand nooit", () => {
    expect(moetGeluid(null, 5)).toBe(false);
    expect(moetGeluid(2, 3)).toBe(true);
    expect(moetGeluid(3, 3)).toBe(false);
    expect(moetGeluid(3, 1)).toBe(false);
  });
});

describe("vastzetten in de chatinstellingen per gebruiker", () => {
  it("hooguit 3, alleen voor wie het deed; losmaken maakt weer plek", async () => {
    await prefs.applyThreadAction("jan", "t1", { action: "vastzetten" });
    await prefs.applyThreadAction("jan", "t2", { action: "vastzetten" });
    await prefs.applyThreadAction("jan", "t3", { action: "vastzetten" });
    expect((await prefs.getChatPrefs("jan")).vastgezet).toEqual(["t3", "t2", "t1"]);
    await expect(prefs.applyThreadAction("jan", "t4", { action: "vastzetten" })).rejects.toThrow(/hooguit 3/);
    await prefs.applyThreadAction("jan", "t2", { action: "losmaken" });
    await prefs.applyThreadAction("jan", "t4", { action: "vastzetten" });
    expect((await prefs.getChatPrefs("jan")).vastgezet).toEqual(["t4", "t3", "t1"]);
    expect((await prefs.getChatPrefs("piet")).vastgezet).toEqual([]);
  });

  it("oude instellingen zonder vastgezet werken gewoon", async () => {
    kv.set("chat-prefs:jan", { archived: ["t9"] });
    await prefs.applyThreadAction("jan", "t1", { action: "vastzetten" });
    const jan = await prefs.getChatPrefs("jan");
    expect(jan.vastgezet).toEqual(["t1"]);
    expect(jan.archived).toEqual(["t9"]);
  });

  it("vastzetten haalt uit het archief; archiveren, vergrendelen en verwijderen maken los", async () => {
    await prefs.applyThreadAction("jan", "t1", { action: "archive" });
    await prefs.applyThreadAction("jan", "t1", { action: "vastzetten" });
    expect((await prefs.getChatPrefs("jan")).archived).toEqual([]);

    await prefs.applyThreadAction("jan", "t1", { action: "archive" });
    expect((await prefs.getChatPrefs("jan")).vastgezet).toEqual([]);

    await prefs.applyThreadAction("jan", "t2", { action: "vastzetten" });
    await prefs.setChatPin("jan", "1234");
    await prefs.applyThreadAction("jan", "t2", { action: "lock" });
    expect((await prefs.getChatPrefs("jan")).vastgezet).toEqual([]);

    await prefs.applyThreadAction("jan", "t3", { action: "vastzetten" });
    await prefs.applyThreadAction("jan", "t3", { action: "delete" });
    expect((await prefs.getChatPrefs("jan")).vastgezet).toEqual([]);
  });

  it("alles archiveren maakt de vastgezette los (een vergrendelde blijft zoals hij is)", async () => {
    await prefs.applyThreadAction("jan", "t1", { action: "vastzetten" });
    await prefs.applyThreadAction("jan", "t2", { action: "vastzetten" });
    await prefs.bulkChatAction("jan", ["t1", "t2"], { action: "archive-all" });
    const jan = await prefs.getChatPrefs("jan");
    expect(jan.vastgezet).toEqual([]);
    expect(jan.archived).toEqual(["t1", "t2"]);
  });
});

describe("routes en lijst", () => {
  it("de prefs-route kent vastzetten en losmaken; de lijst geeft de plek mee en zet vastgezet bovenaan", () => {
    expect(lees("app/api/inbox/[threadId]/prefs/route.ts")).toContain('"mark-read", "vastzetten", "losmaken"]');
    expect(lees("app/api/inbox/route.ts")).toContain("vastgezet: vastgezetPlek(prefs.vastgezet, t.id),");
    const inbox = lees("components/chat/InboxPage.tsx");
    expect(inbox).toContain("vastgezetBoven(threads.filter(inView).filter((t) => pastInFilter(t, filter)))");
    // de knop Groepen alleen als je in een groep zit
    expect(inbox).toContain('...(heeftGroepen || filter === "groups" ? [["groups", ib.filterGroepen]] : [])');
  });
});
