import { afterEach, describe, expect, it, vi } from "vitest";

// 26 dec 2026 (eigenaar, na een inbraakcheck): bij inloggen, beveiliging, beheer en ID-controle legt het logboek vanzelf het
// IP-adres en de browser vast (lib/audit.ts, AUDIT_MET_HERKOMST). Bij andere soorten niet, een meegegeven waarde wint, en
// buiten een verzoek (cron, script) blijft het leeg zonder dat het schrijven faalt. Na 90 dagen gaat het weer weg
// (lib/privacy/retention.ts, tests/privacy-sweep.test.ts).

const h = vi.hoisted(() => ({
  aangemaakt: [] as Record<string, unknown>[],
  kop: null as Record<string, string> | null,
}));

vi.mock("next/headers", () => ({
  headers: async () => {
    if (!h.kop) throw new Error("`headers` was called outside a request scope");
    return new Headers(h.kop);
  },
}));
vi.mock("@/lib/prisma", () => {
  const tx = {
    $executeRaw: async () => 0,
    auditLog: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        h.aangemaakt.push(data);
        return { id: "a1", seq: 1 };
      },
      findFirst: async () => null,
      update: async () => ({}),
    },
  };
  return { prisma: { $transaction: async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx) } };
});

import { AUDIT_MET_HERKOMST, recordAudit } from "@/lib/audit";
import { retentionRule } from "@/lib/privacy/retention";

afterEach(() => {
  h.aangemaakt.length = 0;
  h.kop = null;
});

const laatste = () => h.aangemaakt.at(-1) ?? {};

describe("herkomst in het logboek", () => {
  it("een inlog krijgt het IP-adres (eerste hop van x-forwarded-for) en de browser", async () => {
    h.kop = { "x-forwarded-for": "203.0.113.7, 172.20.0.1", "user-agent": "Mozilla/5.0 (iPhone)" };
    await recordAudit({ category: "AUTH", action: "auth.login.succeeded", summary: "Inloggen geslaagd" });
    expect(laatste()).toMatchObject({ ipAddress: "203.0.113.7", userAgent: "Mozilla/5.0 (iPhone)" });
  });

  it("ook bij beveiliging, beheer en ID-controle; niet bij gewone handelingen", async () => {
    expect([...AUDIT_MET_HERKOMST].sort()).toEqual(["ADMIN", "AUTH", "KYC", "SECURITY"]);
    h.kop = { "x-forwarded-for": "203.0.113.7", "user-agent": "UA" };
    await recordAudit({ category: "KYC", action: "kyc.admin_approved", summary: "Goedgekeurd" });
    expect(laatste()).toMatchObject({ ipAddress: "203.0.113.7" });
    await recordAudit({ category: "TIMESHEET", action: "timesheet.approved", summary: "Uren goedgekeurd" });
    expect(laatste()).toMatchObject({ ipAddress: null, userAgent: null });
  });

  it("een meegegeven adres wint", async () => {
    h.kop = { "x-forwarded-for": "203.0.113.7" };
    await recordAudit({ category: "AUTH", action: "auth.login.failed", summary: "Mislukt", ipAddress: "198.51.100.1" });
    expect(laatste()).toMatchObject({ ipAddress: "198.51.100.1" });
  });

  it("buiten een verzoek (cron, script) blijft het leeg en wordt de regel toch geschreven", async () => {
    await recordAudit({ category: "SECURITY", action: "privacy.retention.swept", summary: "Opgeschoond" });
    expect(h.aangemaakt).toHaveLength(1);
    expect(laatste()).toMatchObject({ ipAddress: null, userAgent: null });
  });

  it("de bewaartermijn is 90 dagen, en alleen die twee velden gaan weg", () => {
    expect(retentionRule("inlog_herkomst")).toMatchObject({ days: 90, onExpiry: "anonymise", blocksErasure: false });
  });
});
