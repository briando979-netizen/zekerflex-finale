import { beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// De routes van de video-opname van de ID-controle (17 dec 2026):
//  - uploaden (POST /api/onboarding/video): alleen de ingelogde werker, voor zijn eigen controle; max grootte; geen niet-video;
//  - uploaden vanaf de telefoon (POST /api/id-overdracht/video): alleen met de code én het toesteltoken van die telefoon;
//  - bekijken (GET /api/admin/gebruikers/<id>/video/<sessie>/<deel>): alleen PLATFORM_ADMIN, met Range, en in het logboek;
//  - de ronde die opruimt (cron): alleen met het interne geheim.
// ---------------------------------------------------------------------------

type Principal = { userId: string; email: string; grants: { role: string }[] };
let ingelogd: Principal | null = null;
const werker = (): Principal => ({ userId: "usr_1", email: "werker@test.invalid", grants: [{ role: "FREELANCER" }] });
const beheerder = (): Principal => ({ userId: "adm_1", email: "beheer@test.invalid", grants: [{ role: "PLATFORM_ADMIN" }] });

vi.mock("@/lib/auth", async () => {
  const { AppError } = await import("@/lib/errors");
  const heeft = (p: Principal, ...rollen: string[]) => rollen.some((r) => p.grants.some((g) => g.role === r));
  return {
    requirePrincipal: async () => {
      if (!ingelogd) throw AppError.unauthenticated();
      return ingelogd;
    },
    requireRole: (p: Principal, ...rollen: string[]) => {
      if (!heeft(p, ...rollen)) throw AppError.forbidden("Je account heeft hiervoor niet de juiste rechten.");
    },
    assertOrganizationAccess: () => undefined,
    assertBranchAccess: () => undefined,
  };
});
vi.mock("@/lib/logger", () => ({
  logger: { forRequest: () => ({ error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }), warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

let limietBereikt = false;
vi.mock("@/lib/rate-limit", async () => {
  const { AppError } = await import("@/lib/errors");
  return {
    enforceRateLimit: async () => {
      if (limietBereikt) throw AppError.rateLimited("Te vaak");
    },
  };
});
let vlagAan = true;
vi.mock("@/lib/flags", () => ({ featureEnabled: async (naam: string) => (naam === "id-video" ? vlagAan : true) }));

const audit = vi.fn(async (..._a: unknown[]) => undefined);
vi.mock("@/lib/audit", () => ({ recordAudit: (...a: unknown[]) => audit(...a) }));
const geclaimd = new Set<string>();
vi.mock("@/lib/redis", () => ({
  claimIdempotency: async (k: string) => {
    if (geclaimd.has(k)) return false;
    geclaimd.add(k);
    return true;
  },
}));

// de telefoon met de QR-code: alleen "tel1" met het toestel "toestel-van-tel-1" mag
vi.mock("@/lib/kyc/overdracht", () => ({
  overdrachtVoorVideo: async (code: string, toestel: string | null) => (code === "code-van-de-telefoon" && toestel === "toestel-van-tel-1" ? { userId: "usr_1" } : null),
}));

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (kv.has(k) ? structuredClone(kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void kv.set(k, structuredClone(v)),
  kvDelete: async (k: string) => void kv.delete(k),
  kvListKeys: async (p: string) => [...kv.keys()].filter((k) => k.startsWith(p)),
  kvListEntries: async (p: string) => [...kv.entries()].filter(([k]) => k.startsWith(p)).map(([key, value]) => ({ key, value: structuredClone(value) })),
}));
const bestanden = new Map<string, { bytes: Buffer; filename: string; mimeType: string }>();
vi.mock("@/lib/storage/local", () => ({
  storeUpload: async (i: { filename: string; mimeType: string; bytes: Buffer }) => {
    const id = `up_${bestanden.size + 1}`;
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
vi.mock("@/lib/prisma", () => ({ prisma: { identityVerification: { findFirst: async () => null, findUnique: async () => null } } }));
vi.mock("@/lib/env", () => ({ env: { AUTH_SECRET: "proef-geheim-voor-de-videotest-0123456789abcdef", AUTH_SECRET_PREVIOUS: undefined } }));

let tokenGoed = true;
vi.mock("@/lib/internal-auth", () => ({
  checkInternalToken: () => (tokenGoed ? { ok: true } : { ok: false, status: 401, message: "Ongeldig" }),
}));
const cronRun = vi.fn();
vi.mock("@/lib/metrics", () => ({ recordCronRun: (...a: unknown[]) => cronRun(...a) }));

import { POST as uploadWerker } from "@/app/api/onboarding/video/route";
import { POST as uploadTelefoon } from "@/app/api/id-overdracht/video/route";
import { GET as bekijk } from "@/app/api/admin/gebruikers/[id]/video/[sessie]/[segment]/route";
import { GET as cronGet, POST as cronPost } from "@/app/api/internal/kyc/video-opruimen/route";
import { leesRecord } from "@/lib/kyc/video/opslag";
import { VIDEO } from "@/lib/kyc/video/regels";

const SESSIE = "3f2b8c1e-5d4a-4b7e-9a1c-0e6f7d8a9b10";
const KOP = [0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81, 0x01, 0x42, 0xf2, 0x81];
const videoBestand = (grootte = 3000, vul = 0x41) => new File([new Uint8Array([...KOP, ...new Array(Math.max(0, grootte - KOP.length)).fill(vul)])], "opname-1.webm", { type: "video/webm" });
const fotoBestand = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(2000).fill(1)])], "opname-1.webm", { type: "video/webm" });

function formulier(velden: Record<string, string>, bestand?: File | null): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries({ sessie: SESSIE, n: "1", kant: "achter", ms: "42000", geluid: "1", afgekapt: "0", ...velden })) f.set(k, v);
  if (bestand) f.set("bestand", bestand);
  return f;
}
const post = (url: string, form: FormData) => new Request(`http://localhost${url}`, { method: "POST", body: form, headers: { "x-forwarded-for": "10.0.0.1" } });
const werkerPost = (form: FormData) => uploadWerker(post("/api/onboarding/video", form));
const telefoonPost = (form: FormData, code = "code-van-de-telefoon", toestel = "toestel-van-tel-1") => {
  form.set("code", code);
  form.set("toestel", toestel);
  return uploadTelefoon(post("/api/id-overdracht/video", form));
};

const kijk = (id: string, sessie: string, segment: string, headers: Record<string, string> = {}) =>
  bekijk(new Request("http://localhost/x", { headers }), { params: Promise.resolve({ id, sessie, segment }) });

beforeEach(() => {
  kv.clear();
  bestanden.clear();
  geclaimd.clear();
  audit.mockClear();
  cronRun.mockClear();
  ingelogd = werker();
  limietBereikt = false;
  vlagAan = true;
  tokenGoed = true;
});

describe("uploaden door de werker (POST /api/onboarding/video)", () => {
  it("de ingelogde werker kan een deel van zijn eigen opname sturen", async () => {
    const res = await werkerPost(formulier({}, videoBestand()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, afgekapt: false, bewaard: true });
    const rec = (await leesRecord("usr_1", SESSIE))!;
    expect(rec.segmenten).toHaveLength(1);
    // het staat onder zijn eigen account, nooit onder een ander
    expect(await leesRecord("usr_2", SESSIE)).toBeNull();
  });

  it("niet ingelogd: 401, en niets wordt bewaard", async () => {
    ingelogd = null;
    const res = await werkerPost(formulier({}, videoBestand()));
    expect(res.status).toBe(401);
    expect(bestanden.size).toBe(0);
  });

  it("een account dat geen werker is (opdrachtgever, beheerder) mag hier niets uploaden: 403", async () => {
    ingelogd = beheerder();
    const res = await werkerPost(formulier({}, videoBestand()));
    expect(res.status).toBe(403);
    expect(bestanden.size).toBe(0);
  });

  it("de gebruiker kan geen opname onder een ander account zetten: het account komt uit de sessie, niet uit het formulier", async () => {
    const f = formulier({ userId: "usr_2", user: "usr_2" }, videoBestand());
    await werkerPost(f);
    expect(await leesRecord("usr_2", SESSIE)).toBeNull();
    expect(await leesRecord("usr_1", SESSIE)).not.toBeNull();
  });

  it("een bestand dat geen video is (een foto onder een videonaam) wordt geweigerd: 422", async () => {
    const res = await werkerPost(formulier({}, fotoBestand()));
    expect(res.status).toBe(422);
    expect(bestanden.size).toBe(0);
    expect(kv.size).toBe(0);
  });

  it("een deel dat te groot is wordt geweigerd: 422, zonder het te bewaren", async () => {
    const res = await werkerPost(formulier({}, videoBestand(VIDEO.maxBytesSegment + 10)));
    expect(res.status).toBe(422);
    expect(bestanden.size).toBe(0);
  });

  it("een ongeldig opnamenummer of deelnummer: 422", async () => {
    expect((await werkerPost(formulier({ sessie: "../../etc/passwd" }, videoBestand()))).status).toBe(422);
    expect((await werkerPost(formulier({ n: "99" }, videoBestand()))).status).toBe(422);
    expect((await werkerPost(formulier({ kant: "boven" }, videoBestand()))).status).toBe(422);
    expect(bestanden.size).toBe(0);
  });

  it("zonder bestand en zonder vlaggen is er niets te doen: 422", async () => {
    expect((await werkerPost(formulier({}))).status).toBe(422);
  });

  it("alleen vlaggen (toestel kan niet opnemen) geven een dossier met de vlag en geen video", async () => {
    const res = await werkerPost(formulier({ vlaggen: "geen-video,<script>" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, afgekapt: false, bewaard: false });
    expect((await leesRecord("usr_1", SESSIE))!.vlaggen).toEqual(["geen-video"]);
    expect(bestanden.size).toBe(0);
  });

  it("zonder geluid (microfoon geweigerd) wordt de video toch bewaard, met de vlag", async () => {
    const res = await werkerPost(formulier({ geluid: "0" }, videoBestand()));
    expect(res.status).toBe(200);
    const rec = (await leesRecord("usr_1", SESSIE))!;
    expect(rec.vlaggen).toEqual(["geen-geluid"]);
    expect(rec.segmenten).toHaveLength(1);
  });

  it("afgekapt door de browser: de vlag staat in het dossier en het antwoord is 'ok'", async () => {
    const res = await werkerPost(formulier({ afgekapt: "1" }, videoBestand()));
    expect(await res.json()).toMatchObject({ ok: true, afgekapt: true });
    expect((await leesRecord("usr_1", SESSIE))!.vlaggen).toContain("afgekapt");
  });

  it("de vlag id-video uit: er wordt niets bewaard, en de browser krijgt toch 'ok' (hij mag niet gaan klagen)", async () => {
    vlagAan = false;
    const res = await werkerPost(formulier({}, videoBestand()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, bewaard: false, afgekapt: false });
    expect(bestanden.size).toBe(0);
    expect(kv.size).toBe(0);
  });

  it("te vaak achter elkaar: 429", async () => {
    limietBereikt = true;
    const res = await werkerPost(formulier({}, videoBestand()));
    expect(res.status).toBe(429);
  });
});

describe("uploaden vanaf de telefoon met de QR-code (POST /api/id-overdracht/video)", () => {
  it("met de juiste code en het toesteltoken van die telefoon komt de opname bij het account van de laptop", async () => {
    ingelogd = null; // de telefoon is niet ingelogd
    const res = await telefoonPost(formulier({}, videoBestand()));
    expect(res.status).toBe(200);
    expect((await leesRecord("usr_1", SESSIE))!.segmenten).toHaveLength(1);
  });

  it("een andere code of een ander toestel: 404, en niets wordt bewaard", async () => {
    expect((await telefoonPost(formulier({}, videoBestand()), "een-andere-code-123")).status).toBe(404);
    expect((await telefoonPost(formulier({}, videoBestand()), "code-van-de-telefoon", "ander-toestel-1234")).status).toBe(404);
    const zonder = formulier({}, videoBestand());
    expect((await uploadTelefoon(post("/api/id-overdracht/video", zonder))).status).toBe(404);
    expect(bestanden.size).toBe(0);
  });

  it("ook hier geen niet-video en geen te groot deel", async () => {
    expect((await telefoonPost(formulier({}, fotoBestand()))).status).toBe(422);
    expect((await telefoonPost(formulier({}, videoBestand(VIDEO.maxBytesSegment + 10)))).status).toBe(422);
    expect(bestanden.size).toBe(0);
  });

  it("vlag uit: niets bewaard, wel 'ok'", async () => {
    vlagAan = false;
    const res = await telefoonPost(formulier({}, videoBestand()));
    expect(res.status).toBe(200);
    expect(bestanden.size).toBe(0);
  });
});

describe("bekijken in Beheer (GET /api/admin/gebruikers/<id>/video/<sessie>/<deel>)", () => {
  async function bewaar(grootte = 3000, vul = 0x41): Promise<Buffer> {
    ingelogd = werker();
    await werkerPost(formulier({}, videoBestand(grootte, vul)));
    ingelogd = beheerder();
    const stuk = new Uint8Array([...KOP, ...new Array(grootte - KOP.length).fill(vul)]);
    return Buffer.from(stuk);
  }

  it("een platformbeheerder krijgt de ontsleutelde video, zonder cache en zonder openbaar adres", async () => {
    const plat = await bewaar();
    const res = await kijk("usr_1", SESSIE, "1");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("video/webm");
    expect(res.headers.get("accept-ranges")).toBe("bytes");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("cache-control")).toContain("private");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await res.arrayBuffer()).equals(plat)).toBe(true);
  });

  it("niet ingelogd: 401; een werker, ook de eigenaar van de video zelf: 403; en er komt niets in het logboek", async () => {
    await bewaar();
    ingelogd = null;
    expect((await kijk("usr_1", SESSIE, "1")).status).toBe(401);
    ingelogd = werker();
    expect((await kijk("usr_1", SESSIE, "1")).status).toBe(403);
    ingelogd = { userId: "bdr_1", email: "bedrijf@test.invalid", grants: [{ role: "HQ_ADMIN" }] };
    expect((await kijk("usr_1", SESSIE, "1")).status).toBe(403);
    expect(audit).not.toHaveBeenCalled();
  });

  it("elke keer bekijken komt in het logboek: wie, wanneer (tijdstip komt van het logboek), van wie, welk deel", async () => {
    await bewaar();
    await kijk("usr_1", SESSIE, "1");
    expect(audit).toHaveBeenCalledTimes(1);
    expect(audit.mock.calls[0]![0]).toMatchObject({
      category: "KYC",
      action: "kyc.video_bekeken",
      actorUserId: "adm_1",
      targetType: "user",
      targetId: "usr_1",
      metadata: { sessie: SESSIE, segment: 1 },
    });
  });

  it("de logregel bevat geen e-mailadres of naam, alleen wie (id) en wat", async () => {
    await bewaar();
    await kijk("usr_1", SESSIE, "1");
    const regel = JSON.stringify(audit.mock.calls[0]![0]);
    expect(regel).not.toContain("@");
  });

  it("de speler vraagt eerst een stukje (iPhone): 206 met Content-Range; de vervolgverzoeken staan niet nog eens in het logboek", async () => {
    const plat = await bewaar(5000);
    const eerste = await kijk("usr_1", SESSIE, "1", { range: "bytes=0-1" });
    expect(eerste.status).toBe(206);
    expect(eerste.headers.get("content-range")).toBe("bytes 0-1/5000");
    expect(Buffer.from(await eerste.arrayBuffer()).equals(plat.subarray(0, 2))).toBe(true);
    const verder = await kijk("usr_1", SESSIE, "1", { range: "bytes=1000-2999" });
    expect(verder.status).toBe(206);
    expect(verder.headers.get("content-range")).toBe("bytes 1000-2999/5000");
    expect(Buffer.from(await verder.arrayBuffer()).equals(plat.subarray(1000, 3000))).toBe(true);
    const staart = await kijk("usr_1", SESSIE, "1", { range: "bytes=-100" });
    expect(staart.headers.get("content-range")).toBe("bytes 4900-4999/5000");
    expect(audit).toHaveBeenCalledTimes(1);
  });

  it("dezelfde beheerder die hetzelfde deel opnieuw opvraagt binnen twee minuten, geeft niet elke keer een logregel", async () => {
    await bewaar();
    await kijk("usr_1", SESSIE, "1");
    await kijk("usr_1", SESSIE, "1");
    expect(audit).toHaveBeenCalledTimes(1);
  });

  it("een ongeldige Range: 416", async () => {
    await bewaar(3000);
    const res = await kijk("usr_1", SESSIE, "1", { range: "bytes=9999-" });
    expect(res.status).toBe(416);
    expect(res.headers.get("content-range")).toBe("bytes */3000");
  });

  it("een deel dat er niet is, een opname van iemand anders, of een ongeldig adres: 404", async () => {
    await bewaar();
    expect((await kijk("usr_1", SESSIE, "2")).status).toBe(404);
    expect((await kijk("usr_2", SESSIE, "1")).status).toBe(404);
    expect((await kijk("usr_1", "../../x", "1")).status).toBe(404);
    expect((await kijk("usr_1", SESSIE, "0")).status).toBe(404);
    expect((await kijk("usr_1", SESSIE, "abc")).status).toBe(404);
    expect(audit).not.toHaveBeenCalled();
  });

  it("de route is voor PLATFORM_ADMIN en voor niemand anders (de bewaker van de beheerroutes)", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync("app/api/admin/gebruikers/[id]/video/[sessie]/[segment]/route.ts", "utf8");
    expect(src).toMatch(/withAdminAccess<[^(]*>\(\["PLATFORM_ADMIN"\]/);
    expect(src).not.toMatch(/HQ_ADMIN|FREELANCER/);
  });
});

describe("de ronde die opruimt (GET/POST /api/internal/kyc/video-opruimen)", () => {
  it("zonder het interne geheim: 401, en er wordt niets opgeruimd", async () => {
    tokenGoed = false;
    expect((await cronGet(new Request("http://localhost/x"))).status).toBe(401);
    expect((await cronPost(new Request("http://localhost/x", { method: "POST" }))).status).toBe(401);
    expect(cronRun).not.toHaveBeenCalled();
  });

  it("met het geheim: de ronde draait en wordt als geslaagd genoteerd", async () => {
    const res = await cronGet(new Request("http://localhost/x"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ gekeken: 0, verwijderd: 0, bestanden: 0 });
    expect(cronRun).toHaveBeenCalledWith("video-opruimen", true);
  });
});
