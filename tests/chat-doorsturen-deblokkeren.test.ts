import { beforeEach, describe, expect, it, vi } from "vitest";

// WhatsApp-uitbouw (9 dec 2026): doorsturen omzeilt een blokkade niet meer (423 met een eigen code, geen 403-reeks),
// deblokkeren kan vanuit de lijst "Geblokkeerde contacten" (ook zonder gesprek), en vastzetten heeft een grens van 3.

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (kv.has(k) ? structuredClone(kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void kv.set(k, structuredClone(v)),
  kvDelete: async (k: string) => void kv.delete(k),
  kvAppend: async (k: string, v: unknown) => void kv.set(k, [...((kv.get(k) as unknown[]) ?? []), structuredClone(v)]),
  kvListValues: async (prefix: string) => [...kv.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => structuredClone(v)),
}));
let wie = "a";
vi.mock("@/lib/auth", () => ({ requirePrincipal: async () => ({ userId: wie, fullName: wie.toUpperCase() }) }));
vi.mock("@/lib/messaging/contacts", () => ({ isPlatformAdmin: async () => false }));

import { postMessage, type ChatThread } from "@/lib/messaging/store";
import { getChatPrefs, setBlocked } from "@/lib/messaging/thread-prefs";
import { POST as forward } from "@/app/api/inbox/forward/route";
import { POST as lijstPrefs } from "@/app/api/inbox/prefs/route";
import { POST as gesprekPrefs } from "@/app/api/inbox/[threadId]/prefs/route";

const draad = (id: string, participants: string[], kind: ChatThread["kind"] = "direct") =>
  ({ id, kind, participants, createdAt: "2026-12-09T09:00:00+01:00", lastMessageAt: "2026-12-09T09:00:00+01:00", lastMessage: null, meta: {}, reads: {} }) as ChatThread;
const stuurDoor = (body: unknown) => forward(new Request("http://localhost/api/inbox/forward", { method: "POST", body: JSON.stringify(body) }));
const lijst = (body: unknown) => lijstPrefs(new Request("http://localhost/api/inbox/prefs", { method: "POST", body: JSON.stringify(body) }));
const gesprek = (threadId: string, body: unknown) =>
  gesprekPrefs(new Request(`http://localhost/api/inbox/${threadId}/prefs`, { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ threadId }) });

beforeEach(() => {
  kv.clear();
  kv.set("chat-thread:t1", draad("t1", ["a", "b"]));
  kv.set("chat-thread:t2", draad("t2", ["a", "c"]));
  kv.set("chat-thread:t3", draad("t3", ["b", "c"]));
  wie = "a";
});

describe("doorsturen en blokkeren", () => {
  it("naar iemand die je blokkeerde, of die jou blokkeerde: 423 GEBLOKKEERD, niets verstuurd", async () => {
    const m = await postMessage("t1", "b", "hoi", "text");
    await setBlocked("a", "c", true);
    const eigen = await stuurDoor({ fromThreadId: "t1", messageId: m.id, toThreadId: "t2" });
    expect(eigen.status).toBe(423);
    expect((await eigen.json()).error.code).toBe("GEBLOKKEERD");

    await setBlocked("a", "c", false);
    await setBlocked("c", "a", true);
    const ander = await stuurDoor({ fromThreadId: "t1", messageId: m.id, toThreadId: "t2" });
    expect(ander.status).toBe(423);
    expect(kv.get("chat-messages:t2") ?? []).toEqual([]);
  });

  it("zonder blokkade gaat het door; naar een gesprek waar je niet in zit niet (404)", async () => {
    const m = await postMessage("t1", "b", "hoi", "text");
    const ok = await stuurDoor({ fromThreadId: "t1", messageId: m.id, toThreadId: "t2" });
    expect(ok.status).toBe(200);
    const vreemd = await stuurDoor({ fromThreadId: "t1", messageId: m.id, toThreadId: "t3" });
    expect(vreemd.status).toBe(404);
  });
});

describe("deblokkeren uit de lijst", () => {
  it("haalt alleen iemand uit je eigen lijst, ook zonder gesprek met die persoon", async () => {
    await setBlocked("a", "z", true);
    await setBlocked("c", "z", true);
    const res = await lijst({ action: "unblock", userId: "z" });
    expect(res.status).toBe(200);
    expect((await getChatPrefs("a")).blocked).toEqual([]);
    expect((await getChatPrefs("c")).blocked).toEqual(["z"]);
  });
});

describe("vastzetten via de route", () => {
  it("de vierde geeft een melding (422); een gesprek waar je niet in zit: 404", async () => {
    kv.set("chat-thread:t4", draad("t4", ["a", "d"]));
    kv.set("chat-thread:t5", draad("t5", ["a", "e"]));
    for (const id of ["t1", "t2", "t4"]) expect((await gesprek(id, { action: "vastzetten" })).status).toBe(200);
    const vol = await gesprek("t5", { action: "vastzetten" });
    expect(vol.status).toBe(422);
    expect((await vol.json()).error.message).toMatch(/hooguit 3/);
    expect((await gesprek("t3", { action: "vastzetten" })).status).toBe(404);
    expect((await getChatPrefs("a")).vastgezet).toEqual(["t4", "t2", "t1"]);
  });
});
