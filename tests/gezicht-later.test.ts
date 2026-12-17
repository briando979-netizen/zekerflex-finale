import { beforeEach, describe, expect, it, vi } from "vitest";

// De gezichtscontrole straks vanzelf opnieuw (lib/onboarding/gezicht-later.ts, 17 dec 2026): een controle waarvan de gezichtscontrole
// niet kon draaien (uitrol, geheugen) wordt op de bewaarde foto's opnieuw gemeten en daarna opnieuw beoordeeld.

const m = vi.hoisted(() => ({
  findMany: vi.fn(),
  update: vi.fn(),
  vlaggen: new Map<string, boolean>(),
  readUpload: vi.fn(),
  gezichtControle: vi.fn(),
  opnieuwBeoordelen: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { identityVerification: { findMany: m.findMany, update: m.update } } }));
vi.mock("@/lib/logger", () => ({ logger: { warn: () => undefined, info: () => undefined, error: () => undefined } }));
vi.mock("@/lib/flags", () => ({ featureEnabled: async (k: string) => m.vlaggen.get(k) ?? false }));
vi.mock("@/lib/storage/local", () => ({ readUpload: m.readUpload }));
vi.mock("@/lib/kyc/gezicht/controle", () => ({ gezichtControle: m.gezichtControle }));
vi.mock("@/lib/onboarding/id-opnieuw-server", () => ({ opnieuwBeoordelen: m.opnieuwBeoordelen }));

import {
  LATER_MAX_PER_RONDE,
  LATER_MAX_POGINGEN,
  LATER_MAX_UREN,
  herhaalGezichtControles,
  wachtOpGezichtLater,
  werkControlesBij,
  werkGezichtBij,
} from "@/lib/onboarding/gezicht-later";

const NU = new Date("2026-12-17T00:30:00.000Z");
const UUR = 3_600_000;
const eerder = (uren: number) => new Date(NU.getTime() - uren * UUR);

const STORING = { oordeel: "onbruikbaar", score: null, technisch: true, automatisch: false, ms: 5, grijs: true, beweging: { oordeel: "niet-beoordeeld", verschil: null }, reeks: { beelden: 33, tussenstanden: 4, ms: 3000, draai: 0.3 } };
const payload = (over: Record<string, unknown> = {}) => ({
  uploadIds: { front: "up-voor", back: "up-achter", selfie: "up-selfie", selfie2: "up-selfie2" },
  gezicht: STORING,
  checks: [
    { label: "Gezicht komt overeen met de pasfoto op het document (gezichtscontrole)", ok: false, detail: "De automatische gezichtscontrole was even niet beschikbaar." },
    { label: "Hoofd gedraaid op de tweede selfie (bewegingscontrole)", ok: false, detail: "niet beoordeeld" },
    { label: "Naam komt overeen", ok: true, detail: "ok" },
  ],
  nietAutomatisch: ["de gezichtscontrole kon niet draaien"],
  ...over,
});
const rij = (id: string, raw: unknown, aangemaakt = eerder(1)) => ({ id, userId: `u-${id}`, createdAt: aangemaakt, rawPayload: raw });

const UITSLAG_GOED = {
  beschikbaar: true,
  oordeel: "zelfde",
  score: 0.5321,
  reden: "Het gezicht op de selfie komt overeen met de pasfoto op het document.",
  technisch: false,
  ms: 640,
  verbeterd: true,
  scoreBasis: 0.4,
  scoreTweedeSelfie: 0.47,
  beweging: { oordeel: "ok", verschil: 0.31, reden: "Het hoofd draaide echt." },
};

beforeEach(() => {
  vi.clearAllMocks();
  m.vlaggen.clear();
  m.vlaggen.set("id-gezicht-automatisch", true);
  m.vlaggen.set("id-gezicht-verbeterd", true);
  m.readUpload.mockImplementation(async (id: string) => ({ bytes: Buffer.from(id), filename: `${id}.jpg`, mimeType: "image/jpeg" }));
  m.findMany.mockResolvedValue([]);
  m.update.mockResolvedValue({});
  m.opnieuwBeoordelen.mockResolvedValue({ droog: false, gekeken: 1, goedgekeurd: 0, blijft: 1, overgeslagen: 0, perReden: {}, regels: [] });
});

describe("wachtOpGezichtLater: wie komt in aanmerking", () => {
  it("een controle waarvan de gezichtscontrole niet kon draaien, binnen twee dagen en met pogingen over", () => {
    expect(wachtOpGezichtLater(payload(), eerder(1), NU)).toBe(true);
    expect(wachtOpGezichtLater(payload({ gezichtLater: { pogingen: LATER_MAX_POGINGEN - 1 } }), eerder(1), NU)).toBe(true);
  });

  it("niet bij een gewone uitslag, ook niet bij een gezicht dat echt niet leek", () => {
    expect(wachtOpGezichtLater(payload({ gezicht: { ...STORING, technisch: false, oordeel: "anders", score: 0.2 } }), eerder(1), NU)).toBe(false);
    expect(wachtOpGezichtLater(payload({ gezicht: { ...STORING, technisch: false, oordeel: "onbruikbaar", probleem: "selfie" } }), eerder(1), NU)).toBe(false);
    expect(wachtOpGezichtLater({}, eerder(1), NU)).toBe(false);
    expect(wachtOpGezichtLater(null, eerder(1), NU)).toBe(false);
  });

  it("niet meer na drie pogingen of na twee dagen", () => {
    expect(wachtOpGezichtLater(payload({ gezichtLater: { pogingen: LATER_MAX_POGINGEN } }), eerder(1), NU)).toBe(false);
    expect(wachtOpGezichtLater(payload(), eerder(LATER_MAX_UREN + 1), NU)).toBe(false);
  });
});

describe("werkGezichtBij en werkControlesBij: de bewaarde uitslag krijgt de nieuwe meting", () => {
  it("vervangt het gezicht, houdt de live reeks (alleen getallen) en bewaart geen kenmerken of foto's", () => {
    const g = werkGezichtBij(STORING, UITSLAG_GOED as never);
    expect(g).toMatchObject({ oordeel: "zelfde", score: 0.5321, technisch: false, automatisch: false, verbeterd: true, scoreBasis: 0.4, scoreTweedeSelfie: 0.47, grijs: true, beweging: { oordeel: "ok", verschil: 0.31 } });
    expect(g.reeks).toEqual(STORING.reeks);
    expect(JSON.stringify(g)).not.toMatch(/vector|kenmerk|bytes/);
  });

  it("de regels van de controle krijgen de echte uitslag, de andere regels blijven", () => {
    const regels = werkControlesBij(payload().checks, UITSLAG_GOED as never) as { label: string; ok: boolean; detail: string }[];
    expect(regels.find((r) => r.label.startsWith("Gezicht komt overeen"))).toMatchObject({ ok: true, detail: UITSLAG_GOED.reden });
    expect(regels.find((r) => r.label.startsWith("Hoofd gedraaid"))).toMatchObject({ ok: true });
    expect(regels.find((r) => r.label === "Naam komt overeen")).toMatchObject({ ok: true, detail: "ok" });
    // de score komt er als eigen regel bij (de storing had er geen)
    expect(regels.find((r) => r.label === "Gezichtsgelijkenis (score)")?.detail).toMatch(/^53% \(zeker vanaf 42%, aannemelijk vanaf 36%/);
    expect(regels).toHaveLength(4);
  });
});

describe("herhaalGezichtControles", () => {
  it("zonder de schakelaar voor de automatische gezichtscontrole gebeurt er niets", async () => {
    m.vlaggen.set("id-gezicht-automatisch", false);
    expect(await herhaalGezichtControles(NU)).toEqual({ gekeken: 0, opgelost: 0, nogNiet: 0, goedgekeurd: 0 });
    expect(m.findMany).not.toHaveBeenCalled();
  });

  it("zoekt alleen wachtende eigen controles met een gezichtscontrole die niet draaide, hooguit een paar per ronde", async () => {
    await herhaalGezichtControles(NU);
    const vraag = m.findMany.mock.calls[0]![0] as { where: Record<string, unknown>; take: number };
    expect(vraag.where).toMatchObject({
      provider: "AI_LOCAL",
      decisionStatus: "in_review",
      status: "PENDING",
      user: { kycStatus: "PENDING" },
      rawPayload: { path: ["gezicht", "technisch"], equals: true },
    });
    expect(vraag.take).toBe(LATER_MAX_PER_RONDE);
  });

  it("de gezichtscontrole draait nu wel: nieuwe uitslag erin, en daarna opnieuw beoordeeld door de automaat (zonder beheerder)", async () => {
    m.findMany.mockResolvedValue([rij("c1", payload())]);
    m.gezichtControle.mockResolvedValue(UITSLAG_GOED);
    m.opnieuwBeoordelen.mockResolvedValue({ droog: false, gekeken: 1, goedgekeurd: 1, blijft: 0, overgeslagen: 0, perReden: {}, regels: [] });

    const rapport = await herhaalGezichtControles(NU);

    expect(rapport).toEqual({ gekeken: 1, opgelost: 1, nogNiet: 0, goedgekeurd: 1 });
    // dezelfde foto's als bij de controle zelf: voorkant, selfie, tweede selfie, met de verbeterde vergelijking
    expect(m.readUpload.mock.calls.map((c) => c[0]).sort()).toEqual(["up-selfie", "up-selfie2", "up-voor"]);
    expect(m.gezichtControle).toHaveBeenCalledWith(expect.any(Buffer), expect.any(Buffer), expect.any(Buffer), { verbeterd: true });
    const data = (m.update.mock.calls[0]![0] as { data: { rawPayload: Record<string, unknown>; faceMatchScore?: number } }).data;
    expect(data.faceMatchScore).toBeCloseTo(0.5321, 4);
    expect(data.rawPayload.gezicht).toMatchObject({ oordeel: "zelfde", technisch: false, score: 0.5321 });
    expect(data.rawPayload.gezichtLater).toMatchObject({ pogingen: 1, opgelost: true });
    expect(data.rawPayload.uploadIds).toEqual(payload().uploadIds);
    // opnieuw beoordelen voor deze gebruiker, door ZekerFlex zelf (geen beheerder), met de redenen bijwerken als het blijft wachten
    expect(m.opnieuwBeoordelen).toHaveBeenCalledWith(expect.objectContaining({ droog: false, userId: "u-c1", actorUserId: null, werkRedenenBij: true }));
  });

  it("een gezicht dat nu echt niet lijkt blijft bij een mens, met de echte uitslag erin (en nooit afgewezen)", async () => {
    m.findMany.mockResolvedValue([rij("c1", payload())]);
    m.gezichtControle.mockResolvedValue({ ...UITSLAG_GOED, oordeel: "anders", score: 0.22, reden: "Het gezicht op de selfie kwam niet genoeg overeen met de pasfoto op het document." });
    const rapport = await herhaalGezichtControles(NU);
    expect(rapport).toMatchObject({ opgelost: 1, goedgekeurd: 0 });
    const data = (m.update.mock.calls[0]![0] as { data: { rawPayload: { gezicht: Record<string, unknown> } } }).data;
    expect(data.rawPayload.gezicht).toMatchObject({ oordeel: "anders", technisch: false });
    // alleen de automaat-kant: er is geen route naar "afwijzen" in deze taak
    expect(JSON.stringify(m.update.mock.calls)).not.toMatch(/REJECTED/);
  });

  it("nog steeds een storing: een poging erbij, de controle blijft wachten, niet opnieuw beoordelen", async () => {
    m.findMany.mockResolvedValue([rij("c1", payload({ gezichtLater: { pogingen: 1 } }))]);
    m.gezichtControle.mockResolvedValue({ ...UITSLAG_GOED, oordeel: "onbruikbaar", score: null, technisch: true });
    const rapport = await herhaalGezichtControles(NU);
    expect(rapport).toEqual({ gekeken: 1, opgelost: 0, nogNiet: 1, goedgekeurd: 0 });
    const data = (m.update.mock.calls[0]![0] as { data: { rawPayload: Record<string, unknown> } }).data;
    expect(data.rawPayload.gezichtLater).toMatchObject({ pogingen: 2 });
    expect((data.rawPayload.gezicht as Record<string, unknown>).technisch).toBe(true);
    expect(m.opnieuwBeoordelen).not.toHaveBeenCalled();
  });

  it("een foto die er niet meer is, of een fout bij het meten, telt als een poging en stopt de ronde niet", async () => {
    m.findMany.mockResolvedValue([rij("c1", payload()), rij("c2", payload())]);
    m.readUpload.mockRejectedValueOnce(new Error("weg"));
    m.gezichtControle.mockResolvedValue(UITSLAG_GOED);
    const rapport = await herhaalGezichtControles(NU);
    expect(rapport).toMatchObject({ gekeken: 2, nogNiet: 1, opgelost: 1 });
  });

  it("een controle zonder bewaarde foto's kan niet opnieuw gemeten worden en blijft bij een mens", async () => {
    m.findMany.mockResolvedValue([rij("c1", payload({ uploadIds: {} }))]);
    const rapport = await herhaalGezichtControles(NU);
    expect(rapport).toMatchObject({ gekeken: 1, nogNiet: 1, opgelost: 0 });
    expect(m.gezichtControle).not.toHaveBeenCalled();
  });

  it("een controle die al drie pogingen had of te oud is, wordt overgeslagen", async () => {
    m.findMany.mockResolvedValue([rij("c1", payload({ gezichtLater: { pogingen: 3 } })), rij("c2", payload(), eerder(60))]);
    expect(await herhaalGezichtControles(NU)).toEqual({ gekeken: 0, opgelost: 0, nogNiet: 0, goedgekeurd: 0 });
    expect(m.gezichtControle).not.toHaveBeenCalled();
  });

  it("zonder de tweede selfie wordt alleen met de eerste vergeleken", async () => {
    m.findMany.mockResolvedValue([rij("c1", payload({ uploadIds: { front: "v", selfie: "s" } }))]);
    m.gezichtControle.mockResolvedValue(UITSLAG_GOED);
    await herhaalGezichtControles(NU);
    expect(m.gezichtControle).toHaveBeenCalledWith(expect.any(Buffer), expect.any(Buffer), undefined, { verbeterd: true });
  });
});
