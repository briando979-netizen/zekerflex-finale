import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Groepsgesprekken in de chat (29 dec 2026, eigenaar: "doe dat allemaal" — WhatsApp heeft groepsbellen). Tot vier mensen
// tegelijk, iedereen rechtstreeks met iedereen; signalen via polling en Redis (lib/messaging/groepsgesprek.ts).

// --- een kleine Redis in het geheugen, alleen wat de opslag gebruikt (vi.hoisted: de mocks staan bovenaan) ---
const { fakeRedis, geclaimd, postMessage, wis } = vi.hoisted(() => {
  const str = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const sets = new Map<string, Set<string>>();
  const lists = new Map<string, string[]>();
  const geclaimd = new Set<string>();
  const fakeRedis = {
    get: async (k: string) => str.get(k) ?? null,
    mget: async (...ks: string[]) => ks.map((k) => str.get(k) ?? null),
    set: async (k: string, v: string, ...rest: unknown[]) => {
      if (rest.includes("NX") && str.has(k)) return null;
      str.set(k, v);
      return "OK";
    },
    del: async (k: string) => (str.delete(k) ? 1 : 0),
    expire: async () => 1,
    hset: async (k: string, f: string, v: string) => {
      const h = hashes.get(k) ?? new Map<string, string>();
      h.set(f, v);
      hashes.set(k, h);
      return 1;
    },
    hgetall: async (k: string) => Object.fromEntries(hashes.get(k) ?? new Map<string, string>()),
    hdel: async (k: string, ...fs: string[]) => {
      for (const f of fs) hashes.get(k)?.delete(f);
      return fs.length;
    },
    sadd: async (k: string, v: string) => {
      const s = sets.get(k) ?? new Set<string>();
      s.add(v);
      sets.set(k, s);
      return 1;
    },
    smembers: async (k: string) => [...(sets.get(k) ?? new Set<string>())],
    rpush: async (k: string, v: string) => {
      const l = lists.get(k) ?? [];
      l.push(v);
      lists.set(k, l);
      return l.length;
    },
    lrange: async (k: string, a: number) => (lists.get(k) ?? []).slice(a),
  };
  const postMessage = vi.fn(async (..._a: unknown[]) => ({}));
  const wis = () => {
    str.clear();
    hashes.clear();
    sets.clear();
    lists.clear();
    geclaimd.clear();
  };
  return { fakeRedis, geclaimd, postMessage, wis };
});
vi.mock("@/lib/redis", () => ({
  redis: fakeRedis,
  claimIdempotency: async (k: string) => {
    if (geclaimd.has(k)) return false;
    geclaimd.add(k);
    return true;
  },
}));
vi.mock("@/lib/messaging/store", () => ({ postMessage }));

import {
  GROEP_BEL_MAX,
  GROEP_OVERGAAN_MS,
  GROEP_WEG_MS,
  actieveLeden,
  biedtAan,
  gaatOverBij,
  tegelKolommen,
} from "@/lib/chat/groepsgesprek";
import {
  doeMeeGroepsgesprek,
  groepBeltMij,
  hartslagGroepsgesprek,
  huidigGroepsgesprek,
  leesGroepSignalen,
  startGroepsgesprek,
  stuurGroepSignaal,
  verlaatGroepsgesprek,
  weigerGroepsgesprek,
} from "@/lib/messaging/groepsgesprek";
import { WORKER_PUSH } from "@/lib/i18n/worker-push";
import { BEL_NL } from "@/lib/chat/teksten-bel";
import { BEL_EN, BEL_PL, BEL_RO, BEL_UK } from "@/lib/chat/teksten-bel-talen";
import { INBOX_NL } from "@/lib/chat/teksten-inbox";
import { INBOX_EN, INBOX_PL, INBOX_RO, INBOX_UK } from "@/lib/chat/teksten-inbox-talen";

const ROOT = process.cwd();
const lees = (f: string) => readFileSync(path.join(ROOT, f), "utf8").split("\r\n").join("\n");

beforeEach(() => {
  wis();
  postMessage.mockClear();
});

describe("de regels", () => {
  it("van twee leden biedt altijd dezelfde aan", () => {
    expect(biedtAan("a", "b")).toBe(true);
    expect(biedtAan("b", "a")).toBe(false);
  });

  it("wie te lang stil was, zit niet meer in het gesprek", () => {
    const nu = 1_000_000;
    expect(actieveLeden({ b: String(nu - 1000), a: String(nu), c: String(nu - GROEP_WEG_MS - 1), d: "kapot" }, nu)).toEqual(["a", "b"]);
  });

  it("het gaat over bij een lid dat er niet in zit, binnen 45 s, niet bij de beller, na nee of als het vol is", () => {
    const g = { starter: "a", start: 0, leden: ["a"], nee: [] as string[] };
    expect(gaatOverBij("b", g, 1000)).toBe(true);
    expect(gaatOverBij("a", g, 1000)).toBe(false);
    expect(gaatOverBij("b", g, GROEP_OVERGAAN_MS + 1)).toBe(false);
    expect(gaatOverBij("b", { ...g, nee: ["b"] }, 1000)).toBe(false);
    expect(gaatOverBij("b", { ...g, leden: ["a", "b"] }, 1000)).toBe(false);
    expect(gaatOverBij("e", { ...g, leden: ["a", "b", "c", "d"] }, 1000)).toBe(false);
    expect(gaatOverBij("b", { ...g, leden: [] }, 1000)).toBe(false);
  });

  it("twee mensen boven elkaar, drie of vier in twee kolommen", () => {
    expect(tegelKolommen(1)).toBe(1);
    expect(tegelKolommen(2)).toBe(1);
    expect(tegelKolommen(3)).toBe(2);
    expect(tegelKolommen(4)).toBe(2);
    expect(GROEP_BEL_MAX).toBe(4);
  });
});

describe("de opslag", () => {
  it("wie tegelijk op bellen tikt, komt in hetzelfde gesprek; de vijfde krijgt vol", async () => {
    const nu = 5_000_000;
    const a = await startGroepsgesprek("t1", "a", "video", nu);
    expect(a).not.toBe("vol");
    if (a === "vol") return;
    expect(a.nieuw).toBe(true);
    const b = await startGroepsgesprek("t1", "b", "audio", nu + 10);
    expect(b).toEqual({ callId: a.callId, nieuw: false });
    expect(await doeMeeGroepsgesprek("t1", a.callId, "c", nu + 20)).toBe("ok");
    expect(await doeMeeGroepsgesprek("t1", a.callId, "d", nu + 30)).toBe("ok");
    expect(await doeMeeGroepsgesprek("t1", a.callId, "e", nu + 40)).toBe("vol");
    expect(await doeMeeGroepsgesprek("t1", "ander", "e", nu + 40)).toBe("weg");
    const g = await huidigGroepsgesprek("t1", nu + 50);
    expect(g?.leden).toEqual(["a", "b", "c", "d"]);
    expect(g?.meta.mode).toBe("video");
  });

  it("een teken van leven houdt je erin; wie stil bleef, gaat eruit", async () => {
    const nu = 5_000_000;
    const a = await startGroepsgesprek("t1", "a", "audio", nu);
    if (a === "vol") throw new Error("vol");
    await doeMeeGroepsgesprek("t1", a.callId, "b", nu);
    const later = nu + GROEP_WEG_MS + 1000;
    const h = await hartslagGroepsgesprek("t1", a.callId, "a", later);
    expect(h).toMatchObject({ actief: true, leden: ["a"] });
    expect(Object.keys(await fakeRedis.hgetall(`gcall:t1:${a.callId}:leden`))).toEqual(["a"]);
  });

  it("de laatste die ophangt, sluit het gesprek met één regel in de chat (beëindigd, met duur)", async () => {
    const nu = 5_000_000;
    const a = await startGroepsgesprek("t1", "a", "audio", nu);
    if (a === "vol") throw new Error("vol");
    await doeMeeGroepsgesprek("t1", a.callId, "b", nu);
    expect(await verlaatGroepsgesprek("t1", a.callId, "b", nu + 10_000)).toBeNull();
    const s = await verlaatGroepsgesprek("t1", a.callId, "a", nu + 65_000);
    expect(s?.status).toBe("ended");
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith("t1", "a", "", "call", { call: { mode: "audio", status: "ended", durationSec: 65 } });
    expect(await huidigGroepsgesprek("t1", nu + 66_000)).toBeNull();
    // een tweede melding van het einde plaatst geen tweede regel
    expect(await hartslagGroepsgesprek("t1", a.callId, "b", nu + 70_000)).toMatchObject({ actief: false });
    expect(postMessage).toHaveBeenCalledTimes(1);
  });

  it("nam niemand op, dan is het een gemiste oproep", async () => {
    const nu = 5_000_000;
    const a = await startGroepsgesprek("t1", "a", "video", nu);
    if (a === "vol") throw new Error("vol");
    const s = await verlaatGroepsgesprek("t1", a.callId, "a", nu + 60_000);
    expect(s?.status).toBe("missed");
    expect(postMessage).toHaveBeenCalledWith("t1", "a", "", "call", { call: { mode: "video", status: "missed" } });
  });

  it("het gaat over bij de andere leden, niet meer na weigeren", async () => {
    const nu = 5_000_000;
    const a = await startGroepsgesprek("t1", "a", "audio", nu);
    if (a === "vol") throw new Error("vol");
    expect(await groepBeltMij(["t0", "t1"], "b", nu + 1000)).toEqual({ threadId: "t1", callId: a.callId, mode: "audio", starter: "a" });
    expect(await groepBeltMij(["t1"], "a", nu + 1000)).toBeNull();
    await weigerGroepsgesprek("t1", a.callId, "b");
    expect(await groepBeltMij(["t1"], "b", nu + 2000)).toBeNull();
    expect(await groepBeltMij(["t1"], "c", nu + GROEP_OVERGAAN_MS + 1)).toBeNull();
    expect(await groepBeltMij([], "c", nu)).toBeNull();
  });

  it("je krijgt alleen signalen aan jou of aan iedereen, niet je eigen; de volgende poll begint erna", async () => {
    await stuurGroepSignaal("t1", "c1", { from: "a", to: "b", type: "offer", data: { sessie: "x" } });
    await stuurGroepSignaal("t1", "c1", { from: "a", to: "c", type: "offer", data: null });
    await stuurGroepSignaal("t1", "c1", { from: "c", to: null, type: "media", data: { cam: true } });
    await stuurGroepSignaal("t1", "c1", { from: "b", to: null, type: "media", data: { cam: false } });
    const r = await leesGroepSignalen("t1", "c1", "b", 0);
    expect(r.volgende).toBe(4);
    expect(r.signalen.map((s) => [s.seq, s.from, s.type])).toEqual([
      [0, "a", "offer"],
      [2, "c", "media"],
    ]);
    expect((await leesGroepSignalen("t1", "c1", "b", 4)).signalen).toEqual([]);
  });
});

describe("de route", () => {
  const route = lees("app/api/inbox/[threadId]/groepsgesprek/route.ts");

  it("alleen leden van de groep, ook geen beheerder van buiten", () => {
    expect(route).toContain('thread.kind !== "group" || !thread.participants.includes(userId)');
    expect(route).not.toContain("isPlatformAdmin");
  });

  it("vol geeft 409 met een eigen code, nooit 403", () => {
    expect(route).toContain('code: "VOL"');
    expect(route).toContain("status: 409");
    expect(route).not.toContain("forbidden");
  });

  it("alleen in een kleine groep gaat het bij iedereen over", () => {
    expect(route).toContain("thread.participants.length <= GROEP_BEL_MAX_LEDEN");
    expect(route).toContain("notifyIncomingGroupCall(thread, p.userId, uit.callId, groep)");
  });

  it("het gewone bellen weigert groepen nog steeds", () => {
    expect(lees("app/api/inbox/[threadId]/call/route.ts")).toContain('thread.kind === "group"');
  });

  it("de oproep-poll kent ook groepsgesprekken", () => {
    const inc = lees("app/api/calls/incoming/route.ts");
    expect(inc).toContain("groepBeltMij(");
    expect(inc).toContain("groep: { titel }");
  });
});

describe("het scherm", () => {
  const scherm = lees("components/chat/GroepsGesprek.tsx");
  const dock = lees("components/chat/ChatDock.tsx");
  const inbox = lees("components/chat/InboxPage.tsx");

  it("ChatDock opent het groepsgesprek, ook als je opneemt", () => {
    expect(dock).toContain('window.addEventListener("zf:groepsgesprek", onGroep);');
    expect(dock).toContain("<GroepsGesprek");
    expect(dock).toContain("if (incoming.groep) {");
    expect(dock).toContain('type: "nee"');
  });

  it("in een groep staan bellen en videobellen in de kop, en een balk Deelnemen als er een gesprek loopt", () => {
    expect(inbox).toContain('onClick={() => startGroepsgesprek("audio")}');
    expect(inbox).toContain('onClick={() => startGroepsgesprek("video")}');
    expect(inbox).toContain('new CustomEvent("zf:groepsgesprek"');
    expect(inbox).toContain("onClick={() => startGroepsgesprek(groepBalk.mode, groepBalk.callId)}");
    // de balk stopt met vragen bij geen toegang (CrowdSec telt een reeks 403's)
    expect(inbox).toContain("r.status === 401 || r.status === 403 || r.status === 404");
  });

  it("van elk tweetal biedt één aan, en een oud signaal (andere sessie) wordt genegeerd", () => {
    expect(scherm).toContain("if (biedtAan(ikId, id) && (!p || vast)) await biedAan(id);");
    expect(scherm).toContain("peer.sessie !== d.sessie");
  });

  it("tabblad dicht: toch afmelden", () => {
    expect(scherm).toContain('window.addEventListener("pagehide", weg);');
    expect(scherm).toContain("navigator.sendBeacon?.(`/api/inbox/${threadId}/groepsgesprek`, body);");
  });

  it("ronde knoppen blijven rond met focus, en het scherm ligt boven alles", () => {
    const rond = scherm.match(/\brounded-full\b/g)?.length ?? 0;
    const metFocus = scherm.match(/\brounded-full focus-visible:rounded-full\b/g)?.length ?? 0;
    expect(rond).toBe(metFocus * 2);
    expect(scherm).toContain("z-[2100]");
  });

  it("geen useEffect die iets anders teruggeeft dan opruimen", () => {
    expect(scherm).not.toMatch(/useEffect\(\(\) => [^{]/);
  });
});

describe("teksten", () => {
  it("het belscherm in vijf talen", () => {
    for (const t of [BEL_NL, BEL_EN, BEL_PL, BEL_RO, BEL_UK]) {
      for (const k of ["groepsgesprek", "groepsoproep", "groepWachten", "groepAantal", "groepVol", "groepAfgelopen", "groepJij"] as const) {
        expect(t[k], k).toBeTruthy();
      }
      expect(t.groepsoproep).toContain("{groep}");
      expect(t.groepAantal).toContain("{aantal}");
      expect(t.groepVol).toContain("{max}");
    }
  });

  it("de chat in vijf talen", () => {
    for (const t of [INBOX_NL, INBOX_EN, INBOX_PL, INBOX_RO, INBOX_UK]) {
      for (const k of ["groepBellen", "groepVideobellen", "groepBezig", "groepDeelnemen", "groepVol"] as const) expect(t[k], k).toBeTruthy();
      expect(t.groepBezig).toContain("{aantal}");
    }
  });

  it("de pushmelding in vijf talen, met naam en groep", () => {
    for (const t of Object.values(WORKER_PUSH)) {
      const zin = t.groepBelTitel("Sanne", "Team Noord");
      expect(zin).toContain("Sanne");
      expect(zin).toContain("Team Noord");
    }
  });
});
