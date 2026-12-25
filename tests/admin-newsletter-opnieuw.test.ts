import { afterEach, describe, expect, it, vi } from "vitest";

// Beheer → Nieuwsbrief, "Opnieuw sturen" (25 dec 2026): de bevestigingsmail gaat opnieuw naar iemand die nog op
// "Wacht op bevestiging" staat, met dezelfde link, hooguit één keer per 24 uur, en alleen vastgelegd als hij echt weg is.

const requirePrincipal = vi.fn();
const requireRole = vi.fn();
vi.mock("@/lib/auth", () => ({
  requirePrincipal: (...a: unknown[]) => requirePrincipal(...a),
  requireRole: (...a: unknown[]) => requireRole(...a),
}));

vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn().mockResolvedValue(undefined) }));

const sendMail = vi.fn();
vi.mock("@/lib/mail", async () => {
  const actual = await vi.importActual<typeof import("@/lib/mail")>("@/lib/mail");
  return { ...actual, sendMail: (...a: unknown[]) => sendMail(...a) };
});

const findSubscriber = vi.fn();
const markeerBevestigingOpnieuw = vi.fn();
vi.mock("@/lib/newsletter/store", async () => {
  const actual = await vi.importActual<typeof import("@/lib/newsletter/store")>("@/lib/newsletter/store");
  return {
    ...actual,
    findSubscriber: (...a: unknown[]) => findSubscriber(...a),
    markeerBevestigingOpnieuw: (...a: unknown[]) => markeerBevestigingOpnieuw(...a),
  };
});

import { POST } from "@/app/api/admin/nieuwsbrief/opnieuw/route";
import { BEVESTIGING_OPNIEUW_NA_MS, magBevestigingOpnieuw, type Subscriber } from "@/lib/newsletter/store";

const PRINCIPAL = { userId: "admin1", email: "admin@zekerflex.com" };
const NU = new Date("2026-12-25T21:00:00Z");

function abonnee(extra: Partial<Subscriber> = {}): Subscriber {
  return { email: "jan@example.nl", status: "pending", token: "abcdefghijklmnopqrstuvwx", source: "footer", createdAt: "2026-12-14T12:36:53Z", ...extra };
}

function req(body: unknown) {
  return new Request("http://localhost/api/admin/nieuwsbrief/opnieuw", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function alsBeheerder() {
  requirePrincipal.mockResolvedValue(PRINCIPAL);
  requireRole.mockImplementation(() => undefined);
}

afterEach(() => vi.clearAllMocks());

describe("magBevestigingOpnieuw", () => {
  it("mag bij een wachtende abonnee die nog nooit opnieuw kreeg", () => {
    expect(magBevestigingOpnieuw(abonnee(), NU)).toBe("ja");
  });

  it("weigert bevestigde en afgemelde adressen", () => {
    expect(magBevestigingOpnieuw(abonnee({ status: "confirmed" }), NU)).toBe("niet-wachtend");
    expect(magBevestigingOpnieuw(abonnee({ status: "unsubscribed" }), NU)).toBe("niet-wachtend");
  });

  it("hooguit één keer per 24 uur", () => {
    const net = new Date(NU.getTime() - 60_000).toISOString();
    const lang = new Date(NU.getTime() - BEVESTIGING_OPNIEUW_NA_MS - 1).toISOString();
    expect(magBevestigingOpnieuw(abonnee({ confirmResentAt: net }), NU)).toBe("te-vroeg");
    expect(magBevestigingOpnieuw(abonnee({ confirmResentAt: lang }), NU)).toBe("ja");
  });
});

describe("POST /api/admin/nieuwsbrief/opnieuw", () => {
  it("stuurt de bevestigingsmail met dezelfde link en legt het daarna vast", async () => {
    alsBeheerder();
    const rec = abonnee();
    findSubscriber.mockResolvedValue(rec);
    sendMail.mockResolvedValue({ id: "m1", delivered: true, transport: "smtp" });
    markeerBevestigingOpnieuw.mockImplementation(async (r: Subscriber, now: Date) => ({ ...r, confirmResentAt: now.toISOString() }));

    const res = await POST(req({ email: " Jan@Example.nl " }), { params: Promise.resolve({}) });
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(findSubscriber).toHaveBeenCalledWith("jan@example.nl");
    const mail = sendMail.mock.calls[0]?.[0] as { to: string; kind: string; text: string };
    expect(mail.to).toBe("jan@example.nl");
    expect(mail.kind).toBe("nieuwsbrief-bevestiging");
    expect(mail.text).toContain(`token=${rec.token}`);
    expect(markeerBevestigingOpnieuw).toHaveBeenCalledTimes(1);
    expect(json.subscriber.confirmResentAt).toEqual(expect.any(String));
  });

  it("legt niets vast als de mail niet weg is", async () => {
    alsBeheerder();
    findSubscriber.mockResolvedValue(abonnee());
    sendMail.mockResolvedValue({ id: "m2", delivered: false, transport: "smtp", error: "550 mailbox unavailable" });

    const res = await POST(req({ email: "jan@example.nl" }), { params: Promise.resolve({}) });
    const json = await res.json();
    expect(res.status).toBe(503);
    expect(json.error.message).toContain("550");
    expect(markeerBevestigingOpnieuw).not.toHaveBeenCalled();
  });

  it("weigert een adres dat al bevestigd is, zonder mail", async () => {
    alsBeheerder();
    findSubscriber.mockResolvedValue(abonnee({ status: "confirmed" }));

    const res = await POST(req({ email: "jan@example.nl" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(409);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("weigert een tweede keer binnen 24 uur, zonder mail", async () => {
    alsBeheerder();
    findSubscriber.mockResolvedValue(abonnee({ confirmResentAt: new Date(Date.now() - 60_000).toISOString() }));

    const res = await POST(req({ email: "jan@example.nl" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(409);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("404 voor een onbekend adres", async () => {
    alsBeheerder();
    findSubscriber.mockResolvedValue(null);

    const res = await POST(req({ email: "nope@example.nl" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(404);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("422 voor een ongeldig e-mailadres", async () => {
    alsBeheerder();

    const res = await POST(req({ email: "geen-adres" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(422);
    expect(findSubscriber).not.toHaveBeenCalled();
  });
});
