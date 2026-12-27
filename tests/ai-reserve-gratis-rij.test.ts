import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// De gratis rij als laatste reserve (lib/ai/client.ts chatOnce, 27 dec 2026). Sinds 22 dec staat ons eigen model (Ollama) stil
// om kosten te sparen. Gaf Gemini dan een 429, dan faalde de vraag helemaal (26 dec: 26 leadbeoordelingen op rij). Nu antwoordt
// de gratis rij (Groq), maar alleen voor taken die daar mogen (magViaKetting) en met het privacymasker.

const doelen = vi.hoisted(() => ({ aan: true, gratis: false }));

vi.mock("@/lib/ai/governor", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/governor")>()),
  withGovernor: async (_p: string, fn: () => Promise<{ value: unknown }>) => (await fn()).value,
}));
vi.mock("@/lib/storage/kv", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/storage/kv")>()),
  kvGet: async () => null,
  kvSet: async () => undefined,
}));
vi.mock("@/lib/ai/gratis", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/gratis")>()),
  gratisAan: () => doelen.gratis,
}));
vi.mock("@/lib/ai/ketting-stand", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/ai/ketting-stand")>();
  const { magViaKetting } = await import("@/lib/ai/ketting");
  return {
    ...mod,
    primeKetting: async () => undefined,
    kettingDoelen: (vraag: { purpose?: string | undefined }) =>
      doelen.aan && magViaKetting(vraag.purpose)
        ? [{ id: "groq-gpt-oss-120b", dienst: "groq", basis: "https://groq.example/v1", sleutel: "rij-sleutel", model: "openai/gpt-oss-120b", json: true, extra: {}, denkRuimte: 0 }]
        : [],
  };
});
vi.mock("@/lib/env", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/env")>();
  return {
    ...mod,
    env: {
      ...mod.env,
      LLM_BASE_URL: "https://extern.example/v1",
      LLM_MODEL: "gemini-x",
      LLM_API_KEY: "sleutel",
      AI_ALLOW_REMOTE: true,
      LLM_FALLBACK_BASE_URL: "http://ollama:11434/v1",
      LLM_FALLBACK_MODEL: "qwen2.5:3b",
    },
  };
});

import { _resetLlmBreaker, chat } from "@/lib/ai/client";

const okChat = (content: string, model: string) =>
  new Response(JSON.stringify({ model, choices: [{ message: { content } }] }), { status: 200, headers: { "content-type": "application/json" } });

beforeEach(() => {
  _resetLlmBreaker();
  doelen.aan = true;
  doelen.gratis = false;
});
afterEach(() => {
  vi.unstubAllGlobals();
  _resetLlmBreaker();
});

/** Gemini geeft 429, ons eigen model is weg (container gestopt), de rij antwoordt. */
function stubFetch() {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) as Record<string, unknown> });
      if (url.startsWith("https://extern.example")) return new Response("quota", { status: 429 });
      if (url.startsWith("http://ollama")) throw new TypeError("fetch failed");
      return okChat("antwoord van de rij", "openai/gpt-oss-120b");
    }),
  );
  return calls;
}

describe("gratis rij als laatste reserve", () => {
  it("antwoordt als het hoofdmodel 429 geeft en ons eigen model uit staat", async () => {
    const calls = stubFetch();
    const out = await chat({ messages: [{ role: "user", content: "hoi" }], purpose: "sales-lead-score", retry: false });
    expect(out.text).toBe("antwoord van de rij");
    expect(calls.map((c) => new URL(c.url).host)).toEqual(["extern.example", "ollama:11434", "groq.example"]);
  });

  it("stuurt persoonsgegevens gemaskerd naar de rij en zet ze terug in het antwoord", async () => {
    const calls = stubFetch();
    await chat({ messages: [{ role: "user", content: "mail jan@voorbeeld.nl" }], purpose: "sales-lead-score", retry: false });
    const naarRij = calls.find((c) => c.url.startsWith("https://groq.example"));
    expect(JSON.stringify(naarRij?.body)).not.toContain("jan@voorbeeld.nl");
  });

  it("laat een taak met persoonsgegevens (kyc-review) nooit naar de rij gaan", async () => {
    const calls = stubFetch();
    await expect(chat({ messages: [{ role: "user", content: "hoi" }], purpose: "kyc-review", retry: false })).rejects.toBeTruthy();
    expect(calls.some((c) => c.url.startsWith("https://groq.example"))).toBe(false);
  });

  it("laat een taak zonder naam niet naar de rij gaan", async () => {
    const calls = stubFetch();
    await expect(chat({ messages: [{ role: "user", content: "hoi" }], retry: false })).rejects.toBeTruthy();
    expect(calls.some((c) => c.url.startsWith("https://groq.example"))).toBe(false);
  });

  it("vraagt de rij niet nog eens bij 'alles gratis' (die ging al vóór het hoofdmodel)", async () => {
    doelen.gratis = true;
    doelen.aan = false; // de rij gaf al niets
    const calls = stubFetch();
    await expect(chat({ messages: [{ role: "user", content: "hoi" }], purpose: "sales-lead-score", retry: false })).rejects.toBeTruthy();
    expect(calls.some((c) => c.url.startsWith("https://groq.example"))).toBe(false);
  });
});
