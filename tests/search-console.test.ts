import { createVerify, generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Google Search Console (lib/seo/search-console.ts): inloggen met een service-account zonder pakket, soepel lezen,
// foutmeldingen in gewone taal, en de sleutel komt nooit terug. fetch is nagemaakt; de proefsleutel maken we hier.

const kv = vi.hoisted(() => new Map<string, unknown>());
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => {
    // zoals de echte opslag: de kolom is verplicht, Prisma weigert null
    if (v === null) throw new Error("Argument value must not be null");
    kv.set(k, v);
  },
  kvDelete: async (k: string) => void kv.delete(k),
}));
vi.mock("@/lib/security/sealed-secret", () => ({ sealSecret: (p: string) => `dicht:${Buffer.from(p).toString("base64")}`, openSecret: (s: string) => Buffer.from(s.slice(6), "base64").toString() }));
vi.mock("@/lib/seo", () => ({ SITE: { url: "https://zekerflex.com" } }));
vi.mock("@/lib/seo/bing-webmaster", () => ({ bingWebmasterKey: async () => "bing-proefsleutel" }));
vi.mock("@/lib/analytics/live", () => ({
  sourceOf: (ref: string) => (/google\./.test(ref) ? "google" : /bing\.|duckduckgo|ecosia|yahoo/.test(ref) ? "zoekmachine" : "anders"),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { analyticsEvent: { findMany: async () => [] }, user: { findMany: async () => [] } } }));
vi.mock("@/lib/analytics/weergaven", () => ({ eigenAccountIds: () => new Set() }));
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => null }));

import {
  bewaarKoppeling, googleMelding, googleRapport, haalKoppelingWeg, koppelStand, leesRijen, leesServiceAccount, maakJwt, toegangsToken,
} from "@/lib/seo/search-console";
import { bingDatum, bingRapport } from "@/lib/seo/bing-cijfers";
import { eigenZoekRapport, zoekmachineVan } from "@/lib/seo/zoek-eigen";

const paar = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
const account = { client_email: "zoekcijfers@proef.iam.gserviceaccount.com", private_key: paar.privateKey };
const json = JSON.stringify({ type: "service_account", ...account });

const antwoord = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const g = globalThis as unknown as { zfGscToken?: unknown; zfZoekCache?: unknown };

beforeEach(() => {
  kv.clear();
  delete g.zfGscToken;
  delete g.zfZoekCache;
  vi.stubEnv("GSC_SERVICE_ACCOUNT_JSON", "");
  vi.stubEnv("GSC_EIGENDOM", "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("sleutel", () => {
  it("leest JSON en base64 en weigert iets anders zonder de inhoud te herhalen", () => {
    expect(leesServiceAccount(json)).toEqual(account);
    expect(leesServiceAccount(Buffer.from(json).toString("base64"))).toEqual(account);
    expect(() => leesServiceAccount("geheim-geplakt")).toThrow(/geen geldig JSON/);
    expect(() => leesServiceAccount('{"client_email":"a@b.nl"}')).toThrow(/private_key/);
    expect(() => leesServiceAccount('{"client_email":"a@b.nl","private_key":"onzin"}')).toThrow(/niet leesbaar/);
  });

  it("bewaren geeft alleen het e-mailadres terug en zet de sleutel verzegeld weg", async () => {
    const uit = await bewaarKoppeling(json, "sc-domain:zekerflex.com");
    expect(uit).toEqual({ email: account.client_email });
    expect(String(kv.get("gsc:service-account"))).toMatch(/^dicht:/);
    expect(String(kv.get("gsc:service-account"))).not.toContain("PRIVATE KEY");
    const stand = await koppelStand();
    expect(stand).toMatchObject({ gekoppeld: true, bron: "beheer", email: account.client_email, eigendom: "sc-domain:zekerflex.com" });
    expect(JSON.stringify(stand)).not.toContain("PRIVATE KEY");
    await haalKoppelingWeg();
    expect((await koppelStand()).gekoppeld).toBe(false);
    expect(kv.has("gsc:service-account")).toBe(false);
  });

  it("opnieuw bewaren of weghalen wist de oude laatste melding", async () => {
    const oud = { ok: false, melding: "oude fout", at: "2026-12-28T10:00:00+01:00" };
    kv.set("gsc:laatste-aanvraag", oud);
    await bewaarKoppeling(json, null);
    expect((await koppelStand()).laatste).toBeNull();
    kv.set("gsc:laatste-aanvraag", oud);
    await haalKoppelingWeg();
    expect(kv.has("gsc:laatste-aanvraag")).toBe(false);
  });

  it("weigert een vreemd eigendom en een lege invoer", async () => {
    await expect(bewaarKoppeling(json, "zekerflex.com")).rejects.toThrow(/eigendom/i);
    await expect(bewaarKoppeling("", "")).rejects.toThrow(/Plak eerst/);
    expect(kv.has("gsc:service-account")).toBe(false);
  });
});

describe("inloggen", () => {
  it("maakt een JWT met RS256 die met de publieke sleutel klopt", () => {
    const nu = Date.parse("2026-12-29T12:00:00Z");
    const [kop, inhoud, teken] = maakJwt(account, nu).split(".") as [string, string, string];
    const lees = (s: string) => JSON.parse(Buffer.from(s, "base64url").toString()) as Record<string, unknown>;
    expect(lees(kop)).toEqual({ alg: "RS256", typ: "JWT" });
    expect(lees(inhoud)).toEqual({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: nu / 1000,
      exp: nu / 1000 + 3600,
    });
    expect(createVerify("RSA-SHA256").update(`${kop}.${inhoud}`).verify(paar.publicKey, teken, "base64url")).toBe(true);
  });

  it("bewaart het token tot kort voor het verlopen", async () => {
    const f = vi.fn(async () => antwoord({ access_token: "proeftoken", expires_in: 3600 }));
    vi.stubGlobal("fetch", f);
    const nu = Date.parse("2026-12-29T12:00:00Z");
    expect(await toegangsToken(account, nu)).toBe("proeftoken");
    await toegangsToken(account, nu + 50 * 60_000);
    expect(f).toHaveBeenCalledTimes(1);
    await toegangsToken(account, nu + 59 * 60_000);
    expect(f).toHaveBeenCalledTimes(2);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://oauth2.googleapis.com/token");
    expect(String(init.body)).toContain("grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("lezen en meldingen", () => {
  it("leest soepel: ontbrekende velden zijn 0, onbruikbare regels vallen weg", () => {
    expect(leesRijen([{ keys: ["a"] }, { clicks: 3 }, null, { keys: ["b"], clicks: "2", impressions: 10, position: 4.5 }])).toEqual([
      { sleutel: "a", weergaven: 0, kliks: 0, plek: null },
      { sleutel: "b", weergaven: 10, kliks: 2, plek: 4.5 },
    ]);
    expect(leesRijen(undefined)).toEqual([]);
  });

  it("legt de fout van Google uit", () => {
    const e = "sc-domain:zekerflex.com";
    expect(googleMelding(403, { error: { message: "User does not have sufficient permission" } }, e)).toContain("nog niet toegevoegd als gebruiker");
    expect(googleMelding(403, { error: { message: "Google Search Console API has not been used in project 1 before or it is disabled" } }, e)).toContain("staat nog niet aan");
    expect(googleMelding(400, { error: "invalid_grant" }, e)).toContain("weigert deze sleutel");
    expect(googleMelding(404, null, e)).toContain("bestaat niet");
    expect(googleMelding(429, null, e)).toContain("te veel");
    for (const reason of ["quotaExceeded", "rateLimitExceeded", "dailyLimitExceeded"]) {
      expect(googleMelding(403, { error: { errors: [{ reason }] } }, e), reason).toContain("te veel");
    }
  });
});

describe("het rapport", () => {
  const nu = new Date("2026-12-29T12:00:00Z");

  it("zonder sleutel geen aanroep en geen melding", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await googleRapport(28, nu)).toEqual({ rapport: null, melding: null });
    expect(f).not.toHaveBeenCalled();
  });

  it("eindigt op de laatste dag met cijfers, cachet 6 uur en valt bij een fout terug op de bewaarde cijfers", async () => {
    await bewaarKoppeling(json, null);
    let stuk = false;
    const f = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("/token")) return antwoord({ access_token: "t", expires_in: 3600 });
      if (stuk) return antwoord({ error: { message: "nee" } }, 403);
      expect(url).toBe("https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Azekerflex.com/searchAnalytics/query");
      const vraag = JSON.parse(String(init?.body)) as { dimensions: string[]; dataState: string };
      expect(vraag.dataState).toBe("final");
      const sleutel = vraag.dimensions[0] === "date" ? "2026-12-26" : "flexwerk";
      return antwoord({ rows: [{ keys: [sleutel], clicks: 1, impressions: 20, ctr: 0.05, position: 7 }] });
    });
    vi.stubGlobal("fetch", f);

    const eerste = await googleRapport(28, nu);
    expect(eerste.melding).toBeNull();
    expect(eerste.rapport?.bereik).toMatchObject({ eind: "2026-12-26", start: "2026-11-29" });
    expect(eerste.rapport?.zoektermen[0]?.sleutel).toBe("flexwerk");

    const na = f.mock.calls.length;
    await googleRapport(28, new Date(nu.getTime() + 3_600_000));
    expect(f.mock.calls.length).toBe(na);

    stuk = true;
    const later = await googleRapport(28, new Date(nu.getTime() + 7 * 3_600_000));
    expect(later.melding).toContain("nog niet toegevoegd");
    expect(later.rapport?.zoektermen[0]?.sleutel).toBe("flexwerk");
    expect((await koppelStand()).laatste?.ok).toBe(false);
  });

  it("een netwerkfout wordt een melding, geen uitzondering", async () => {
    await bewaarKoppeling(json, null);
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("ECONNRESET"))));
    const uit = await googleRapport(7, nu);
    expect(uit.rapport).toBeNull();
    expect(uit.melding).toContain("niet bereikbaar");
  });
});

describe("Bing", () => {
  const nu = new Date("2026-12-29T12:00:00Z");

  it("leest /Date(…)/ en telt per zoekterm", async () => {
    expect(bingDatum("/Date(1316156400000-0700)/")).toBe("2011-09-16");
    expect(bingDatum("kapot")).toBeNull();
    const d = (dag: string) => `/Date(${Date.parse(`${dag}T12:00:00Z`)})/`;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        antwoord({
          d: url.includes("GetRankAndTrafficStats")
            ? [{ Date: d("2026-12-27"), Impressions: 50, Clicks: 2 }]
            : [{ Date: d("2026-12-25"), Query: "flexwerk", Impressions: 10, Clicks: 1, AvgImpressionPosition: 4 }],
        }),
      ),
    );
    const { rapport, melding } = await bingRapport(28, nu);
    expect(melding).toBeNull();
    expect(rapport?.totaal).toMatchObject({ weergaven: 50, kliks: 2 });
    expect(rapport?.zoektermen[0]).toMatchObject({ sleutel: "flexwerk", weergaven: 10, plek: 4, nieuw: true });
  });

  it("de weeklijsten krijgen een eigen periode als ze achterlopen op de dagcijfers", async () => {
    const d = (dag: string) => `/Date(${Date.parse(`${dag}T12:00:00Z`)})/`;
    const week = (dag: string) => ({ Date: d(dag), Query: "flexwerk", Impressions: 10, Clicks: 1, AvgImpressionPosition: 4 });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        antwoord({ d: url.includes("GetRankAndTrafficStats") ? [{ Date: d("2026-12-27"), Impressions: 50, Clicks: 2 }] : [week("2026-12-12"), week("2026-12-19")] }),
      ),
    );
    const { rapport } = await bingRapport(7, nu);
    expect(rapport?.bereik.eind).toBe("2026-12-27");
    expect(rapport?.lijstBereik).toMatchObject({ start: "2026-12-13", eind: "2026-12-19" });
    expect(rapport?.zoektermen).toHaveLength(1);
    expect(rapport?.zoektermen[0]).toMatchObject({ weergaven: 10, vorigeWeergaven: 10, verdwenen: false });
  });

  it("zonder vergelijking geen verdwenen regels uit de vorige periode", async () => {
    const d = (dag: string) => `/Date(${Date.parse(`${dag}T12:00:00Z`)})/`;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        antwoord({
          d: url.includes("GetRankAndTrafficStats")
            ? [{ Date: d("2026-12-27"), Impressions: 50, Clicks: 2 }]
            : [{ Date: d("2026-12-25"), Query: "nu", Impressions: 10 }, { Date: d("2025-08-01"), Query: "toen", Impressions: 10 }],
        }),
      ),
    );
    const { rapport } = await bingRapport(365, nu);
    expect(rapport?.lijstBereik.vergelijkbaar).toBe(false);
    expect(rapport?.zoektermen.map((r) => r.sleutel)).toEqual(["nu"]);
  });

  it("de sleutel staat nooit in de melding", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Promise.reject(new Error(`fout bij ${url}`))));
    const uit = await bingRapport(28, nu);
    expect(uit.melding).toBe("Bing is nu niet bereikbaar.");
  });
});

describe("eigen meting en de bewaartermijn", () => {
  it("12 maanden is niet te vergelijken, 90 dagen wel", async () => {
    const nu = new Date("2026-12-29T12:00:00Z");
    expect((await eigenZoekRapport(365, nu))?.bereik.vergelijkbaar).toBe(false);
    expect((await eigenZoekRapport(90, nu))?.bereik.vergelijkbaar).toBe(true);
  });
});

describe("welke herkomst een zoekmachine is", () => {
  it("inloggen met Google en de Gmail-app tellen niet", () => {
    expect(zoekmachineVan("www.google.nl")).toBe("Google");
    expect(zoekmachineVan("com.google.android.googlequicksearchbox")).toBe("Google");
    expect(zoekmachineVan("www.bing.com")).toBe("Bing");
    expect(zoekmachineVan("duckduckgo.com")).toBe("DuckDuckGo");
    for (const h of ["accounts.google.com", "com.google.android.gm", "mail.google.com", "mail.yahoo.com", "zekerflex.com", "facebook.com", null]) {
      expect(zoekmachineVan(h), String(h)).toBeNull();
    }
  });
});
