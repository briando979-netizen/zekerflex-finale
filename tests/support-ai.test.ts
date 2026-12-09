import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage, ChatThread } from "@/lib/messaging/store";
import {
  gesprekVoorAssistent,
  isAlleenGroet,
  leesMerk,
  medewerkerSchreef,
  MENS_VERLOOPT_MS,
  overnemen,
  standMetBerichten,
  SUPPORT_AI_ID,
  supportModus,
  teruggeven,
  vraagMedewerker,
  vraagtOmMedewerker,
} from "@/lib/messaging/support-stand";
import { supportZinnen } from "@/lib/messaging/support-zinnen";
import { INBOX_NL } from "@/lib/chat/teksten-inbox";
import { INBOX_EN, INBOX_PL, INBOX_RO, INBOX_UK } from "@/lib/chat/teksten-inbox-talen";

// De assistent in de supportchat (29 nov 2026): eerst antwoordt de assistent, een beheerder kan het overnemen.

const T0 = new Date("2026-11-29T10:00:00+01:00");

describe("de stand van een supportgesprek", () => {
  it("zonder stand antwoordt de assistent; overnemen, vragen en teruggeven zetten hem om", () => {
    expect(supportModus(undefined)).toBe("ai");
    expect(supportModus(overnemen("admin-1", T0), T0.getTime())).toBe("mens");
    expect(supportModus(vraagMedewerker(undefined, T0), T0.getTime())).toBe("wacht");
    expect(supportModus(teruggeven(), T0.getTime())).toBe("ai");
  });

  it("24 uur na het laatste bericht van de medewerker (of na de vraag) antwoordt de assistent vanzelf weer", () => {
    const later = T0.getTime() + MENS_VERLOOPT_MS + 1;
    expect(supportModus(overnemen("admin-1", T0), later)).toBe("ai");
    expect(supportModus(vraagMedewerker(undefined, T0), later)).toBe("ai");
    // een nieuw bericht van de medewerker verlengt het, de overname begon nog steeds op T0
    const verder = new Date(T0.getTime() + 20 * 3_600_000);
    const s = medewerkerSchreef(overnemen("admin-1", T0), "admin-1", verder);
    expect(supportModus(s, later)).toBe("mens");
    expect(s.mens?.sinds).toBe(T0.toISOString());
    // een kapotte datum telt niet als "bezig"
    expect(supportModus({ mens: { door: "x", sinds: "x", laatste: "geen datum" } })).toBe("ai");
  });

  it("een gesprek van vóór de assistent: een recent bericht van een medewerker telt als overgenomen", () => {
    const at = T0.toISOString();
    const oud = [{ from: "u1", at, kind: "text" }, { from: "admin-1", at, kind: "text" }, { from: "system", at, kind: "system" }];
    expect(supportModus(standMetBerichten(undefined, oud, "u1"), T0.getTime() + 3_600_000)).toBe("mens");
    expect(supportModus(standMetBerichten(undefined, oud, "u1"), T0.getTime() + MENS_VERLOOPT_MS + 1)).toBe("ai");
    // alleen de gebruiker en de assistent: de assistent
    expect(standMetBerichten(undefined, [{ from: "u1", at, kind: "text" }, { from: SUPPORT_AI_ID, at, kind: "text" }], "u1")).toBeUndefined();
    // een bewaarde stand wint, ook "teruggegeven" ({})
    expect(supportModus(standMetBerichten({}, oud, "u1"), T0.getTime())).toBe("ai");
  });

  it("om een medewerker vragen verandert niets als een medewerker het al heeft", () => {
    const mens = overnemen("admin-1", T0);
    expect(vraagMedewerker(mens, new Date(T0.getTime() + 1000))).toBe(mens);
  });
});

describe("om een medewerker vragen, in elke taal", () => {
  it.each([
    "Ik wil een medewerker spreken",
    "kan ik met een mens praten?",
    "Ik wil een echt persoon",
    "Ik wil iemand van ZekerFlex",
    "Can I talk to a human?",
    "real person please",
    "Chcę rozmawiać z człowiekiem",
    "Vreau un operator",
    "Хочу поговорити з людиною",
    "Покличте оператора",
  ])("ja: %s", (zin) => {
    expect(vraagtOmMedewerker(zin)).toBe(true);
  });

  it.each(["Hoe voeg ik een medewerker toe?", "Ik wil een medewerker toevoegen aan mijn bedrijf", "Wanneer krijg ik betaald?", "Mijn uren kloppen niet", "mensen in de buurt", ""])("nee: %s", (zin) => {
    expect(vraagtOmMedewerker(zin)).toBe(false);
  });
});

describe("alleen een groet", () => {
  it("het eerste bericht van de chat is in elke taal een groet", () => {
    for (const t of [INBOX_NL, INBOX_EN, INBOX_PL, INBOX_RO, INBOX_UK]) expect(isAlleenGroet(t.supportVraag), t.supportVraag).toBe(true);
    expect(isAlleenGroet("Hoi!")).toBe(true);
    expect(isAlleenGroet("Hoi, mijn uitbetaling is niet binnen")).toBe(false);
  });
});

describe("het merk van het model en de geschiedenis", () => {
  it("haalt [MEDEWERKER] uit het antwoord", () => {
    expect(leesMerk("Een collega neemt het over. [MEDEWERKER]")).toEqual({ tekst: "Een collega neemt het over.", naarMens: true });
    expect(leesMerk("Je uren staan klaar.")).toEqual({ tekst: "Je uren staan klaar.", naarMens: false });
  });

  it("de gebruiker is user, support is assistant; zonder systeemregels, bijlagen en het nieuwe bericht", () => {
    const m = (id: string, from: string, text: string, kind = "text", deleted = false) => ({ id, from, text, kind, deleted });
    const g = gesprekVoorAssistent(
      [m("1", "system", "welkom", "system"), m("2", "u1", "hoi"), m("3", SUPPORT_AI_ID, "waarmee?"), m("4", "u1", "", "image"), m("5", "u1", "weg", "text", true), m("6", "u1", "nieuw")],
      "u1",
      "6",
    );
    expect(g).toEqual([
      { role: "user", content: "hoi" },
      { role: "assistant", content: "waarmee?" },
    ]);
  });
});

describe("de vaste zinnen", () => {
  it("vijf talen zijn gevuld; een machinetaal krijgt het Engels", () => {
    for (const taal of ["nl", "en", "pl", "ro", "uk"]) for (const z of Object.values(supportZinnen(taal))) expect(z.length).toBeGreaterThan(10);
    expect(supportZinnen("de")).toEqual(supportZinnen("en"));
    expect(supportZinnen("constructor")).toEqual(supportZinnen("en"));
  });
});

// ── de afhandeling na een bericht (lib/messaging/support-ai.ts), met de opslag in het geheugen ──

const h = vi.hoisted(() => ({
  thread: null as unknown as ChatThread,
  posted: [] as { from: string; text: string; kind: string; extra: unknown }[],
  berichten: [] as ChatMessage[],
  think: vi.fn(),
  notify: vi.fn(async (..._a: unknown[]) => undefined),
  gevraagd: vi.fn(async (..._a: unknown[]) => undefined),
  limiet: { ok: true },
  naThink: null as null | (() => void),
}));

vi.mock("@/lib/messaging/store", () => ({
  getThread: vi.fn(async () => structuredClone(h.thread)),
  getMessages: vi.fn(async () => h.berichten),
  setThreadMeta: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
    h.thread = { ...h.thread, meta: { ...h.thread.meta, ...patch } };
    return structuredClone(h.thread);
  }),
  postMessage: vi.fn(async (threadId: string, from: string, text: string, kind = "text", extra = {}) => {
    h.posted.push({ from, text, kind, extra });
    return { id: `m${h.posted.length}`, threadId, from, text, kind, at: T0.toISOString(), ...extra } as ChatMessage;
  }),
}));
vi.mock("@/lib/messaging/notify", () => ({ notifyNewMessage: h.notify, notifySupportGevraagd: h.gevraagd }));
vi.mock("@/lib/brain", () => ({
  think: async (...a: unknown[]) => {
    const r = await h.think(...a);
    h.naThink?.();
    return r;
  },
}));
vi.mock("@/lib/redis", () => ({ redis: { set: vi.fn(async () => "OK"), del: vi.fn(async () => 1) } }));
vi.mock("@/lib/rate-limit", () => ({ fixedWindow: vi.fn(async () => h.limiet) }));
vi.mock("@/lib/i18n/worker-locale", () => ({ userLocale: vi.fn(async () => "pl") }));
// de zaak bij de vraag (nummer in het gesprek, cijfer na afloop) heeft eigen tests: tests/zaken.test.ts
const zaakHaak = vi.hoisted(() => ({ uitkomst: "gewoon" as "gewoon" | "nps" }));
vi.mock("@/lib/zaken/haken", () => ({ zaakBijSupportBericht: vi.fn(async () => zaakHaak.uitkomst) }));

const { supportActie, supportMedewerkerSchrijft, supportNaBericht } = await import("@/lib/messaging/support-ai");

const p = { userId: "u1", fullName: "Jan Test", grants: [] } as never;
const vraag = (text: string, kind = "text"): ChatMessage => ({ id: "v1", threadId: "t1", from: "u1", at: T0.toISOString(), text, kind } as ChatMessage);

beforeEach(() => {
  h.thread = { id: "t1", kind: "support", participants: ["u1"], createdAt: "", lastMessageAt: "", lastMessage: null, meta: {}, reads: {} };
  h.posted = [];
  h.berichten = [];
  h.think.mockReset();
  h.notify.mockClear();
  h.gevraagd.mockClear();
  h.limiet = { ok: true };
  h.naThink = null;
  zaakHaak.uitkomst = "gewoon";
});

describe("na een bericht van de gebruiker", () => {
  it("een los cijfer na een afgeronde zaak is het antwoord op de vraag om een cijfer: de assistent zwijgt", async () => {
    zaakHaak.uitkomst = "nps";
    await supportNaBericht("t1", vraag("9"), p);
    expect(h.think).not.toHaveBeenCalled();
    expect(h.posted).toEqual([]);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it("de assistent antwoordt, automatisch en op naam van Support; de beheerders krijgen geen push", async () => {
    h.think.mockResolvedValue({ answer: "Je volgende klus is morgen.", mode: "model" });
    await supportNaBericht("t1", vraag("Wanneer is mijn volgende klus?"), p);
    expect(h.think).toHaveBeenCalledWith(p, "Wanneer is mijn volgende klus?", { support: { geschiedenis: [] } });
    expect(h.posted).toEqual([{ from: SUPPORT_AI_ID, text: "Je volgende klus is morgen.", kind: "text", extra: { auto: true } }]);
    // het bericht van de gebruiker: alleen het uurbericht; het antwoord: een push aan de gebruiker
    expect(h.notify.mock.calls[0]?.[2]).toEqual({ stil: true });
    expect(h.notify.mock.calls[1]?.[1]).toMatchObject({ from: SUPPORT_AI_ID });
    expect(h.gevraagd).not.toHaveBeenCalled();
  });

  it("vraagt de gebruiker om een mens: geen model, de stand wacht, de vaste zin in zijn taal en een push aan de beheerders", async () => {
    await supportNaBericht("t1", vraag("Chcę rozmawiać z człowiekiem"), p);
    expect(h.think).not.toHaveBeenCalled();
    expect(supportModus(h.thread.meta.support)).toBe("wacht");
    expect(h.posted[0]?.text).toBe(supportZinnen("pl").doorgezet);
    expect(h.gevraagd).toHaveBeenCalledWith(expect.anything(), "u1", "gevraagd");
  });

  it("weet de assistent het niet, dan neemt een medewerker het over", async () => {
    h.think.mockResolvedValue({ answer: "Een medewerker kijkt ernaar.", mode: "model", naarMens: true });
    await supportNaBericht("t1", vraag("Mijn uitbetaling van vorige week mist"), p);
    expect(h.posted[0]?.text).toBe("Een medewerker kijkt ernaar.");
    expect(supportModus(h.thread.meta.support)).toBe("wacht");
    expect(h.gevraagd).toHaveBeenCalledWith(expect.anything(), "u1", "onbekend");
  });

  it("zonder model de vaste zin in plaats van het regelantwoord", async () => {
    h.think.mockResolvedValue({ answer: "Daar heb ik nog geen antwoord op.", mode: "rules", naarMens: true });
    await supportNaBericht("t1", vraag("Iets heel vreemds"), p);
    expect(h.posted[0]?.text).toBe(supportZinnen("pl").doorgezet);
  });

  it("heeft een medewerker het, dan zwijgt de assistent en krijgen de beheerders het bericht zoals altijd", async () => {
    h.thread.meta.support = overnemen("admin-1", new Date());
    await supportNaBericht("t1", vraag("En nu?"), p);
    expect(h.think).not.toHaveBeenCalled();
    expect(h.posted).toEqual([]);
    expect(h.notify).toHaveBeenCalledTimes(1);
    expect(h.notify.mock.calls[0]?.[2]).toBeUndefined();
  });

  it("na de uitrol springt de assistent niet in een lopend gesprek met een medewerker", async () => {
    h.berichten = [{ id: "a1", threadId: "t1", from: "admin-1", at: new Date().toISOString(), text: "Ik kijk even", kind: "text" }];
    await supportNaBericht("t1", vraag("Dank je"), p);
    expect(h.think).not.toHaveBeenCalled();
    expect(h.posted).toEqual([]);
    expect(h.notify.mock.calls[0]?.[2]).toBeUndefined();
    // en antwoordt de medewerker daarna, dan geen dubbele systeemregel "helpt je nu verder"
    await supportMedewerkerSchrijft(h.thread, "admin-1");
    expect(h.posted).toEqual([]);
  });

  it("een foto leest de assistent niet; te veel vragen, of een fout, gaat ook naar de beheerders", async () => {
    await supportNaBericht("t1", vraag("", "image"), p);
    h.limiet = { ok: false };
    await supportNaBericht("t1", vraag("nog een vraag"), p);
    h.limiet = { ok: true };
    h.think.mockRejectedValue(new Error("model weg"));
    await supportNaBericht("t1", vraag("nog een vraag"), p);
    expect(h.posted).toEqual([]);
    expect(h.notify).toHaveBeenCalledTimes(3);
    for (const c of h.notify.mock.calls) expect(c[2]).toBeUndefined();
  });

  it("nam een medewerker het over terwijl de assistent schreef, dan plaatst hij niets", async () => {
    h.think.mockResolvedValue({ answer: "te laat", mode: "model" });
    h.naThink = () => {
      h.thread.meta.support = overnemen("admin-1", new Date());
    };
    await supportNaBericht("t1", vraag("Hoe werkt het?"), p);
    expect(h.posted).toEqual([]);
  });

  it("alleen een groet krijgt meteen de vaste vraag terug, zonder model", async () => {
    await supportNaBericht("t1", vraag(INBOX_PL.supportVraag), p);
    expect(h.think).not.toHaveBeenCalled();
    expect(h.posted[0]).toMatchObject({ from: SUPPORT_AI_ID, text: supportZinnen("pl").groet });
  });
});

describe("overnemen en teruggeven", () => {
  it("een medewerker die schrijft neemt het over; de systeemregel alleen bij de overgang", async () => {
    await supportMedewerkerSchrijft(h.thread, "admin-1");
    expect(supportModus(h.thread.meta.support)).toBe("mens");
    await supportMedewerkerSchrijft(h.thread, "admin-1");
    expect(h.posted.map((m) => m.kind)).toEqual(["system"]);
    expect(h.posted[0]?.text).toBe(supportZinnen("pl").overgenomen);
  });

  it("de knoppen: overnemen, teruggeven en om een medewerker vragen", async () => {
    let t = await supportActie(h.thread, "overnemen", "admin-1");
    expect(supportModus(t.meta.support)).toBe("mens");
    t = await supportActie(t, "teruggeven", "admin-1");
    expect(supportModus(t.meta.support)).toBe("ai");
    // teruggeven terwijl de assistent al antwoordt: niets
    await supportActie(t, "teruggeven", "admin-1");
    t = await supportActie(t, "medewerker", "u1");
    expect(supportModus(t.meta.support)).toBe("wacht");
    expect(h.posted.map((m) => m.text)).toEqual([supportZinnen("pl").overgenomen, supportZinnen("pl").teruggegeven, supportZinnen("pl").doorgezet]);
    expect(h.gevraagd).toHaveBeenCalledTimes(1);
  });
});
