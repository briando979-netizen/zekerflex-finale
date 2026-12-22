import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const kv: Record<string, unknown> = {};
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => kv[k] ?? null,
  kvSet: async (k: string, v: unknown) => void (kv[k] = v),
}));
const featureEnabled = vi.fn(async (..._a: unknown[]) => true);
vi.mock("@/lib/flags", () => ({ featureEnabled: (...a: unknown[]) => featureEnabled(...a) }));
const isMatchEligibleWorker = vi.fn(async (..._a: unknown[]) => false);
vi.mock("@/lib/matching/geschikt", () => ({ isMatchEligibleWorker: (...a: unknown[]) => isMatchEligibleWorker(...a) }));
const payoutEligibility = vi.fn(async (..._a: unknown[]) => ({ ok: true, track: "invoice", reason: null, proef: { over: 2 } }));
vi.mock("@/lib/fiscal/eligibility", () => ({ payoutEligibility: (...a: unknown[]) => payoutEligibility(...a) }));
const blockedUserIdsForTenants = vi.fn(async (..._a: unknown[]) => new Set<string>());
vi.mock("@/lib/employer/relations", () => ({ blockedUserIdsForTenants: (...a: unknown[]) => blockedUserIdsForTenants(...a) }));
const prefsAllowShift = vi.fn((..._a: unknown[]) => true);
vi.mock("@/lib/matching/worker-prefs", () => ({ loadWorkerPrefs: async () => new Map(), prefsAllowShift: (...a: unknown[]) => prefsAllowShift(...a) }));
vi.mock("@/lib/shifts/testklus-db", () => ({ klusKenmerk: (s: unknown) => s, testklusMeldfilter: async () => ({ isTest: () => false, mag: async () => true }) }));
const mailKlusVoorstel = vi.fn(async (..._a: unknown[]) => "verstuurd");
vi.mock("@/lib/notifications/klus-mail", () => ({ mailKlusVoorstel: (...a: unknown[]) => mailKlusVoorstel(...a) }));
vi.mock("@/lib/logger", () => ({ logger: { info: () => undefined, warn: () => undefined } }));

const shiftFindUnique = vi.fn();
const profileFindMany = vi.fn();
vi.mock("@/lib/prisma", () => ({ prisma: { shift: { findUnique: (...a: unknown[]) => shiftFindUnique(...a) }, freelancerProfile: { findMany: (...a: unknown[]) => profileFindMany(...a) } } }));

import { mailKlusInDeBuurt } from "@/lib/notifications/klus-in-de-buurt";
import { BUURT_MAX_ONTVANGERS, BUURT_STRAAL_KM, kiesBuurtOntvangers } from "@/lib/notifications/klus-in-de-buurt-kern";

// Rotterdam centrum
const BRANCH = { latitude: 51.92, longitude: 4.48, tenantId: "t1", tenant: { name: "Café De Haven" } };
function shift(over: Record<string, unknown> = {}) {
  return { id: "s1", title: "Bediening", createdAt: new Date(), startsAt: new Date(Date.now() + 48 * 3_600_000), hourlyRateCents: 1650, status: "OPEN", visibility: "PUBLIC", viaUitzendbureau: false, branch: BRANCH, ...over };
}
const dichtbij = { id: "f-near", userId: "near", vatValid: false, kvkValid: false, country: "NL", homeLatitude: 51.93, homeLongitude: 4.49 };
const ver = { id: "f-far", userId: "far", vatValid: false, kvkValid: false, country: "NL", homeLatitude: 52.2, homeLongitude: 4.9 };

afterEach(() => {
  vi.clearAllMocks();
  for (const k of Object.keys(kv)) delete kv[k];
  featureEnabled.mockResolvedValue(true);
  isMatchEligibleWorker.mockResolvedValue(false);
  payoutEligibility.mockResolvedValue({ ok: true, track: "invoice", reason: null, proef: { over: 2 } });
  blockedUserIdsForTenants.mockResolvedValue(new Set());
  prefsAllowShift.mockReturnValue(true);
  mailKlusVoorstel.mockResolvedValue("verstuurd");
});

describe("kiesBuurtOntvangers (puur)", () => {
  it("de dichtstbijzijnde eerst, binnen de straal, zonder geblokkeerde werkers, hoogstens het maximum", () => {
    const k = [
      { userId: "c", freelancerId: "fc", km: 24 },
      { userId: "a", freelancerId: "fa", km: 2 },
      { userId: "b", freelancerId: "fb", km: 9 },
      { userId: "ver", freelancerId: "fv", km: 26 },
      { userId: "kapot", freelancerId: "fk", km: Number.NaN },
    ];
    expect(kiesBuurtOntvangers(k, new Set(["b"])).map((x) => x.userId)).toEqual(["a", "c"]);
    expect(kiesBuurtOntvangers(k, new Set(), BUURT_STRAAL_KM, 1).map((x) => x.userId)).toEqual(["a"]);
    expect(BUURT_STRAAL_KM).toBe(25);
    expect(BUURT_MAX_ONTVANGERS).toBe(40);
  });
});

describe("mailKlusInDeBuurt", () => {
  it("mailt de werker in de buurt die zelf mag reageren, één keer per klus", async () => {
    shiftFindUnique.mockResolvedValue(shift());
    profileFindMany.mockResolvedValue([dichtbij, ver]);
    expect(await mailKlusInDeBuurt("s1")).toBe(1);
    expect(mailKlusVoorstel).toHaveBeenCalledTimes(1);
    expect(mailKlusVoorstel.mock.calls[0]![0]).toEqual({ freelancerId: "f-near", shiftId: "s1", travelMinutes: null });
    // alleen werkers met een goedgekeurd ID en een bevestigd adres worden opgehaald
    const where = (profileFindMany.mock.calls[0]![0] as { where: { user: Record<string, unknown> } }).where.user;
    expect(where.kycStatus).toBe("VERIFIED");
    expect(where.emailVerifiedAt).toEqual({ not: null });
    // tweede keer voor dezelfde klus: niemand opnieuw
    expect(await mailKlusInDeBuurt("s1")).toBe(0);
    expect(mailKlusVoorstel).toHaveBeenCalledTimes(1);
  });

  it("niet wie al een matching-voorstel krijgt, en niet wie zelf niet mag reageren (uitzendkracht)", async () => {
    shiftFindUnique.mockResolvedValue(shift());
    profileFindMany.mockResolvedValue([dichtbij]);
    isMatchEligibleWorker.mockResolvedValue(true);
    expect(await mailKlusInDeBuurt("s1")).toBe(0);
    isMatchEligibleWorker.mockResolvedValue(false);
    payoutEligibility.mockResolvedValue({ ok: false, track: "payroll", reason: "x" } as never);
    expect(await mailKlusInDeBuurt("s1")).toBe(0);
    expect(mailKlusVoorstel).not.toHaveBeenCalled();
  });

  it("niet bij een geblokkeerde werker of een klus buiten zijn eigen instellingen", async () => {
    shiftFindUnique.mockResolvedValue(shift());
    profileFindMany.mockResolvedValue([dichtbij]);
    blockedUserIdsForTenants.mockResolvedValue(new Set(["near"]));
    expect(await mailKlusInDeBuurt("s1")).toBe(0);
    blockedUserIdsForTenants.mockResolvedValue(new Set());
    prefsAllowShift.mockReturnValue(false);
    expect(await mailKlusInDeBuurt("s1")).toBe(0);
    expect(mailKlusVoorstel).not.toHaveBeenCalled();
  });

  it("niets met de vlag uit, bij een besloten klus, een klus via het uitzendbureau of een klus die al begonnen is", async () => {
    profileFindMany.mockResolvedValue([dichtbij]);
    featureEnabled.mockResolvedValue(false);
    shiftFindUnique.mockResolvedValue(shift());
    expect(await mailKlusInDeBuurt("s1")).toBe(0);
    expect(shiftFindUnique).not.toHaveBeenCalled();
    featureEnabled.mockResolvedValue(true);
    for (const over of [{ visibility: "POOL_ONLY" }, { viaUitzendbureau: true }, { status: "FILLED" }, { startsAt: new Date(Date.now() - 1000) }]) {
      shiftFindUnique.mockResolvedValue(shift(over));
      expect(await mailKlusInDeBuurt("s1"), JSON.stringify(over)).toBe(0);
    }
    expect(mailKlusVoorstel).not.toHaveBeenCalled();
  });

  it("een fout (database weg) geeft 0 en gooit niet: het plaatsen van de klus mag er niet op stuklopen", async () => {
    shiftFindUnique.mockRejectedValue(new Error("db weg"));
    await expect(mailKlusInDeBuurt("s1")).resolves.toBe(0);
  });
});

describe("aansluiting en vlag", () => {
  const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8");
  it("de klus plaatsen roept de mail aan na het antwoord, alleen bij een openbare klus", () => {
    const src = lees("lib/shifts/create.ts");
    expect(src).toContain("runAfter(() => mailKlusInDeBuurt(shift.id));");
    expect(src.indexOf("if (!pool) {")).toBeLessThan(src.indexOf("mailKlusInDeBuurt(shift.id)"));
  });
  it("de vlag bestaat en staat standaard aan; de matching zelf is niet verruimd", () => {
    const vlaggen = lees("lib/flags/index.ts");
    const i = vlaggen.indexOf('key: "klus-in-de-buurt-mail"');
    expect(i).toBeGreaterThan(0);
    expect(vlaggen.slice(i, i + 1400)).toContain("default: true");
    expect(lees("lib/matching/geschikt.ts")).toContain("if (!ZEKERFLEX_UITZENDER) return false;");
  });
});
