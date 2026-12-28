import { beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// De opslag van de video-opnames van de ID-controle (lib/kyc/video/opslag.ts, 17 dec 2026): versleuteld bewaren, alleen echte
// video, de grenzen (grootte, aantal, tijd), de vlaggen, en het opruimen na de bewaartermijn (goedgekeurd 30, afgewezen 180,
// niet beoordeeld 60, zonder controle 7 dagen). KV, bestandsopslag en database zijn hier in het geheugen.
// ---------------------------------------------------------------------------

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (kv.has(k) ? structuredClone(kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void kv.set(k, structuredClone(v)),
  kvDelete: async (k: string) => void kv.delete(k),
  kvListKeys: async (p: string) => [...kv.keys()].filter((k) => k.startsWith(p)),
  kvListEntries: async (p: string) => [...kv.entries()].filter(([k]) => k.startsWith(p)).map(([key, value]) => ({ key, value: structuredClone(value) })),
}));

const bestanden = new Map<string, { bytes: Buffer; filename: string; mimeType: string }>();
let opslagKapot = false;
vi.mock("@/lib/storage/local", () => ({
  storeUpload: async (i: { filename: string; mimeType: string; bytes: Buffer }) => {
    if (opslagKapot) throw new Error("schijf vol");
    const id = `up_${bestanden.size + 1}_${Math.random().toString(36).slice(2, 8)}`;
    bestanden.set(id, { bytes: i.bytes, filename: i.filename, mimeType: i.mimeType });
    return { id, filename: i.filename, sha256: "x" };
  },
  readUpload: async (id: string) => {
    const f = bestanden.get(id);
    if (!f) throw new Error("niet gevonden");
    return f;
  },
  deleteUpload: async (id: string) => void bestanden.delete(id),
}));

const ivFindFirst = vi.fn();
const ivFindUnique = vi.fn();
vi.mock("@/lib/prisma", () => ({
  prisma: { identityVerification: { findFirst: (...a: unknown[]) => ivFindFirst(...a), findUnique: (...a: unknown[]) => ivFindUnique(...a) } },
}));
vi.mock("@/lib/env", () => ({ env: { AUTH_SECRET: "proef-geheim-voor-de-videotest-0123456789abcdef", AUTH_SECRET_PREVIOUS: undefined } }));

import { openBytes, sealBytes } from "@/lib/security/sealed-secret";
import {
  koppelControle,
  leesRecord,
  leesSegment,
  lijstVideos,
  ruimVideosOp,
  slaSegmentOp,
  videoUploadIdsVan,
  zetVlaggen,
  type SegmentInvoer,
} from "@/lib/kyc/video/opslag";
import { VIDEO } from "@/lib/kyc/video/regels";

const NU = new Date("2026-12-17T12:00:00Z");
const dagen = (d: number, van: Date = NU) => new Date(van.getTime() + d * 86_400_000);
const SESSIE = "3f2b8c1e-5d4a-4b7e-9a1c-0e6f7d8a9b10";
const ANDER = "9a1c0e6f-7d8a-4b10-8f2b-8c1e5d4a4b7e";

/** een opname die echt als WebM begint, met herkenbare inhoud erachter */
function webm(grootte = 2000, vul = 0x41): Buffer {
  const kop = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81, 0x01, 0x42, 0xf2, 0x81]);
  return Buffer.concat([kop, Buffer.alloc(Math.max(0, grootte - kop.length), vul)]);
}

const invoer = (over: Partial<SegmentInvoer> = {}): SegmentInvoer => ({
  userId: "usr_1",
  sessie: SESSIE,
  n: 1,
  kant: "achter",
  ms: 30_000,
  geluid: true,
  afgekapt: false,
  bytes: webm(),
  nu: NU,
  ...over,
});

beforeEach(() => {
  kv.clear();
  bestanden.clear();
  opslagKapot = false;
  ivFindFirst.mockReset().mockResolvedValue(null);
  ivFindUnique.mockReset().mockResolvedValue(null);
});

describe("versleutelen (sealBytes / openBytes)", () => {
  it("de bytes komen er na ontsleutelen precies zo uit, en de versleutelde vorm lijkt nergens op video", () => {
    const plat = webm(5000, 0x42);
    const dicht = sealBytes(plat, "id-video");
    expect(dicht.length).toBeGreaterThan(plat.length);
    expect(dicht.subarray(0, 4).toString()).toBe("ZFS1");
    expect(dicht.includes(plat.subarray(0, 16))).toBe(false);
    expect(openBytes(dicht, "id-video").equals(plat)).toBe(true);
  });

  it("elke keer anders versleuteld, een gewijzigd bit of een ander doel opent niet", () => {
    const plat = webm(300);
    const a = sealBytes(plat, "id-video");
    const b = sealBytes(plat, "id-video");
    expect(a.equals(b)).toBe(false);
    const stuk = Buffer.from(a);
    stuk[stuk.length - 1] = stuk[stuk.length - 1]! ^ 1;
    expect(() => openBytes(stuk, "id-video")).toThrow();
    expect(() => openBytes(a, "andere-bestemming")).toThrow();
    expect(() => openBytes(Buffer.from("geen versleuteld bestand"), "id-video")).toThrow();
  });
});

describe("een deel van de opname opslaan", () => {
  it("bewaart het versleuteld, zonder openbare naam, en geeft het ontsleuteld terug aan de beheerder", async () => {
    const plat = webm(4000);
    const uit = await slaSegmentOp(invoer({ bytes: plat }));
    expect(uit).toEqual({ ok: true, afgekapt: false });
    const rec = (await leesRecord("usr_1", SESSIE))!;
    expect(rec.segmenten).toHaveLength(1);
    expect(rec.segmenten[0]).toMatchObject({ n: 1, kant: "achter", mime: "video/webm", bytes: 4000, geluid: true });
    // wat op schijf staat is versleuteld en heeft een neutrale naam en type
    const opgeslagen = bestanden.get(rec.segmenten[0]!.uploadId)!;
    expect(opgeslagen.mimeType).toBe("application/octet-stream");
    expect(opgeslagen.filename).not.toMatch(/\.(mp4|webm)$/);
    expect(opgeslagen.bytes.includes(plat.subarray(0, 16))).toBe(false);
    const terug = await leesSegment("usr_1", SESSIE, 1);
    expect(terug?.mime).toBe("video/webm");
    expect(terug?.bytes.equals(plat)).toBe(true);
  });

  it("de delen blijven in volgorde, ook als ze door elkaar binnenkomen", async () => {
    await slaSegmentOp(invoer({ n: 2, kant: "voor" }));
    await slaSegmentOp(invoer({ n: 1, kant: "achter" }));
    await slaSegmentOp(invoer({ n: 3, kant: "voor" }));
    expect((await leesRecord("usr_1", SESSIE))!.segmenten.map((s) => [s.n, s.kant])).toEqual([[1, "achter"], [2, "voor"], [3, "voor"]]);
  });

  it("een deel dat al is aangekomen wordt niet nog eens opgeslagen (opnieuw proberen is veilig)", async () => {
    await slaSegmentOp(invoer());
    const tweede = await slaSegmentOp(invoer());
    expect(tweede).toMatchObject({ ok: true, dubbel: true });
    expect(bestanden.size).toBe(1);
  });

  it("een bestand dat geen video is, wordt geweigerd en niets wordt bewaard (ook al noemt de browser het video)", async () => {
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(3000, 1)]);
    const html = Buffer.from("<html><body>".padEnd(3000, "x"));
    for (const bytes of [jpeg, html, Buffer.alloc(3000, 0), Buffer.from("tiny")]) {
      expect(await slaSegmentOp(invoer({ bytes }))).toEqual({ ok: false, reden: "geen-video" });
    }
    expect(bestanden.size).toBe(0);
    expect(kv.size).toBe(0);
  });

  it("een deel boven het maximum wordt geweigerd", async () => {
    const groot = webm(VIDEO.maxBytesSegment + 1);
    expect(await slaSegmentOp(invoer({ bytes: groot }))).toEqual({ ok: false, reden: "te-groot" });
    expect(bestanden.size).toBe(0);
  });

  it("een ongeldig opnamenummer of deelnummer wordt geweigerd", async () => {
    expect(await slaSegmentOp(invoer({ sessie: "../../x" }))).toEqual({ ok: false, reden: "sessie" });
    expect(await slaSegmentOp(invoer({ n: 0 }))).toEqual({ ok: false, reden: "sessie" });
    expect(await slaSegmentOp(invoer({ n: VIDEO.maxSegmenten + 1 }))).toEqual({ ok: false, reden: "sessie" });
    expect(await slaSegmentOp(invoer({ n: 1.5 }))).toEqual({ ok: false, reden: "sessie" });
  });

  it("hooguit acht opnames per persoon tegelijk", async () => {
    for (let i = 0; i < VIDEO.maxSessiesPerPersoon; i++) {
      const s = `3f2b8c1e-5d4a-4b7e-9a1c-0e6f7d8a9b${String(i).padStart(2, "0")}`;
      expect((await slaSegmentOp(invoer({ sessie: s }))).ok).toBe(true);
    }
    expect(await slaSegmentOp(invoer({ sessie: ANDER }))).toEqual({ ok: false, reden: "vol" });
    // een ander persoon heeft er geen last van
    expect((await slaSegmentOp(invoer({ userId: "usr_2", sessie: ANDER }))).ok).toBe(true);
  });

  it("na drie uur nemen we geen nieuwe delen van deze opname meer aan", async () => {
    await slaSegmentOp(invoer({ nu: NU }));
    expect(await slaSegmentOp(invoer({ n: 2, nu: new Date(NU.getTime() + 2 * 3_600_000) }))).toMatchObject({ ok: true });
    expect(await slaSegmentOp(invoer({ n: 3, nu: new Date(NU.getTime() + 3 * 3_600_000 + 1000) }))).toEqual({ ok: false, reden: "venster" });
  });

  it("een storing van de opslag geeft een melding om opnieuw te proberen, geen stille fout", async () => {
    opslagKapot = true;
    expect(await slaSegmentOp(invoer())).toEqual({ ok: false, reden: "opslag" });
    expect(await leesRecord("usr_1", SESSIE)).toBeNull();
  });
});

describe("de grens van ongeveer 6 minuten en 40 MB: afkappen, geen fout", () => {
  it("boven 40 MB samen: er wordt niets meer bewaard, de vlag 'afgekapt' staat erbij en het antwoord is 'ok'", async () => {
    // vier delen van 12 MB passen nog in 40 MB niet: 12+12+12 = 36, het vierde maakt er 48 van
    for (let n = 1; n <= 3; n++) expect(await slaSegmentOp(invoer({ n, bytes: webm(12_000_000) }))).toEqual({ ok: true, afgekapt: false });
    const vierde = await slaSegmentOp(invoer({ n: 4, bytes: webm(12_000_000) }));
    expect(vierde).toEqual({ ok: true, afgekapt: true });
    const rec = (await leesRecord("usr_1", SESSIE))!;
    expect(rec.segmenten).toHaveLength(3);
    expect(rec.vlaggen).toContain("afgekapt");
  });

  it("boven de tijdgrens van de server (ruim 6 minuten) hetzelfde", async () => {
    await slaSegmentOp(invoer({ n: 1, ms: 300_000 }));
    const tweede = await slaSegmentOp(invoer({ n: 2, ms: 300_000 }));
    expect(tweede).toEqual({ ok: true, afgekapt: true });
    expect((await leesRecord("usr_1", SESSIE))!.segmenten).toHaveLength(1);
  });

  it("de browser meldt zelf dat hij afkapte: de vlag komt in het dossier", async () => {
    const uit = await slaSegmentOp(invoer({ afgekapt: true }));
    expect(uit).toEqual({ ok: true, afgekapt: true });
    expect((await leesRecord("usr_1", SESSIE))!.vlaggen).toEqual(["afgekapt"]);
  });
});

describe("vlaggen: geen geluid, geen video, upload mislukt", () => {
  it("een deel zonder geluid (microfoon geweigerd) geeft de vlag 'geen geluid', de video blijft bewaard", async () => {
    await slaSegmentOp(invoer({ geluid: false }));
    const rec = (await leesRecord("usr_1", SESSIE))!;
    expect(rec.vlaggen).toEqual(["geen-geluid"]);
    expect(rec.segmenten).toHaveLength(1);
  });

  it("vlaggen zonder bestand ('toestel kan niet opnemen') maken een leeg dossier met alleen de vlag", async () => {
    expect(await zetVlaggen("usr_1", SESSIE, ["geen-video"])).toBe(true);
    const rec = (await leesRecord("usr_1", SESSIE))!;
    expect(rec.segmenten).toEqual([]);
    expect(rec.vlaggen).toEqual(["geen-video"]);
  });

  it("vlaggen komen erbij zonder dubbelen", async () => {
    await zetVlaggen("usr_1", SESSIE, ["geen-geluid"]);
    await zetVlaggen("usr_1", SESSIE, ["geen-geluid", "upload-mislukt"]);
    expect((await leesRecord("usr_1", SESSIE))!.vlaggen).toEqual(["geen-geluid", "upload-mislukt"]);
  });

  it("zonder vlaggen of met een ongeldig nummer gebeurt er niets", async () => {
    expect(await zetVlaggen("usr_1", SESSIE, [])).toBe(false);
    expect(await zetVlaggen("usr_1", "nep", ["geen-video"])).toBe(false);
    expect(kv.size).toBe(0);
  });
});

describe("de koppeling met de controle", () => {
  it("koppelControle zet het controlenummer bij de opname; een onbekende opname is geen fout", async () => {
    await slaSegmentOp(invoer());
    await koppelControle("usr_1", SESSIE, "iv_9");
    expect((await leesRecord("usr_1", SESSIE))!.verificatieId).toBe("iv_9");
    await expect(koppelControle("usr_1", ANDER, "iv_9")).resolves.toBeUndefined();
  });

  it("komt de opname ná het indienen, dan vindt hij de controle zelf via het opnamenummer", async () => {
    ivFindFirst.mockResolvedValue({ id: "iv_7" });
    await slaSegmentOp(invoer());
    expect((await leesRecord("usr_1", SESSIE))!.verificatieId).toBe("iv_7");
    expect(ivFindFirst.mock.calls[0]![0]).toMatchObject({ where: { userId: "usr_1", rawPayload: { path: ["video", "sessie"], equals: SESSIE } } });
  });

  it("een storing van de database bij het koppelen laat het opslaan niet mislukken", async () => {
    ivFindFirst.mockRejectedValue(new Error("db weg"));
    expect((await slaSegmentOp(invoer())).ok).toBe(true);
    await expect(koppelControle("usr_1", SESSIE, "iv_1")).resolves.toBeUndefined();
  });

  it("een opname van de ene persoon is nooit te lezen onder een andere persoon", async () => {
    await slaSegmentOp(invoer({ userId: "usr_1" }));
    expect(await leesSegment("usr_2", SESSIE, 1)).toBeNull();
    expect(await leesRecord("usr_2", SESSIE)).toBeNull();
    expect(await lijstVideos("usr_2")).toEqual([]);
    expect((await lijstVideos("usr_1")).map((r) => r.sessie)).toEqual([SESSIE]);
  });

  it("alle bestanden van een persoon zijn te vinden voor het wissen van een account", async () => {
    await slaSegmentOp(invoer({ n: 1 }));
    await slaSegmentOp(invoer({ n: 2 }));
    await slaSegmentOp(invoer({ sessie: ANDER, n: 1 }));
    await slaSegmentOp(invoer({ userId: "usr_2", sessie: ANDER }));
    expect((await videoUploadIdsVan("usr_1")).length).toBe(3);
    expect((await videoUploadIdsVan("usr_2")).length).toBe(1);
    expect(await videoUploadIdsVan("usr_9")).toEqual([]);
  });
});

describe("de ronde die opruimt (ruimVideosOp)", () => {
  async function opname(verificatieId?: string): Promise<void> {
    await slaSegmentOp(invoer());
    if (verificatieId) await koppelControle("usr_1", SESSIE, verificatieId);
  }
  const controle = (status: string, over: Partial<{ verifiedAt: Date | null; updatedAt: Date; createdAt: Date }> = {}) => ({
    status,
    verifiedAt: null,
    updatedAt: NU,
    createdAt: NU,
    ...over,
  });
  /** de ronde op `d` dagen na NU */
  const ronde = (d: number) => ruimVideosOp(dagen(d));

  it("goedgekeurd: 30 dagen na het besluit (dag 29 nog, dag 31 weg)", async () => {
    await opname("iv_1");
    ivFindUnique.mockResolvedValue(controle("VERIFIED", { verifiedAt: NU, updatedAt: NU }));
    expect((await ronde(29)).verwijderd).toBe(0);
    expect(bestanden.size).toBe(1);
    const uit = await ronde(31);
    expect(uit.verwijderd).toBe(1);
    expect(bestanden.size).toBe(0);
    expect(await leesRecord("usr_1", SESSIE)).toBeNull();
  });

  it("afgewezen (ook bij fraude): 180 dagen na het besluit", async () => {
    await opname("iv_1");
    ivFindUnique.mockResolvedValue(controle("REJECTED", { updatedAt: NU }));
    expect((await ronde(179)).verwijderd).toBe(0);
    expect((await ronde(181)).verwijderd).toBe(1);
    expect(bestanden.size).toBe(0);
  });

  it("nog niet beoordeeld: 60 dagen na de controle", async () => {
    await opname("iv_1");
    ivFindUnique.mockResolvedValue(controle("PENDING", { createdAt: NU }));
    expect((await ronde(59)).verwijderd).toBe(0);
    expect((await ronde(61)).verwijderd).toBe(1);
  });

  it("de termijn telt vanaf het besluit, niet vanaf de opname: een late goedkeuring bewaart langer", async () => {
    await opname("iv_1");
    ivFindUnique.mockResolvedValue(controle("VERIFIED", { verifiedAt: dagen(40), updatedAt: dagen(40) }));
    expect((await ronde(60)).verwijderd).toBe(0); // 40 + 30 = dag 70
    expect((await ronde(71)).verwijderd).toBe(1);
  });

  it("zonder controle (nooit ingediend): 7 dagen na de opname", async () => {
    await opname();
    expect((await ronde(6)).verwijderd).toBe(0);
    expect((await ronde(8)).verwijderd).toBe(1);
    expect(bestanden.size).toBe(0);
  });

  it("de koppeling met de controle gaat ook als hij er niet in staat: de ronde zoekt hem via het opnamenummer", async () => {
    await opname();
    ivFindFirst.mockResolvedValue({ id: "iv_5" });
    ivFindUnique.mockResolvedValue(controle("REJECTED", { updatedAt: NU }));
    expect((await ronde(10)).verwijderd).toBe(0); // gevonden als afgewezen: 180 dagen, niet de 7 van "zonder controle"
  });

  it("een storing van de database maakt de termijn nooit korter: de opname blijft staan", async () => {
    await opname("iv_1");
    ivFindUnique.mockRejectedValue(new Error("db weg"));
    const uit = await ronde(400);
    expect(uit.verwijderd).toBe(0);
    expect(bestanden.size).toBe(1);
    // en ook als de controle alleen via het opnamenummer te vinden is
    kv.clear();
    bestanden.clear();
    await opname();
    ivFindFirst.mockRejectedValue(new Error("db weg"));
    expect((await ronde(400)).verwijderd).toBe(0);
    expect(bestanden.size).toBe(1);
  });

  it("een controle die er niet meer is, telt als 'zonder controle' (7 dagen)", async () => {
    await opname("iv_weg");
    ivFindUnique.mockResolvedValue(null);
    expect((await ronde(8)).verwijderd).toBe(1);
  });

  it("wist alle delen van een opname, en laat de opnames van anderen met rust", async () => {
    await slaSegmentOp(invoer({ n: 1 }));
    await slaSegmentOp(invoer({ n: 2 }));
    await slaSegmentOp(invoer({ userId: "usr_2", sessie: ANDER, nu: dagen(20) }));
    expect(bestanden.size).toBe(3);
    const uit = await ronde(10);
    expect(uit).toMatchObject({ gekeken: 2, verwijderd: 1, bestanden: 2 });
    expect(bestanden.size).toBe(1);
    expect(await leesRecord("usr_2", ANDER)).not.toBeNull();
  });

  it("een kapot of vreemd KV-blok onder dit voorvoegsel wordt overgeslagen, niet gewist en geeft geen fout", async () => {
    kv.set("id-video:usr_1:kapot", { iets: "anders" });
    kv.set("id-video:usr_1:leeg", null);
    await expect(ronde(100)).resolves.toMatchObject({ verwijderd: 0 });
  });
});
