import { generateKeyPairSync, verify } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eigenDomeinVan, mapsConfig, mapsToken } from "@/lib/apple/kaart";
import { es256Jwt } from "@/lib/apple/sleutel";
import { appleKaartLink } from "@/lib/geo/apple-link";
import { buildContentSecurityPolicy } from "@/lib/security/csp";
import { uitsnedeBijZoom } from "@/components/kaart/apple-motor";

const vlag = vi.hoisted(() => ({ aan: true }));
vi.mock("@/lib/flags", () => ({ featureEnabled: async (k: string) => k === "apple-kaart" && vlag.aan }));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: async () => undefined }));
vi.mock("@/lib/i18n/server", () => ({ getLocale: async () => "pl" }));

import { GET } from "@/app/api/kaart/apple/route";

// De Apple-kaart (29 dec 2026): zonder sleutel verandert er niets; met sleutel een kort bewijs, alleen voor eigen domeinen.
const paar = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pem = paar.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const deel = (jwt: string, i: number): Record<string, unknown> => JSON.parse(Buffer.from(jwt.split(".")[i] ?? "", "base64url").toString("utf8"));

function zetSleutel(): void {
  vi.stubEnv("APPLE_TEAM_ID", "TEAM123456");
  vi.stubEnv("APPLE_MAPS_KEY_ID", "KEY1234567");
  vi.stubEnv("APPLE_MAPS_KEY_P8", Buffer.from(pem).toString("base64"));
}
const vraag = (koppen: Record<string, string>) => GET(new Request("http://app:3000/api/kaart/apple", { headers: koppen }));

beforeEach(() => {
  vlag.aan = true;
  vi.stubEnv("APPLE_TEAM_ID", "");
  vi.stubEnv("APPLE_MAPS_KEY_ID", "");
  vi.stubEnv("APPLE_MAPS_KEY_P8", "");
  vi.stubEnv("APP_BASE_URL", "https://zekerflex.com");
});
afterEach(() => vi.unstubAllEnvs());

describe("Apple-kaart: toegangsbewijs", () => {
  it("zonder sleutel geen instellingen", () => {
    expect(mapsConfig()).toBeNull();
  });

  it("tekent kop en inhoud zoals Apple vraagt, een half uur geldig, voor één domein", () => {
    zetSleutel();
    const config = mapsConfig();
    if (!config) throw new Error("geen config");
    const nu = Date.parse("2026-12-29T12:00:00Z");
    const jwt = mapsToken(config, "zekerflex.com", nu);
    expect(deel(jwt, 0)).toEqual({ alg: "ES256", kid: "KEY1234567", typ: "JWT" });
    expect(deel(jwt, 1)).toEqual({ iss: "TEAM123456", iat: nu / 1000, exp: nu / 1000 + 1800, scope: "mapkit_js", origin: "zekerflex.com" });
    const [kop, romp, handtekening] = jwt.split(".");
    expect(verify("sha256", Buffer.from(`${kop}.${romp}`), { key: paar.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(handtekening ?? "", "base64url"))).toBe(true);
  });

  it("inloggen en pushmeldingen houden hun kop zonder typ", () => {
    expect(deel(es256Jwt(paar.privateKey, "K", {}), 0)).toEqual({ alg: "ES256", kid: "K" });
  });

  it("kent alleen de eigen domeinen, uit de koppen van de proxy", () => {
    expect(eigenDomeinVan(new Headers({ host: "app:3000", "x-forwarded-host": "www.zekerflex.com" }))).toBe("www.zekerflex.com");
    expect(eigenDomeinVan(new Headers({ host: "zekerflex.com:443" }))).toBe("zekerflex.com");
    expect(eigenDomeinVan(new Headers({ host: "kwaad.example" }))).toBeNull();
    expect(eigenDomeinVan(new Headers({ host: "zekerflex.com.kwaad.example" }))).toBeNull();
    expect(eigenDomeinVan(new Headers())).toBeNull();
  });
});

describe("Apple-kaart: GET /api/kaart/apple", () => {
  it("uit zonder sleutel, met de vlag uit en bij een vreemde host", async () => {
    expect(await (await vraag({ host: "zekerflex.com" })).json()).toEqual({ aan: false });
    zetSleutel();
    vlag.aan = false;
    expect(await (await vraag({ host: "zekerflex.com" })).json()).toEqual({ aan: false });
    vlag.aan = true;
    expect(await (await vraag({ host: "kwaad.example" })).json()).toEqual({ aan: false });
  });

  it("aan: bewijs voor het domein van de bezoeker, zijn taal, niets in een cache", async () => {
    zetSleutel();
    const res = await vraag({ host: "app:3000", "x-forwarded-host": "zekerflex.com" });
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const d = (await res.json()) as { aan: boolean; token: string; taal: string };
    expect(d.aan).toBe(true);
    expect(d.taal).toBe("pl");
    expect(deel(d.token, 1).origin).toBe("zekerflex.com");
  });
});

describe("Apple-kaart: Content-Security-Policy", () => {
  const regel = (csp: string, naam: string) => csp.split("; ").find((r) => r.startsWith(`${naam} `)) ?? "";
  const bouw = () => buildContentSecurityPolicy({ dev: false, nonce: "abc", pathname: "/dashboard/klussen/x" });

  it("zonder sleutel niets van Apple en geen wasm", () => {
    const csp = bouw();
    expect(csp).not.toMatch(/apple|wasm/);
    expect(regel(csp, "worker-src")).toBe("worker-src 'self'");
    expect(regel(csp, "img-src")).toBe("img-src 'self' data: blob:");
    expect(regel(csp, "connect-src")).toBe("connect-src 'self' https://api.stripe.com");
  });

  it("met sleutel precies Apples bronnen, frame-src ongewijzigd", () => {
    const zonder = bouw();
    zetSleutel();
    const csp = bouw();
    expect(regel(csp, "script-src")).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic' 'wasm-unsafe-eval'");
    expect(regel(csp, "img-src")).toBe("img-src 'self' data: blob: https://*.apple-mapkit.com");
    expect(regel(csp, "connect-src")).toBe("connect-src 'self' https://api.stripe.com https://*.apple-mapkit.com blob:");
    expect(regel(csp, "worker-src")).toBe("worker-src 'self' https://*.apple-mapkit.com blob:");
    expect(regel(csp, "frame-src")).toBe(regel(zonder, "frame-src"));
  });
});

describe("Apple-kaart: links en uitsnede", () => {
  it("opent een plek in Apple Kaarten, met naam als die er is", () => {
    expect(appleKaartLink(52.1, 5.2)).toBe("https://maps.apple.com/place?coordinate=52.1,5.2");
    expect(appleKaartLink(52.1, 5.2, "Jan & Zn")).toBe("https://maps.apple.com/place?coordinate=52.1,5.2&name=Jan%20%26%20Zn");
    expect(appleKaartLink(52.1, 5.2, "  ")).toBe("https://maps.apple.com/place?coordinate=52.1,5.2");
  });

  it("toont op zoom 15 een paar honderd meter, en elk niveau verder de helft", () => {
    const a = uitsnedeBijZoom(52, 5, 15, 360, 180);
    expect(a.span.latitudeDelta).toBeGreaterThan(0.002);
    expect(a.span.latitudeDelta).toBeLessThan(0.003);
    expect(uitsnedeBijZoom(52, 5, 16, 360, 180).span.latitudeDelta).toBeCloseTo(a.span.latitudeDelta / 2, 8);
  });
});
