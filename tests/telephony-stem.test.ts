import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// De stem van de AI-beller (12 dec 2026): zinnen worden opnames in de nieuwe stem, met de standaardstem als vangnet.
// Bewaakt: uit = niets verandert; aan = <Play> alleen als alle zinnen klaar zijn; een fout of traagheid = terug naar
// <Say> en een pauze; Engelse zinnen blijven zoals ze zijn.
vi.mock("@/lib/env", () => ({
  env: {
    LLM_API_KEY: "sleutel",
    LLM_BASE_URL: "https://generativelanguage.googleapis.com/v1beta/openai",
    TELEPHONY_VOICE: "Polly.Laura-Neural",
    APP_BASE_URL: "https://zekerflex.com",
  },
}));
const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: vi.fn(async (k: string) => kv.get(k) ?? null),
  kvSet: vi.fn(async (k: string, v: unknown) => void kv.set(k, v)),
}));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));

import { bestaandeOpname, leesPcm, metStem, naarTelefoonWav, stemNaam, stemProef, zetStem } from "@/lib/telephony/stem";

/** Een WAV zoals het spraakmodel die geeft: PCM, 16 bits, mono, 24 kHz. */
function wav24k(samples: number): Buffer {
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) data.writeInt16LE(Math.round(8000 * Math.sin(i / 10)), i * 2);
  const kop = Buffer.alloc(44);
  kop.write("RIFF", 0);
  kop.writeUInt32LE(36 + data.length, 4);
  kop.write("WAVEfmt ", 8);
  kop.writeUInt32LE(16, 16);
  kop.writeUInt16LE(1, 20);
  kop.writeUInt16LE(1, 22);
  kop.writeUInt32LE(24_000, 24);
  kop.writeUInt32LE(48_000, 28);
  kop.writeUInt16LE(2, 32);
  kop.writeUInt16LE(16, 34);
  kop.write("data", 36);
  kop.writeUInt32LE(data.length, 40);
  return Buffer.concat([kop, data]);
}
const goed = () =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/wav", data: wav24k(2400).toString("base64") } }] } }] }), { status: 200 });

const SAY = (t: string) => `<Say voice="Polly.Laura-Neural">${t}</Say>`;
const fetchMock = vi.fn();
beforeEach(() => {
  kv.clear();
  delete (globalThis as { __zfStem?: unknown }).__zfStem;
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("omzetten naar telefoongeluid", () => {
  it("maakt van 24 kHz PCM een mu-law WAV op 8 kHz", () => {
    const gelezen = leesPcm(wav24k(2400), "audio/wav");
    expect(gelezen?.rate).toBe(24_000);
    const uit = naarTelefoonWav(gelezen!.pcm, gelezen!.rate);
    expect(uit.toString("ascii", 0, 4)).toBe("RIFF");
    expect(uit.readUInt16LE(20)).toBe(7);
    expect(uit.readUInt32LE(24)).toBe(8_000);
    expect(uit.readUInt32LE(40)).toBe(800);
    expect(uit.length).toBe(44 + 800);
  });

  it("stilte wordt de mu-law-waarde voor stilte", () => {
    const uit = naarTelefoonWav(Buffer.alloc(60), 24_000);
    expect([...uit.subarray(44)]).toEqual(new Array(10).fill(0xff));
  });

  it("leest ook rauwe L16 met de frequentie in het type, en weigert iets onbekends", () => {
    expect(leesPcm(Buffer.alloc(100), "audio/L16;codec=pcm;rate=24000")?.rate).toBe(24_000);
    expect(leesPcm(Buffer.alloc(100), "audio/mpeg")).toBeNull();
  });
});

describe("de nieuwe stem in een antwoord van de beller", () => {
  it("staat standaard uit: het antwoord blijft ongewijzigd en er gaat niets naar Google", async () => {
    const xml = `<Response>${SAY("Goedendag.")}</Response>`;
    expect(await metStem(xml)).toBe(xml);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("aan: elke Nederlandse zin wordt een opname die Twilio bij ons ophaalt", async () => {
    await zetStem(true);
    fetchMock.mockImplementation(async () => goed());
    const uit = await metStem(`<Response><Gather>${SAY("Goedendag, u spreekt met ZekerFlex.")}</Gather>${SAY("Bent u er nog?")}<Hangup/></Response>`);
    const naam = stemNaam("Goedendag, u spreekt met ZekerFlex.");
    expect(uit).toContain(`<Play>https://zekerflex.com/api/telephony/stem/${naam}.wav</Play>`);
    expect(uit).not.toContain("<Say");
    expect(uit).toContain("<Hangup/>");
    expect((await bestaandeOpname(naam))?.readUInt16LE(20)).toBe(7);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain(":generateContent");
    expect(String(init.body)).toContain("Transcript:");
  });

  it("tekens als & in een zin komen heel bij het spraakmodel aan", async () => {
    await zetStem(true);
    fetchMock.mockImplementation(async () => goed());
    await metStem(`<Response>${SAY("Planning &amp; personeel")}</Response>`);
    expect(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body)).toContain("Planning & personeel");
  });

  it("een Engelse zin met een eigen stem blijft zoals hij is", async () => {
    await zetStem(true);
    const xml = `<Response><Say voice="Polly.Joanna-Neural">Good afternoon.</Say></Response>`;
    expect(await metStem(xml)).toBe(xml);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("weigert Google (limiet), dan blijft het hele antwoord de standaardstem en pauzeert de nieuwe stem", async () => {
    await zetStem(true);
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ error: { message: "quota" } }), { status: 429 }));
    const xml = `<Response>${SAY("Eerste zin.")}${SAY("Tweede zin.")}</Response>`;
    expect(await metStem(xml)).toBe(xml);
    const aantal = fetchMock.mock.calls.length;
    // tijdens de pauze wordt Google niet opnieuw gevraagd
    expect(await metStem(`<Response>${SAY("Derde zin.")}</Response>`)).toContain("<Say");
    expect(fetchMock.mock.calls.length).toBe(aantal);
  });

  it("is Google te traag, dan gaat dit antwoord met de standaardstem en staat de opname klaar voor de volgende keer", async () => {
    vi.useFakeTimers();
    await zetStem(true);
    let geef: (r: Response) => void = () => undefined;
    fetchMock.mockImplementation(() => new Promise<Response>((r) => (geef = r)));
    const xml = `<Response>${SAY("Een trage zin.")}</Response>`;
    const wacht = metStem(xml);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(await wacht).toBe(xml);
    geef(goed());
    await vi.advanceTimersByTimeAsync(50);
    expect(await metStem(xml)).toContain("<Play>");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("de route geeft alleen opnames die bestaan, en alleen op een geldige naam", async () => {
    expect(await bestaandeOpname("0".repeat(32))).toBeNull();
    expect(await bestaandeOpname("../../etc/passwd")).toBeNull();
  });

  it("de proef zegt in gewone taal dat de limiet van de gratis sleutel is bereikt", async () => {
    fetchMock.mockImplementation(async () => new Response("{}", { status: 429 }));
    const uitslag = await stemProef();
    expect(uitslag.ok).toBe(false);
    expect(uitslag.tekst).toContain("limiet");
  });

  it("spreekt met het model dat de toon-aanwijzing niet hardop voorleest (gemeten 24 dec 2026)", async () => {
    const mod = await import("@/lib/telephony/stem");
    // gemini-3.8-flash-lite-tts las 14 seconden Engelse instructie voor vóór de zin; 2.5 spreekt alleen de zin
    expect(mod.STEM_MODEL).toBe("gemini-2.5-flash-preview-tts");
    expect(mod.STEM_MODEL).not.toContain("3.8");
  });
});
