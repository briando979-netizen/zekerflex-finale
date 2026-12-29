import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const stand = vi.hoisted(() => ({ vlag: false, delen: false }));
vi.mock("@/lib/auth", () => ({ requirePrincipal: async () => ({ userId: "werker-1" }) }));
vi.mock("@/lib/prisma", () => ({ prisma: { freelancerProfile: { findUnique: async () => ({ user: { fullName: "Sanne de Vries" } }) } } }));
vi.mock("@/lib/flags", () => ({ featureEnabled: async () => stand.vlag }));
vi.mock("@/lib/passport/share", () => ({ isPassportPublic: async () => stand.delen }));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: async () => ({ ok: true }) }));

import { GET } from "@/app/api/me/paspoort/wallet/route";
import { maakZip } from "@/lib/boekhouding/export/zip";
import { walletConfig } from "@/lib/wallet/config";
import { maakManifest, maakPasJson } from "@/lib/wallet/pas";
import { walletWeg } from "@/lib/wallet/toestel";

const IDS = { passTypeId: "pass.com.zekerflex.werkpas", teamId: "TEAM123456" };
const GEGEVENS = { naam: "Sanne de Vries", referentie: "ZF-PAS-0A1B2C3D", paspoortUrl: "https://www.zekerflex.com/paspoort/abc.def" };
const ENV = ["APPLE_TEAM_ID", "APPLE_PASS_TYPE_ID", "APPLE_PASS_CERT_PEM", "APPLE_PASS_KEY_PEM", "APPLE_WWDR_PEM"] as const;

/** Leest de bestanden uit een zip zonder compressie (zoals maakZip hem schrijft). */
function leesZip(zip: Uint8Array): Map<string, Buffer> {
  const b = Buffer.from(zip);
  const uit = new Map<string, Buffer>();
  for (let o = 0; o + 30 <= b.length && b.readUInt32LE(o) === 0x04034b50; ) {
    const grootte = b.readUInt32LE(o + 18);
    const naamLengte = b.readUInt16LE(o + 26);
    const begin = o + 30 + naamLengte + b.readUInt16LE(o + 28);
    uit.set(b.toString("utf8", o + 30, o + 30 + naamLengte), b.subarray(begin, begin + grootte));
    o = begin + grootte;
  }
  return uit;
}

beforeEach(() => {
  stand.vlag = false;
  stand.delen = false;
  for (const naam of ENV) vi.stubEnv(naam, "");
});
afterEach(() => vi.unstubAllEnvs());

describe("pass.json", () => {
  it("heeft de verplichte velden en is een generieke pas met QR als delen aan staat", () => {
    const pas = maakPasJson(GEGEVENS, IDS);
    expect(pas).toMatchObject({
      formatVersion: 1,
      passTypeIdentifier: IDS.passTypeId,
      teamIdentifier: IDS.teamId,
      serialNumber: GEGEVENS.referentie,
      organizationName: "ZekerFlex",
      description: "Werkpaspoort ZekerFlex",
      logoText: "Werkpaspoort ZekerFlex",
    });
    expect(pas.generic.primaryFields[0]?.value).toBe("Sanne de Vries");
    expect(pas.generic.secondaryFields[0]?.value).toBe(GEGEVENS.referentie);
    expect(pas.barcodes).toEqual([
      { format: "PKBarcodeFormatQR", message: GEGEVENS.paspoortUrl, messageEncoding: "iso-8859-1", altText: GEGEVENS.referentie },
    ]);
  });

  it("zet geen QR en geen link op de pas als delen uit staat", () => {
    const pas = maakPasJson({ ...GEGEVENS, paspoortUrl: null }, IDS);
    expect("barcodes" in pas).toBe(false);
    expect(JSON.stringify(pas)).not.toContain("/paspoort/");
  });

  it("heeft alleen de afgesproken velden: geen persoonsgegevens en geen cijfers die verouderen", () => {
    const { generic } = maakPasJson(GEGEVENS, IDS);
    const sleutels = Object.values(generic).flat().map((v) => v.key);
    expect(sleutels).toEqual(["naam", "referentie", "uitleg"]);
    expect(JSON.stringify(generic)).not.toMatch(/BSN|IBAN|geboren|geboorte|nationaliteit|telefoon|adres|diensten|★/i);
  });
});

describe("manifest en zip", () => {
  it("manifest.json heeft de SHA-1 van elk bestand", () => {
    const inhoud = Buffer.from("abc");
    expect(JSON.parse(maakManifest([{ naam: "icon@2x.png", inhoud }]))).toEqual({ "icon@2x.png": "a9993e364706816aba3e25717850c26c9cd0d89d" });
  });

  it("de zip neemt namen met @ alleen met de optie aan en is weer te lezen", () => {
    const bestanden = [{ naam: "icon@3x.png", inhoud: Buffer.from("x") }];
    expect(() => maakZip(bestanden)).toThrow();
    expect(() => maakZip([{ naam: "../a@b", inhoud: Buffer.from("x") }], { apenstaartje: true })).toThrow();
    expect(leesZip(maakZip(bestanden, { apenstaartje: true })).get("icon@3x.png")?.toString()).toBe("x");
  });
});

describe("zonder certificaat", () => {
  it("walletConfig is null en de route geeft 404", async () => {
    stand.vlag = true;
    expect(walletConfig()).toBeNull();
    const res = await GET();
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("onleesbare waarden tellen niet als certificaat", () => {
    for (const naam of ENV) vi.stubEnv(naam, "-----BEGIN CERTIFICATE-----\nonzin\n-----BEGIN PRIVATE KEY-----");
    expect(walletConfig()).toBeNull();
  });
});

describe("wie de knop krijgt", () => {
  const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
  it("Safari op iPhone en Mac wel, andere browsers en Android niet", () => {
    expect(walletWeg(SAFARI, "")).toBe("knop");
    expect(walletWeg(MAC, "")).toBe("knop");
    expect(walletWeg(SAFARI.replace("Version/18.0", "CriOS/130.0"), "")).toBeNull();
    expect(walletWeg(MAC.replace("Version/18.0", "Chrome/130.0.0.0"), "")).toBeNull();
    expect(walletWeg("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36", "zf_app=1")).toBeNull();
  });
  it("de iPhone-app krijgt de uitleg in plaats van de knop", () => {
    expect(walletWeg(SAFARI, "zf_app=1; zf_app_ios=1")).toBe("safari");
    expect(walletWeg("Mozilla/5.0 (iPhone) ZekerFlexApp-iOS/1.0.3", "")).toBe("safari");
  });
});

// Echt ondertekenen met een zelfgemaakt proefcertificaat: alleen als openssl er is.
const heeftOpenssl = (() => {
  try {
    execFileSync("openssl", ["version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

describe.skipIf(!heeftOpenssl)("de getekende pas (proefcertificaat)", () => {
  let map = "";
  const pem: Record<string, string> = {};
  const ssl = (args: string[]) => execFileSync("openssl", args, { cwd: map, stdio: "pipe" });

  beforeAll(() => {
    map = mkdtempSync(path.join(tmpdir(), "zf-wallet-test-"));
    ssl(["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=proef-wwdr", "-keyout", "wwdr-key.pem", "-out", "wwdr.pem"]);
    ssl(["req", "-newkey", "rsa:2048", "-nodes", "-subj", "/CN=proef-pas", "-keyout", "pas-key.pem", "-out", "pas.csr"]);
    ssl(["x509", "-req", "-in", "pas.csr", "-CA", "wwdr.pem", "-CAkey", "wwdr-key.pem", "-CAcreateserial", "-days", "2", "-out", "pas.pem"]);
    pem.cert = readFileSync(path.join(map, "pas.pem"), "utf8");
    pem.sleutel = readFileSync(path.join(map, "pas-key.pem"), "utf8");
    pem.wwdr = readFileSync(path.join(map, "wwdr.pem"), "utf8");
  }, 60_000);
  afterAll(() => rmSync(map, { recursive: true, force: true }));

  const zetOmgeving = () => {
    vi.stubEnv("APPLE_TEAM_ID", IDS.teamId);
    vi.stubEnv("APPLE_PASS_TYPE_ID", IDS.passTypeId);
    vi.stubEnv("APPLE_PASS_CERT_PEM", Buffer.from(pem.cert ?? "").toString("base64"));
    vi.stubEnv("APPLE_PASS_KEY_PEM", (pem.sleutel ?? "").replace(/\n/g, "\\n"));
    vi.stubEnv("APPLE_WWDR_PEM", pem.wwdr ?? "");
  };
  const eigenMappen = async () => (await readdir(tmpdir())).filter((n) => /^zf-wallet-(?!test-)/.test(n));

  it("walletConfig leest PEM en base64, en niet meer na het verlopen", () => {
    zetOmgeving();
    expect(walletConfig()).not.toBeNull();
    expect(walletConfig(Date.now() + 10 * 86_400_000)).toBeNull();
    vi.stubEnv("APPLE_PASS_KEY_PEM", readFileSync(path.join(map, "wwdr-key.pem"), "utf8"));
    expect(walletConfig(), "sleutel van een ander certificaat").toBeNull();
  });

  it("met de vlag uit geeft de route 404", async () => {
    zetOmgeving();
    expect((await GET()).status).toBe(404);
  });

  it("levert een pas waarvan de handtekening bij manifest.json hoort, en ruimt de tijdelijke map op", async () => {
    zetOmgeving();
    stand.vlag = true;
    stand.delen = true;
    const vooraf = (await eigenMappen()).length;
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/vnd.apple.pkpass");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="zekerflex-werkpas.pkpass"');
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect((await eigenMappen()).length).toBe(vooraf);

    const zip = leesZip(new Uint8Array(await res.arrayBuffer()));
    expect([...zip.keys()].sort()).toEqual(
      ["icon.png", "icon@2x.png", "icon@3x.png", "logo.png", "logo@2x.png", "logo@3x.png", "manifest.json", "pass.json", "signature"],
    );
    const manifest = JSON.parse(zip.get("manifest.json")!.toString()) as Record<string, string>;
    expect(Object.keys(manifest)).toHaveLength(7);
    for (const [naam, hash] of Object.entries(manifest)) expect(createHash("sha1").update(zip.get(naam)!).digest("hex"), naam).toBe(hash);
    expect(zip.get("icon@3x.png")!.readUInt32BE(16)).toBe(87); // breedte uit de PNG-kop
    const pas = JSON.parse(zip.get("pass.json")!.toString()) as { barcodes?: { message: string }[] };
    expect(pas.barcodes?.[0]?.message).toMatch(/\/paspoort\//);

    writeFileSync(path.join(map, "manifest.json"), zip.get("manifest.json")!);
    writeFileSync(path.join(map, "signature"), zip.get("signature")!);
    const verifieer = ["smime", "-verify", "-noverify", "-binary", "-inform", "DER", "-in", "signature", "-content", "manifest.json", "-out", "uit"];
    expect(() => ssl(verifieer)).not.toThrow();
    writeFileSync(path.join(map, "manifest.json"), "{}");
    expect(() => ssl(verifieer)).toThrow();
  }, 60_000);
});
