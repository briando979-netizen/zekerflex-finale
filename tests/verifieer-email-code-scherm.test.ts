import { beforeEach, describe, expect, it, vi } from "vitest";

// 29 nov 2026 (onderzoek "is ZekerFlex af"): "Stuur de code opnieuw" zette de code op het scherm zodra de mail niet bezorgd
// was, ook bij een echt adres. Wie andermans adres intypte, kon dat adres zo zelf bevestigen precies wanneer de mailserver
// even niet antwoordde. Nu alleen zonder mailserver of bij een testadres (.test/.example/.invalid).

const smtp = vi.hoisted(() => ({ aan: true }));
const stuur = vi.hoisted(() => vi.fn());
const gebruiker = vi.hoisted(() => ({ email: "jan@voorbeeldbedrijf.nl" }));

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getPrincipal: async () => ({ userId: "u1" }) }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: async () => ({ email: gebruiker.email, fullName: "Jan", emailVerifiedAt: null }) } },
}));
vi.mock("@/lib/auth/email-verify", () => ({ sendVerificationEmail: stuur, confirmVerificationCode: vi.fn() }));
vi.mock("@/lib/mail", () => ({ smtpConfigured: () => smtp.aan }));
vi.mock("@/lib/mail/store", () => ({ revokeTokensFor: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ fixedWindow: vi.fn(), privateRateLimitIdentifier: vi.fn() }));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn() }));

import { resendVerificationAction } from "@/app/verifieer-email/actions";

const nietBezorgd = { sent: true, delivered: false, transport: "smtp", code: "123456", link: "https://zekerflex.com/verifieer?t=x" };

describe("verificatiecode op het scherm", () => {
  beforeEach(() => {
    smtp.aan = true;
    gebruiker.email = "jan@voorbeeldbedrijf.nl";
    stuur.mockReset();
  });

  it("een echt adres krijgt de code nooit op het scherm, ook niet als de mail niet aankwam", async () => {
    stuur.mockResolvedValue(nietBezorgd);
    const r = await resendVerificationAction();
    expect(r.code).toBeNull();
    expect(r.link).toBeNull();
    expect(r.message).toContain("kwam nu niet aan");
  });

  it("een bezorgde mail zet niets op het scherm", async () => {
    stuur.mockResolvedValue({ ...nietBezorgd, delivered: true });
    const r = await resendVerificationAction();
    expect(r.code).toBeNull();
    expect(r.message).toContain("Nieuwe code verstuurd");
  });

  it("een testadres (gaat nooit naar de mailserver) ziet de code wel", async () => {
    gebruiker.email = "proef@zekerflex.test";
    stuur.mockResolvedValue(nietBezorgd);
    const r = await resendVerificationAction();
    expect(r.code).toBe("123456");
  });

  it("zonder mailserver staat de code er ook, anders kan niemand bevestigen", async () => {
    smtp.aan = false;
    stuur.mockResolvedValue({ ...nietBezorgd, transport: "local" });
    const r = await resendVerificationAction();
    expect(r.code).toBe("123456");
  });
});
