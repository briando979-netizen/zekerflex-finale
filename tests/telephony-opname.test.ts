import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Opnames en tegoed van de AI-beller (12 dec 2026): inkomende gesprekken terugluisteren, en een opname van een eerder
// Twilio-account niet meer aanbieden (die is niet op te halen).
vi.mock("@/lib/env", () => ({
  env: { TWILIO_ACCOUNT_SID: "ACnieuw", TWILIO_AUTH_TOKEN: "geheim", TWILIO_FROM_NUMBER: "+3197000000000" },
}));

import { opnameVanDitAccount, startOpname, stopOpname, twilioSaldo } from "@/lib/telephony/twilio";

const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("opname van een lopend gesprek", () => {
  it("start de opname bij Twilio en laat de opname-URL naar onze status-route sturen", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));
    expect(await startOpname("CA123", "https://zekerflex.com/api/telephony/status?callId=c1")).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/ACnieuw/Calls/CA123/Recordings.json");
    expect(String(init.body)).toContain("RecordingStatusCallback=https%3A%2F%2Fzekerflex.com%2Fapi%2Ftelephony%2Fstatus%3FcallId%3Dc1");
  });

  it("stopt de lopende opname", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await stopOpname("CA123")).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/Calls/CA123/Recordings/Twilio.CURRENT.json");
    expect(String(init.body)).toBe("Status=stopped");
  });

  it("gooit nooit: een weigering of een netwerkfout is gewoon 'niet gelukt', het gesprek gaat door", async () => {
    fetchMock.mockResolvedValueOnce(new Response("nee", { status: 400 }));
    expect(await startOpname("CA123", "https://x")).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error("geen netwerk"));
    expect(await stopOpname("CA123")).toBe(false);
  });
});

describe("een opname van een eerder account", () => {
  it("alleen een opname op het gekoppelde account is terug te luisteren", () => {
    expect(opnameVanDitAccount("https://api.twilio.com/2010-04-01/Accounts/ACnieuw/Recordings/RE1.mp3")).toBe(true);
    expect(opnameVanDitAccount("https://api.twilio.com/2010-04-01/Accounts/ACoud/Recordings/RE1.mp3")).toBe(false);
    expect(opnameVanDitAccount(undefined)).toBe(false);
  });
});

describe("het tegoed", () => {
  it("leest het tegoed en vraagt het binnen een minuut niet opnieuw op", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ balance: "12.30", currency: "USD" }), { status: 200 }));
    expect(await twilioSaldo(1_000_000)).toEqual({ bedrag: 12.3, valuta: "USD" });
    expect(await twilioSaldo(1_030_000)).toEqual({ bedrag: 12.3, valuta: "USD" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("geeft niets (en geen fout) als Twilio het tegoed niet geeft", async () => {
    fetchMock.mockResolvedValue(new Response("kapot", { status: 500 }));
    expect(await twilioSaldo(9_000_000)).toBeNull();
  });
});
