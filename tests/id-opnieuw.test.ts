import { afterEach, describe, expect, it, vi } from "vitest";
import type { Principal } from "@/lib/auth";

// "Opnieuw automatisch beoordelen" (16 dec 2026): de wachtende eigen ID-controles nog eens langs de regels van nu halen, met een
// droge proef, alleen goedkeuren (nooit afwijzen), een aantekening in de controle en een vastlegging via recordAudit.

// sinds 21 nov staat het recht om te werken uit in de code; deze test bewaakt het gedrag als het weer aan gaat
vi.mock("@/lib/werkrecht/aan", () => ({ WERKRECHT_AAN: true }));

const requirePrincipal = vi.fn();
vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return { ...actual, requirePrincipal: () => requirePrincipal() };
});

const ivFindMany = vi.fn();
const ivUpdate = vi.fn();
const userUpdate = vi.fn();
const complianceUpdateMany = vi.fn();
const txn = vi.fn(async (fn: (tx: unknown) => unknown) =>
  fn({
    identityVerification: { update: (...a: unknown[]) => ivUpdate(...a) },
    user: { update: (...a: unknown[]) => userUpdate(...a) },
    complianceDocument: { updateMany: (...a: unknown[]) => complianceUpdateMany(...a), deleteMany: vi.fn(), create: vi.fn() },
  }),
);
vi.mock("@/lib/prisma", () => ({
  prisma: { identityVerification: { findMany: (...a: unknown[]) => ivFindMany(...a) }, $transaction: (fn: (tx: unknown) => unknown) => txn(fn) },
}));

const recordAudit = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/audit", () => ({ recordAudit: (...a: unknown[]) => recordAudit(...a) }));

const featureEnabled = vi.fn().mockResolvedValue(true);
vi.mock("@/lib/flags", () => ({ featureEnabled: (...a: unknown[]) => featureEnabled(...a) }));

const meldIdGeverifieerd = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/onboarding/id-geverifieerd", () => ({ meldIdGeverifieerd: (...a: unknown[]) => meldIdGeverifieerd(...a) }));
vi.mock("@/lib/run-after", () => ({ runAfter: (fn: () => unknown) => void fn() }));

import { beoordeelOpnieuw, isWachtendeEigenControle, type OpnieuwContext } from "@/lib/onboarding/id-opnieuw";
import { opnieuwBeoordelen } from "@/lib/onboarding/id-opnieuw-server";
import { POST } from "@/app/api/admin/id-controles/opnieuw/route";

const NU = new Date("2026-12-17T10:00:00+01:00");
const CTX: OpnieuwContext = {
  documentType: "ID_CARD",
  accountNaam: "Aref Soleymani",
  verlooptOp: new Date("2030-01-01T00:00:00Z"),
  gezichtAutomatischAan: true,
  gezichtTwijfelbandAan: true,
  nu: NU,
};

/** wat lib/onboarding/verify.ts bewaart bij een controle die naar een mens ging: gezicht in de twijfelband, naam met een leesfout */
function payload(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    outcome: "in_review",
    ai: { verdict: "needs_review", confidence: 0, reasons: [], summary: "" },
    gezicht: { oordeel: "twijfel", score: 0.39, technisch: false, automatisch: false, beweging: { oordeel: "ok", verschil: 0.3 }, reeks: { beelden: 30, tussenstanden: 3, ms: 1500, draai: 0.3 } },
    vision: { available: false, document: null, face: null, model: null },
    checks: [
      { label: "Naam komt overeen", ok: true, detail: "Naam op document komt overeen met je account" },
      { label: "Documentnummer", ok: true, detail: "Formaat correct" },
      { label: "Geldigheid document", ok: true, detail: "Geldig tot 1-1-2030" },
      { label: "Naam op het document komt overeen met je account", ok: true, detail: "Naam op document komt overeen, op een kleine leesfout na" },
    ],
    mrz: { geldig: true, volledig: true, soort: "ID_CARD", verlopen: false, vervaldatum: "2030-01-01", nummerKlopt: true, naamKlopt: true, naamLeesmarge: true },
    werkrecht: "vrij",
    leeftijd: "volwassen",
    dubbelDocument: false,
    viaTweedeToestel: false,
    nietAutomatisch: ["het gezicht lijkt 39% op de pasfoto (zeker vanaf 42%)"],
    document: { naam: "AREF BSOLEYMANI", uitDeCode: true, nummerEind: "014" },
    uploadIds: { front: "up_1", back: "up_2", selfie: "up_3" },
    ...over,
  };
}

describe("beoordeelOpnieuw (puur)", () => {
  it("de melding van de eigenaar: gezicht 39% in de band en een leesfout in de naam, alles anders klopt: goedkeuren", () => {
    expect(beoordeelOpnieuw(payload(), CTX)).toEqual({ besluit: "goedkeuren", versoepeling: { gezichtTwijfelband: true, naamLeesmarge: true, chipZelfdeDocument: false } });
  });

  it("een naam die de controle zelf niet liet gelden (echt andere naam) blijft een mens, ook met de vlag aan", () => {
    const p = payload({ mrz: { geldig: true, volledig: true, soort: "ID_CARD", verlopen: false, nummerKlopt: true, naamKlopt: false } });
    expect(beoordeelOpnieuw(p, CTX)).toEqual({ besluit: "blijft", redenen: ["de naam op het document wijkt af van de accountnaam"] });
  });

  it("een naam zonder leesmarge geeft in het bewijs geen leesmarge door", () => {
    const p = payload({ mrz: { geldig: true, volledig: true, soort: "ID_CARD", verlopen: false, nummerKlopt: true, naamKlopt: true } });
    expect(beoordeelOpnieuw(p, CTX)).toEqual({ besluit: "goedkeuren", versoepeling: { gezichtTwijfelband: true, naamLeesmarge: false, chipZelfdeDocument: false } });
  });

  describe("een echte chip van hetzelfde document (25 dec 2026)", () => {
    const MRZ_LEESFOUT = { geldig: true, volledig: true, soort: "ID_CARD", verlopen: false, nummerKlopt: true, naamKlopt: false };
    const CHIP = { echt: true, hashesOk: true, handtekeningOk: true, ketenOk: true, geldigOk: true, land: "NL", nummerKlopt: true, naamKlopt: true, andersDanFoto: true, elders: false };
    const zeker = { gezicht: { oordeel: "zelfde", score: 0.6, beweging: { oordeel: "ok" }, reeks: { beelden: 30 } } };

    it("de OCR las de naam in de code verkeerd, de chip geeft de naam van het account: goedkeuren, en 'ander document' vervalt", () => {
      const p = payload({ ...zeker, mrz: MRZ_LEESFOUT, chip: CHIP });
      expect(beoordeelOpnieuw(p, CTX)).toEqual({ besluit: "goedkeuren", versoepeling: { gezichtTwijfelband: false, naamLeesmarge: false, chipZelfdeDocument: true } });
    });

    it("een chip die niet echt is, een ander nummer heeft of een andere naam geeft, gaat niet voor de code: blijft een mens", () => {
      for (const chip of [{ ...CHIP, echt: false, ketenOk: null }, { ...CHIP, nummerKlopt: false }, { ...CHIP, naamKlopt: false }]) {
        const u = beoordeelOpnieuw(payload({ ...zeker, mrz: MRZ_LEESFOUT, chip }), CTX);
        expect(u).toMatchObject({ besluit: "blijft" });
        expect(u.besluit === "blijft" ? u.redenen : []).toContain("de naam op het document wijkt af van de accountnaam");
      }
      // en het nummer in de code moet ook het opgegeven nummer zijn
      const nummerAnders = beoordeelOpnieuw(payload({ ...zeker, mrz: { ...MRZ_LEESFOUT, nummerKlopt: false }, chip: CHIP }), CTX);
      expect(nummerAnders).toMatchObject({ besluit: "blijft" });
    });

    it("met een kloppende naam en alleen 'hoort bij een ander document' (leesfout bij de vergelijking) vervalt die melding", () => {
      const p = payload({ ...zeker, mrz: { ...MRZ_LEESFOUT, naamKlopt: true }, chip: CHIP });
      expect(beoordeelOpnieuw(p, CTX)).toEqual({ besluit: "goedkeuren", versoepeling: { gezichtTwijfelband: false, naamLeesmarge: false, chipZelfdeDocument: true } });
    });
  });

  it("de band met de vlag uit, of onder 36,3%: blijft een mens", () => {
    expect(beoordeelOpnieuw(payload(), { ...CTX, gezichtTwijfelbandAan: false })).toMatchObject({ besluit: "blijft" });
    const laag = payload({ gezicht: { oordeel: "anders", score: 0.3, beweging: { oordeel: "ok" }, reeks: { beelden: 30 } } });
    const u = beoordeelOpnieuw(laag, CTX);
    expect(u).toEqual({ besluit: "blijft", redenen: ["het gezicht lijkt 30% op de pasfoto (zeker vanaf 42%)"] });
  });

  it("elk ander probleem houdt het tegen: live beelden, hoofddraai, dubbel document, tweede toestel, leeftijd, geboortedatum, verlopen", () => {
    const gez = (extra: Record<string, unknown>) => ({ ...(payload().gezicht as Record<string, unknown>), ...extra });
    expect(beoordeelOpnieuw(payload({ gezicht: gez({ reeks: { beelden: 3 } }) }), CTX).besluit).toBe("blijft");
    expect(beoordeelOpnieuw(payload({ gezicht: { ...gez({}), beweging: { oordeel: "niet-gedraaid" } } }), CTX).besluit).toBe("blijft");
    expect(beoordeelOpnieuw(payload({ dubbelDocument: true }), CTX).besluit).toBe("blijft");
    expect(beoordeelOpnieuw(payload({ viaTweedeToestel: true }), CTX).besluit).toBe("blijft");
    expect(beoordeelOpnieuw(payload({ leeftijd: "minderjarig" }), CTX).besluit).toBe("blijft");
    const gebdat = payload();
    (gebdat.checks as unknown[]).push({ label: "Geboortedatum", ok: false, detail: "anders" });
    expect(beoordeelOpnieuw(gebdat, CTX).besluit).toBe("blijft");
    const geweigerd = payload();
    (geweigerd.checks as unknown[]).push({ label: "Geen 'dit is niet mijn account' op een telefoon", ok: false, detail: "1x" });
    expect(beoordeelOpnieuw(geweigerd, CTX).besluit).toBe("blijft");
    // verlopen sinds de controle
    const verlopen = beoordeelOpnieuw(payload(), { ...CTX, verlooptOp: new Date("2026-12-01T00:00:00Z") });
    expect(verlopen).toEqual({ besluit: "blijft", redenen: ["het document is verlopen of de datum is ongeldig"] });
  });

  it("een document dat bij de eerste controle al niet klopte (nummerformaat, code niet gelezen) blijft een mens", () => {
    const mrzNiet = payload({ mrz: { geldig: false, volledig: false, naamKlopt: false, nummerKlopt: false } });
    const u = beoordeelOpnieuw(mrzNiet, CTX);
    expect(u).toMatchObject({ besluit: "blijft" });
    expect(u.besluit === "blijft" && u.redenen).toContain("de code onderop het document (MRZ) is niet zeker gelezen");
    const formaat = payload();
    (formaat.checks as { label: string; ok: boolean }[])[1]!.ok = false;
    expect(beoordeelOpnieuw(formaat, CTX).besluit).toBe("blijft");
  });

  it("een rijbewijs gaat nooit door de automaat", () => {
    expect(beoordeelOpnieuw(payload(), { ...CTX, documentType: "DRIVERS_LICENSE" }).besluit).toBe("blijft");
  });

  it("de tekst-AI: een uitdrukkelijke afkeuring houdt het tegen, twijfel niet", () => {
    expect(beoordeelOpnieuw(payload({ ai: { verdict: "rejected", confidence: 0.9, reasons: [] } }), CTX).besluit).toBe("blijft");
    expect(beoordeelOpnieuw(payload({ ai: { verdict: "needs_review", confidence: 0.4, reasons: ["KVK-status is onbekend"] } }), CTX).besluit).toBe("goedkeuren");
  });

  it("een zeker gezicht met alleen een leesfout in de naam gaat ook door, zonder de twijfelband", () => {
    const zeker = payload({ gezicht: { oordeel: "zelfde", score: 0.6, beweging: { oordeel: "ok" }, reeks: { beelden: 30 } } });
    expect(beoordeelOpnieuw(zeker, { ...CTX, gezichtTwijfelbandAan: false })).toEqual({ besluit: "goedkeuren", versoepeling: { gezichtTwijfelband: false, naamLeesmarge: true, chipZelfdeDocument: false } });
  });

  it("te weinig bewaard (oudere controle, geen gezicht of geen controles): overslaan, nooit raden", () => {
    expect(beoordeelOpnieuw({}, CTX)).toEqual({ besluit: "overslaan", reden: "te weinig bewaard (oudere controle)" });
    expect(beoordeelOpnieuw(null, CTX).besluit).toBe("overslaan");
    expect(beoordeelOpnieuw("rommel", CTX).besluit).toBe("overslaan");
    expect(beoordeelOpnieuw(payload({ gezicht: undefined }), CTX).besluit).toBe("overslaan");
    expect(beoordeelOpnieuw(payload(), { ...CTX, documentType: null }).besluit).toBe("overslaan");
  });

  it("alleen een wachtende eigen controle komt in aanmerking", () => {
    expect(isWachtendeEigenControle("AI_LOCAL", "in_review", "PENDING")).toBe(true);
    expect(isWachtendeEigenControle("AI_LOCAL", "in_review", "VERIFIED")).toBe(false);
    expect(isWachtendeEigenControle("AI_LOCAL", "rejected", "REJECTED")).toBe(false);
    expect(isWachtendeEigenControle("STRIPE_IDENTITY", "in_review", "PENDING")).toBe(false);
  });
});

function rij(userId: string, raw: unknown, over: Record<string, unknown> = {}) {
  return { id: `c_${userId}`, userId, documentType: "ID_CARD", expiresAt: new Date("2030-01-01T00:00:00Z"), rawPayload: raw, createdAt: new Date("2026-12-10T10:00:00Z"), user: { fullName: "Aref Soleymani" }, ...over };
}

afterEach(() => {
  vi.clearAllMocks();
  featureEnabled.mockResolvedValue(true);
});

describe("opnieuwBeoordelen (database-kant)", () => {
  it("een droge proef verandert niets: geen update, geen audit, geen melding, maar wel de aantallen", async () => {
    ivFindMany.mockResolvedValue([rij("u1", payload()), rij("u2", payload({ dubbelDocument: true })), rij("u3", {})]);
    const r = await opnieuwBeoordelen({ droog: true, actorUserId: "admin1", actorEmail: "a@b.test", nu: NU });
    expect(r).toMatchObject({ droog: true, gekeken: 3, goedgekeurd: 1, blijft: 1, overgeslagen: 1 });
    expect(r.regels.map((x) => [x.userId, x.besluit])).toEqual([["u1", "goedkeuren"], ["u2", "blijft"], ["u3", "overslaan"]]);
    expect(r.regels[0]?.via).toEqual(["gezicht in de twijfelband", "kleine leesfout in de naam van de code"]);
    expect(r.perReden).toEqual({ "dit document is al bij een ander account gebruikt": 1 });
    expect(txn).not.toHaveBeenCalled();
    expect(ivUpdate).not.toHaveBeenCalled();
    expect(recordAudit).not.toHaveBeenCalled();
    expect(meldIdGeverifieerd).not.toHaveBeenCalled();
  });

  it("echt uitvoeren keurt alleen goed wat aan alle regels voldoet, met aantekening, audit en melding aan de werker", async () => {
    ivFindMany.mockResolvedValue([rij("u1", payload()), rij("u2", payload({ viaTweedeToestel: true }))]);
    const r = await opnieuwBeoordelen({ droog: false, actorUserId: "admin1", actorEmail: "beheer@zekerflex.test", nu: NU });
    expect(r).toMatchObject({ droog: false, goedgekeurd: 1, blijft: 1 });
    expect(txn).toHaveBeenCalledTimes(1);
    const upd = ivUpdate.mock.calls[0]![0] as { where: { id: string }; data: { status: string; verifiedAt: Date; rawPayload: Record<string, unknown> } };
    expect(upd.where).toEqual({ id: "c_u1" });
    expect(upd.data.status).toBe("VERIFIED");
    expect(upd.data.rawPayload).toMatchObject({
      nietAutomatisch: [],
      herbeoordeeld: { op: NU.toISOString(), door: "admin1", via: ["gezicht in de twijfelband", "kleine leesfout in de naam van de code"] },
      gezicht: { automatisch: true, inTwijfelband: true },
      mrz: { naamKlopt: true, naamLeesmarge: true },
    });
    // wat er bij de controle stond blijft staan (foto's, controles)
    expect(upd.data.rawPayload.uploadIds).toEqual({ front: "up_1", back: "up_2", selfie: "up_3" });
    expect(userUpdate).toHaveBeenCalledWith({ where: { id: "u1" }, data: { kycStatus: "VERIFIED" } });
    expect(meldIdGeverifieerd).toHaveBeenCalledWith("u1");
    expect(meldIdGeverifieerd).not.toHaveBeenCalledWith("u2");
    // vastgelegd: per goedgekeurde controle en één keer voor de ronde, met de uitvoerder
    const acties = recordAudit.mock.calls.map((c) => (c[0] as { action: string }).action);
    expect(acties).toEqual(["kyc.auto_herbeoordeeld", "kyc.opnieuw_beoordelen_ronde"]);
    expect(recordAudit.mock.calls[0]![0]).toMatchObject({ category: "KYC", actorUserId: "admin1", targetType: "user", targetId: "u1" });
    expect(recordAudit.mock.calls[1]![0]).toMatchObject({ metadata: { gekeken: 2, goedgekeurd: 1, blijft: 1, overgeslagen: 0 } });
  });

  it("goedgekeurd via de echte chip: de naam klopt dan volgens de chip en de chip hoort niet meer bij 'een ander document'", async () => {
    const chip = { echt: true, nummerKlopt: true, naamKlopt: true, andersDanFoto: true, elders: false, sodHash: "zegel" };
    const raw = payload({
      gezicht: { oordeel: "zelfde", score: 0.6, beweging: { oordeel: "ok" }, reeks: { beelden: 30 } },
      mrz: { geldig: true, volledig: true, soort: "ID_CARD", verlopen: false, nummerKlopt: true, naamKlopt: false },
      chip,
    });
    ivFindMany.mockResolvedValue([rij("u1", raw)]);
    const r = await opnieuwBeoordelen({ droog: false, actorUserId: "admin1", actorEmail: "beheer@zekerflex.test", nu: NU });
    expect(r).toMatchObject({ goedgekeurd: 1 });
    expect(r.regels[0]?.via).toEqual(["naam van de echte chip van hetzelfde document (de code op de foto had een leesfout)"]);
    const upd = ivUpdate.mock.calls[0]![0] as { data: { rawPayload: Record<string, unknown> } };
    expect(upd.data.rawPayload).toMatchObject({ mrz: { naamKlopt: true, naamViaChip: true }, chip: { ...chip, andersDanFoto: false } });
  });

  it("alleen de nieuwste wachtende controle per gebruiker telt", async () => {
    ivFindMany.mockResolvedValue([rij("u1", payload()), { ...rij("u1", payload({ dubbelDocument: true })), id: "c_oud" }]);
    const r = await opnieuwBeoordelen({ droog: true, actorUserId: "admin1", actorEmail: "a@b.test", nu: NU });
    expect(r.gekeken).toBe(1);
    expect(r.regels[0]?.checkId).toBe("c_u1");
  });

  it("zoekt alleen wachtende eigen controles van accounts die nog wachten, of van één gebruiker", async () => {
    ivFindMany.mockResolvedValue([]);
    await opnieuwBeoordelen({ droog: true, actorUserId: "admin1", actorEmail: "a@b.test", nu: NU });
    expect(ivFindMany.mock.calls[0]![0]).toMatchObject({ where: { provider: "AI_LOCAL", decisionStatus: "in_review", status: "PENDING", user: { kycStatus: "PENDING" } }, take: 200 });
    expect((ivFindMany.mock.calls[0]![0] as { where: Record<string, unknown> }).where).not.toHaveProperty("userId");
    await opnieuwBeoordelen({ droog: true, userId: "u9", actorUserId: "admin1", actorEmail: "a@b.test", nu: NU });
    expect(ivFindMany.mock.calls[1]![0]).toMatchObject({ where: { userId: "u9" } });
  });

  it("het rapport bevat nooit namen of e-mailadressen, alleen id's, aantallen en redenen", async () => {
    ivFindMany.mockResolvedValue([rij("u1", payload()), rij("u2", payload({ dubbelDocument: true }))]);
    const r = await opnieuwBeoordelen({ droog: true, actorUserId: "admin1", actorEmail: "beheer@zekerflex.test", nu: NU });
    const tekst = JSON.stringify(r);
    expect(tekst).not.toMatch(/Soleymani|SOLEYMANI|AREF|beheer@zekerflex\.test/);
  });

  it("zijn de vlaggen uit, dan blijft alles wachten (de regels van nu)", async () => {
    featureEnabled.mockResolvedValue(false);
    ivFindMany.mockResolvedValue([rij("u1", payload())]);
    const r = await opnieuwBeoordelen({ droog: true, actorUserId: "admin1", actorEmail: "a@b.test", nu: NU });
    expect(r).toMatchObject({ goedgekeurd: 0, blijft: 1 });
  });
});

function admin(): Principal {
  return {
    userId: "admin1",
    email: "info@zekerflex.test",
    fullName: "Admin",
    emailVerifiedAt: new Date(),
    grants: [{ role: "PLATFORM_ADMIN", organizationId: "org_platform", locationIds: [] }],
    memberships: [],
    managedBranchIds: [],
  } as Principal;
}

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/admin/id-controles/opnieuw", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), { params: Promise.resolve({}) });

describe("POST /api/admin/id-controles/opnieuw", () => {
  it("zonder bericht is het een droge proef: er verandert niets", async () => {
    requirePrincipal.mockResolvedValue(admin());
    ivFindMany.mockResolvedValue([rij("u1", payload())]);
    const res = await post({});
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ droog: true, goedgekeurd: 1 });
    expect(txn).not.toHaveBeenCalled();
    expect(recordAudit).not.toHaveBeenCalled();
  });

  it("met droog: false voert hij uit, met het account van de beheerder in de audit", async () => {
    requirePrincipal.mockResolvedValue(admin());
    ivFindMany.mockResolvedValue([rij("u1", payload())]);
    const res = await post({ droog: false });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ droog: false, goedgekeurd: 1 });
    expect(recordAudit.mock.calls[0]![0]).toMatchObject({ actorUserId: "admin1" });
  });

  it("alleen voor platformbeheerders", async () => {
    requirePrincipal.mockResolvedValue({ ...admin(), grants: [{ role: "HQ_ADMIN", organizationId: "org_1", locationIds: [] }] });
    const res = await post({ droog: false });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(txn).not.toHaveBeenCalled();
    expect(ivFindMany).not.toHaveBeenCalled();
  });
});
