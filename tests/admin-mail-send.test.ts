import { afterEach, describe, expect, it, vi } from "vitest";

const requirePrincipal = vi.fn();
vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    requirePrincipal: (...a: unknown[]) => requirePrincipal(...a),
  };
});

const sendMail = vi.fn();
vi.mock("@/lib/mail", () => ({
  sendMail: (...a: unknown[]) => sendMail(...a),
  mailShell: (title: string, body: string) => `<html>${title}${body}</html>`,
}));

const recordAudit = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/audit", () => ({ recordAudit: (...a: unknown[]) => recordAudit(...a) }));

import { POST } from "@/app/api/admin/mail/send/route";

const ADMIN = { userId: "admin1", email: "admin@zekerflex.com", grants: [{ role: "PLATFORM_ADMIN", organizationId: "", locationIds: [] }] };

function req(body: unknown) {
  return new Request("http://localhost/api/admin/mail/send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

afterEach(() => vi.clearAllMocks());

describe("POST /api/admin/mail/send", () => {
  it("sends the composed mail with the admin's own reply-to and logs an audit entry", async () => {
    requirePrincipal.mockResolvedValue(ADMIN);
    sendMail.mockResolvedValue({ delivered: true, transport: "smtp" });

    const res = await POST(req({ to: "freelancer@example.nl", subject: "Over je klus", text: "Hoi,\n\nBedankt." }), { params: Promise.resolve({}) });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.delivered).toBe(true);
    expect(body.soort).toBeUndefined();
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "freelancer@example.nl", replyTo: "admin@zekerflex.com", kind: "admin-bericht", subject: "Over je klus" }),
    );
    expect(recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "admin.mail.sent", summary: expect.stringContaining("freelancer@example.nl") }),
    );
  });

  it("soort verkoop (21 nov 2026): gaat als sales-outreach, van en met antwoorden naar sales@", async () => {
    requirePrincipal.mockResolvedValue(ADMIN);
    sendMail.mockResolvedValue({ delivered: false, transport: "mailbox", error: "Geen verkoopmailbox ingesteld" });
    const res = await POST(req({ to: "eigenaar@bedrijf.nl", subject: "Kennismaking", text: "Hoi", soort: "verkoop" }), { params: Promise.resolve({}) });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.delivered).toBe(false);
    expect(body.error).toContain("verkoopmailbox");
    expect(body.soort).toBe("verkoop");
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "eigenaar@bedrijf.nl", kind: "sales-outreach", from: "sales@zekerflex.com", replyTo: "sales@zekerflex.com" }),
    );
  });

  it("rejects an invalid recipient address", async () => {
    requirePrincipal.mockResolvedValue(ADMIN);
    const res = await POST(req({ to: "not-an-email", subject: "x", text: "y" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(422);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("requires PLATFORM_ADMIN", async () => {
    requirePrincipal.mockResolvedValue({ userId: "u1", email: "a@b.nl", grants: [{ role: "FREELANCER", organizationId: "", locationIds: [] }] });
    const res = await POST(req({ to: "x@y.nl", subject: "x", text: "y" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(403);
    expect(sendMail).not.toHaveBeenCalled();
  });
});

describe("POST /api/admin/mail/send: antwoord en bijlagen (mailbox in Beheer)", () => {
  it("geeft de Message-ID van het oorspronkelijke bericht en de bijlagen door", async () => {
    requirePrincipal.mockResolvedValue(ADMIN);
    sendMail.mockResolvedValue({ delivered: true, transport: "smtp" });
    const res = await POST(
      req({ to: "klant@example.nl", subject: "Re: Offerte", text: "Zie bijlage.", inReplyTo: "abc123@mail.example.nl", bijlagen: [{ naam: "offerte.pdf", soort: "application/pdf", base64: Buffer.from("hallo").toString("base64") }] }),
      { params: Promise.resolve({}) },
    );
    expect(res.status).toBe(200);
    const gestuurd = sendMail.mock.calls[0]?.[0] as { inReplyTo?: string; attachments?: { filename: string; contentType: string; content: Buffer }[] };
    expect(gestuurd.inReplyTo).toBe("abc123@mail.example.nl");
    expect(gestuurd.attachments).toHaveLength(1);
    expect(gestuurd.attachments?.[0]?.filename).toBe("offerte.pdf");
    expect(gestuurd.attachments?.[0]?.content.toString("utf8")).toBe("hallo");
  });

  it("weigert meer dan vijf bijlagen, een bestandsnaam met een pad en iets wat geen base64 is", async () => {
    requirePrincipal.mockResolvedValue(ADMIN);
    const b = { naam: "a.txt", base64: "aGFsbG8=" };
    const basis = { to: "klant@example.nl", subject: "Test", text: "Hoi" };
    expect((await POST(req({ ...basis, bijlagen: Array.from({ length: 6 }, () => b) }), { params: Promise.resolve({}) })).status).toBe(422);
    expect((await POST(req({ ...basis, bijlagen: [{ naam: "../geheim.txt", base64: "aGFsbG8=" }] }), { params: Promise.resolve({}) })).status).toBe(422);
    expect((await POST(req({ ...basis, bijlagen: [{ naam: "a.txt", base64: "geen base64!" }] }), { params: Promise.resolve({}) })).status).toBe(422);
    expect(sendMail).not.toHaveBeenCalled();
  });
});
