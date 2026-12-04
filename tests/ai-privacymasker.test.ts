import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Privacymasker (lib/ai/masker.ts): e-mailadressen, IBAN's, telefoonnummers en BSN's gaan nooit leesbaar naar een AI van
// buiten (de gratis rij, of Gemini als "alles gratis" uit staat). Ons eigen model krijgt de vraag zoals hij is, en het
// antwoord krijgt de echte waarden terug.

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/storage/kv")>()),
  kvGet: async (k: string) => kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void kv.set(k, v),
}));
vi.mock("@/lib/ai/governor", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/governor")>()),
  withGovernor: async (_p: string, fn: () => Promise<{ value: unknown }>) => (await fn()).value,
}));
vi.mock("@/lib/env", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/env")>();
  return {
    ...mod,
    env: {
      ...mod.env,
      LLM_BASE_URL: "https://extern.example/v1",
      LLM_MODEL: "gemini-x",
      LLM_API_KEY: "hoofdsleutel",
      AI_ALLOW_REMOTE: true,
      LLM_EMBED_BASE_URL: "http://ollama:11434/v1",
      LLM_FALLBACK_BASE_URL: "http://ollama:11434/v1",
      LLM_FALLBACK_MODEL: "gemma3:4b",
      LLM_TIMEOUT_MS: 30_000,
      CLOUDFLARE_AI_TOKEN: undefined,
      CLOUDFLARE_ACCOUNT_ID: undefined,
    },
  };
});
vi.mock("@/lib/ai/ketting", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/ai/ketting")>();
  const dienst = { id: "een", naam: "een", basis: "https://een.example/v1", accountNodig: false, waar: "test", aanmelden: "https://een.example", limietTekst: "test", opmerking: "" };
  return {
    ...mod,
    KETTING_DIENSTEN: [dienst],
    KETTING_AANBIEDERS: [{ id: "een-a", dienst: "een", model: "een-a-model", json: true, stream: true, limiet: {}, extra: {}, denkRuimte: 0 }],
  };
});

import { Masker, bsnGeldig, ibanGeldig, telGeldig } from "@/lib/ai/masker";
import { _resetLlmBreaker, chat, chatJson, chatStream } from "@/lib/ai/client";
import { _resetKetting } from "@/lib/ai/ketting-stand";
import { setGratisStand } from "@/lib/ai/gratis";

describe("het masker zelf", () => {
  it("herkent een echte IBAN, een echt BSN en een echt telefoonnummer", () => {
    expect(ibanGeldig("NL91 ABNA 0417 1643 00")).toBe(true);
    expect(ibanGeldig("NL91ABNA0417164301")).toBe(false);
    expect(bsnGeldig("111222333")).toBe(true);
    expect(bsnGeldig("1234.56.782")).toBe(true);
    expect(bsnGeldig("123456789")).toBe(false);
    for (const t of ["0612345678", "06-12345678", "020 123 4567", "+31 6 12345678", "+31 (0)20 123 4567", "0031612345678", "+48 512 345 678"]) expect(telGeldig(t), t).toBe(true);
    for (const t of ["04-12-2026 10", "0612345", "+31 6 1234"]) expect(telGeldig(t), t).toBe(false);
  });

  it("verbergt persoonsgegevens en zet ze terug, met dezelfde plaatshouder voor dezelfde waarde", () => {
    const m = new Masker();
    const uit = m.verberg("jan@bedrijf.nl, 06 12 34 56 78, NL91ABNA0417164300 en 111222333; nogmaals jan@bedrijf.nl");
    expect(uit).toBe("[[EMAIL-1]], [[TEL-1]], [[IBAN-1]] en [[BSN-1]]; nogmaals [[EMAIL-1]]");
    expect(m.aantal).toBe(4);
    expect(m.toon("Bel [TEL-1] of mail [[email-1]] over [[IBAN-1]].")).toBe("Bel 06 12 34 56 78 of mail jan@bedrijf.nl over NL91ABNA0417164300.");
    // een plaatshouder die het model verzon, blijft staan
    expect(m.toon("[[EMAIL-7]]")).toBe("[[EMAIL-7]]");
  });

  it("laat gewone tekst, datums, bedragen, KVK-nummers en eigen adressen staan", () => {
    const m = new Masker();
    const tekst = "Klus op 04-12-2026 10:00 tot 18:00, € 14,50 per uur, KVK 12345678, order 123456789, mail support@zekerflex.com.";
    expect(m.verberg(tekst)).toBe(tekst);
    expect(m.aantal).toBe(0);
  });

  it("pakt alleen het nummer en laat wat erachter staat met rust", () => {
    const m = new Masker();
    expect(m.verberg("bel 06 12345678 1 keer")).toBe("bel [[TEL-1]] 1 keer");
  });
});

const okChat = (content: string, model: string) =>
  new Response(JSON.stringify({ model, choices: [{ message: { content } }] }), { status: 200, headers: { "content-type": "application/json" } });
const sseDelen = (...delen: string[]) =>
  new Response(delen.map((d) => `data: ${JSON.stringify({ choices: [{ delta: { content: d } }] })}\n\n`).join("") + "data: [DONE]\n\n", {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });

interface Aanroep {
  url: string;
  body: Record<string, unknown>;
}
let aanroepen: Aanroep[] = [];
function nep(antwoord: (url: string) => Response) {
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    aanroepen.push({ url, body: JSON.parse(String(init.body)) as Record<string, unknown> });
    return antwoord(url);
  }));
}
const verstuurd = (a: Aanroep | undefined): string => JSON.stringify(a?.body.messages);

const PRIVE = "Mail jan.jansen@bedrijf.nl of bel 06-12345678. IBAN NL91 ABNA 0417 1643 00, BSN 111222333.";
const vraag = { messages: [{ role: "user" as const, content: PRIVE }], purpose: "sales-offer", retry: false };

beforeEach(async () => {
  kv.clear();
  await setGratisStand({ aan: true, basis: "", model: "gemma3:4b" });
  kv.set("ai-node:ketting", { sleutels: { een: "sleutel-een" }, accounts: {}, uit: [] });
  _resetKetting();
  _resetLlmBreaker();
  aanroepen = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("het masker op de weg naar buiten", () => {
  it("stuurt de gratis rij plaatshouders en zet ze in het antwoord terug", async () => {
    nep(() => okChat("Ik mail [[EMAIL-1]] en bel [[TEL-1]]; geld naar [[IBAN-1]].", "een-a-model"));
    const out = await chat(vraag);
    expect(new URL(aanroepen[0]!.url).host).toBe("een.example");
    for (const prive of ["jan.jansen@bedrijf.nl", "06-12345678", "NL91 ABNA 0417 1643 00", "111222333"]) expect(verstuurd(aanroepen[0])).not.toContain(prive);
    expect(verstuurd(aanroepen[0])).toContain("[[BSN-1]]");
    expect(out.text).toBe("Ik mail jan.jansen@bedrijf.nl en bel 06-12345678; geld naar NL91 ABNA 0417 1643 00.");
  });

  it("zet de echte waarden ook terug in JSON", async () => {
    nep(() => okChat('{"email":"[[EMAIL-1]]","telefoon":"[[TEL-1]]"}', "een-a-model"));
    expect(await chatJson<{ email: string; telefoon: string }>(vraag)).toEqual({ email: "jan.jansen@bedrijf.nl", telefoon: "06-12345678" });
  });

  it("laat een taak die thuis blijft ongemoeid: ons eigen model krijgt de echte tekst", async () => {
    nep(() => okChat("ok", "gemma3:4b"));
    await chat({ ...vraag, purpose: "kyc-review" });
    expect(aanroepen).toHaveLength(1);
    expect(new URL(aanroepen[0]!.url).host).toBe("ollama:11434");
    expect(verstuurd(aanroepen[0])).toContain("jan.jansen@bedrijf.nl");
  });

  it("maskeert ook naar Gemini als alles gratis uit staat, maar niet naar het reservemodel", async () => {
    await setGratisStand({ aan: false });
    nep((url) => (url.startsWith("https://extern.example") ? new Response("overbelast", { status: 503 }) : okChat("thuis", "gemma3:4b")));
    await chat(vraag);
    const [extern, thuis] = aanroepen;
    expect(new URL(extern!.url).host).toBe("extern.example");
    expect(verstuurd(extern)).not.toContain("jan.jansen@bedrijf.nl");
    expect(new URL(thuis!.url).host).toBe("ollama:11434");
    expect(verstuurd(thuis)).toContain("jan.jansen@bedrijf.nl");
  });

  it("zet een plaatshouder terug in een stroom, ook als hij in twee stukken binnenkomt", async () => {
    nep(() => sseDelen("Ik mail [[EMA", "IL-1]] en ", "bel [[TEL-1]]"));
    let tekst = "";
    const g = chatStream(vraag);
    for (let r = await g.next(); !r.done; r = await g.next()) tekst += r.value;
    expect(new URL(aanroepen[0]!.url).host).toBe("een.example");
    expect(verstuurd(aanroepen[0])).not.toContain("jan.jansen@bedrijf.nl");
    expect(tekst).toBe("Ik mail jan.jansen@bedrijf.nl en bel 06-12345678");
  });
});
