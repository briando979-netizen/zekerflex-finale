import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  const state = {
    user: {
      id: "u1",
      fullName: "Jan de Vries",
      email: "jan@example.com",
      phone: "+31612345678",
      freelancerProfile: { id: "fp1", companyRegistrationId: "creg1" },
    } as Record<string, unknown> | null,
    profileUpdates: [] as Record<string, unknown>[],
    userUpdates: [] as Record<string, unknown>[],
    cregUpdates: [] as Record<string, unknown>[],
    auditUpdates: [] as Record<string, unknown>[],
    deleted: [] as string[],
    uploadsDeleted: [] as string[],
    audits: [] as Record<string, unknown>[],
    kvWhere: null as unknown,
  };

  const tx = {
    user: {
      update: async ({ data }: { data: Record<string, unknown> }) => {
        state.userUpdates.push(data);
        if (state.user) state.user.email = data.email as string;
        return {};
      },
    },
    freelancerProfile: {
      update: async ({ data }: { data: Record<string, unknown> }) => {
        state.profileUpdates.push(data);
        return {};
      },
      count: async () => 1,
    },
    companyRegistration: {
      update: async ({ data }: { data: Record<string, unknown> }) => {
        state.cregUpdates.push(data);
        return {};
      },
    },
    identityVerification: { deleteMany: async () => { state.deleted.push("kyc"); return { count: 2 }; } },
    deviceFingerprint: { deleteMany: async () => { state.deleted.push("device"); return { count: 1 }; } },
    passwordResetToken: { deleteMany: async () => ({ count: 0 }) },
    passkey: { deleteMany: async ({ where }: { where: { userId: string } }) => { state.deleted.push(`passkey:${where.userId}`); return { count: 2 }; } },
    keyValueStore: {
      // de sleutelhangers van de gebruiker (lib/incheck): geen
      findUnique: async () => null,
      deleteMany: async ({ where }: { where: unknown }) => {
        state.kvWhere = where;
        return { count: 4 };
      },
    },
    webPushSubscription: { deleteMany: async () => { state.deleted.push("push"); return { count: 3 }; } },
    // de onderdrukkingsrij van de sales-pijplijn op het oude adres (lib/mail/bounce-ronde-db.ts zet die bij een harde bounce van een lead)
    salesSuppression: { deleteMany: async ({ where }: { where: { email: string } }) => { state.deleted.push(`suppression:${where.email}`); return { count: 1 }; } },
    certificate: { deleteMany: async () => ({ count: 1 }) },
    complianceDocument: { deleteMany: async () => ({ count: 2 }) },
    workRight: { deleteMany: async () => ({ count: 1 }) },
    analyticsEvent: { deleteMany: async ({ where }: { where: { userId: string } }) => { state.deleted.push(`analytics:${where.userId}`); return { count: 6 }; } },
    engagementEvent: { deleteMany: async ({ where }: { where: { freelancer: { userId: string } } }) => { state.deleted.push(`engagement:${where.freelancer.userId}`); return { count: 5 }; } },
    auditLog: {
      findMany: async () => [
        { id: "a1", summary: "Jan de Vries (jan@example.com) logde in" },
        { id: "a2", summary: "systeemtaak" },
      ],
      update: async ({ data }: { data: Record<string, unknown> }) => {
        state.auditUpdates.push(data);
        return {};
      },
    },
  };

  const prisma = {
    user: {
      findUnique: async () => state.user,
    },
    complianceDocument: { findMany: async () => [{ uploadId: "up1" }] },
    // de ID-foto's van een identiteitscontrole (voorkant, achterkant, selfie)
    identityVerification: {
      findMany: async () => [{ rawPayload: { uploadIds: { front: "up_iv_voor", back: "up_iv_achter", selfie: "up_iv_selfie" } } }, { rawPayload: null }],
    },
    certificate: { findMany: async () => [{ uploadId: "up2" }] },
    // het bewijs voor het recht om te werken (lib/werkrecht)
    workRight: { findMany: async () => [{ uploadId: "up_werkrecht" }] },
    $transaction: async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx),
  };

  return { state, prisma };
});

vi.mock("@/lib/prisma", () => ({ prisma: h.prisma }));
vi.mock("@/lib/storage/local", () => ({
  deleteUpload: async (id: string) => {
    h.state.uploadsDeleted.push(id);
  },
}));
// "Verder op je telefoon": de foto's van een lopende overdracht
vi.mock("@/lib/kyc/overdracht", () => ({ overdrachtUploads: async () => ["up_tel_voor"] }));
// de video-opnames van de ID-controle (lib/kyc/video, 17 dec 2026): hun versleutelde bestanden gaan mee weg
vi.mock("@/lib/kyc/video/opslag", () => ({ videoUploadIdsVan: async () => ["up_video_1", "up_video_2"] }));
vi.mock("@/lib/audit", () => ({
  recordAudit: async (a: Record<string, unknown>) => {
    h.state.audits.push(a);
  },
}));

import { anonymizeUser, scrubSummary } from "@/lib/privacy/anonymize";
import { retentionCutoff, erasableNow, retentionRule } from "@/lib/privacy/retention";

beforeEach(() => {
  h.state.user = {
    id: "u1",
    fullName: "Jan de Vries",
    email: "jan@example.com",
    phone: "+31612345678",
    freelancerProfile: { id: "fp1", companyRegistrationId: "creg1" },
  };
  h.state.profileUpdates.length = 0;
  h.state.userUpdates.length = 0;
  h.state.cregUpdates.length = 0;
  h.state.auditUpdates.length = 0;
  h.state.deleted.length = 0;
  h.state.uploadsDeleted.length = 0;
  h.state.audits.length = 0;
});
afterEach(() => vi.clearAllMocks());

describe("scrubSummary", () => {
  it("redacts every identifier and ignores short/empty ones", () => {
    expect(
      scrubSummary("Jan de Vries (jan@example.com) — id 7", [
        "Jan de Vries",
        "jan@example.com",
        "",
        null,
        "7",
      ]),
    ).toBe("[verwijderd] ([verwijderd]) — id 7");
  });
});

describe("anonymizeUser", () => {
  it("strips identifiers across every erasable model", async () => {
    const report = await anonymizeUser("u1", { actorUserId: "admin1" });

    expect(report.alreadyErased).toBe(false);
    expect(h.state.userUpdates[0]).toMatchObject({
      fullName: "Verwijderde gebruiker",
      email: "verwijderd-u1@verwijderd.zekerflex.invalid",
      phone: null,
      passwordHash: null,
    });
    expect(h.state.profileUpdates[0]).toMatchObject({
      payoutIban: null,
      stripeConnectedAccountId: null,
      homeLatitude: 0,
      homePostalCode: "0000XX",
      kvkNumber: "DELETED-u1",
    });
    expect(h.state.cregUpdates[0]).toMatchObject({ legalName: "[verwijderd]", city: null });
    expect(h.state.deleted).toEqual(expect.arrayContaining(["kyc", "device", "push", "passkey:u1", "engagement:u1", "suppression:jan@example.com"]));
    // passkeys weg: het account blijft geanonimiseerd bestaan, een oud toestel mag er niet meer bij
    expect(report.cleared.passkeys).toBe(2);
    expect(h.state.uploadsDeleted).toEqual(expect.arrayContaining(["up1", "up2", "up_werkrecht"]));
    expect(report.cleared.work_rights).toBe(1);
    // bezoekstatistiek van dit account meteen weg (de verwijderpagina belooft dat via erasableNow)
    expect(report.cleared.bezoekstatistiek).toBe(6);
    // ook alle ID-foto's (achterkant en selfie stonden nergens anders) en die van de telefoon
    expect(h.state.uploadsDeleted).toEqual(expect.arrayContaining(["up_iv_voor", "up_iv_achter", "up_iv_selfie", "up_tel_voor", "up_video_1", "up_video_2"]));

    // personal KV (agenda, trips, 2FA, …) wiped by exact key or key + ":"; fiscal/contracts are not on the list
    expect(report.cleared.personal_settings).toBe(4);
    const kvKeys = JSON.stringify(h.state.kvWhere);
    expect(kvKeys).toContain('"equals":"ritten:u1"');
    expect(kvKeys).toContain('"startsWith":"agenda:u1:"');
    expect(kvKeys).toContain('"equals":"auth-2fa:u1"');
    expect(kvKeys).not.toContain("fiscal:");
    expect(kvKeys).not.toContain("uitzend-contracts:");

    // audit rows scrubbed, not deleted
    expect(h.state.auditUpdates[0]).toMatchObject({
      ipAddress: null,
      userAgent: null,
      summary: "[verwijderd] ([verwijderd]) logde in",
    });

    // statutory-hold categories are reported as retained
    expect(report.retained.map((r) => r.key)).toEqual(
      expect.arrayContaining(["invoices_payments", "timesheets", "model_agreements", "audit_log"]),
    );
    expect(h.state.audits[0]).toMatchObject({ action: "privacy.user.erased" });
  });

  it("is idempotent once the account is erased", async () => {
    h.state.user = {
      id: "u1",
      fullName: "Verwijderde gebruiker",
      email: "verwijderd-u1@verwijderd.zekerflex.invalid",
      phone: null,
      freelancerProfile: null,
    };
    const report = await anonymizeUser("u1");
    expect(report.alreadyErased).toBe(true);
    expect(h.state.userUpdates).toHaveLength(0);
  });
});

describe("retention schedule", () => {
  it("invoices are held for 7 years and block erasure", () => {
    const rule = retentionRule("invoices_payments");
    expect(rule?.days).toBe(7 * 365);
    expect(rule?.blocksErasure).toBe(true);
  });

  it("erasableNow excludes the statutory-hold categories", () => {
    const keys = erasableNow().map((r) => r.key);
    expect(keys).toContain("account");
    expect(keys).toContain("kyc");
    expect(keys).not.toContain("invoices_payments");
    expect(keys).not.toContain("audit_log");
  });

  it("retentionCutoff walks back by the rule's period", () => {
    const now = new Date("2026-09-09T00:00:00Z");
    const cut = retentionCutoff("device_fingerprint", now)!;
    expect(cut.toISOString()).toBe("2026-03-13T00:00:00.000Z"); // -180d
  });
});
