import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

// ---------------------------------------------------------------------------
// AES-256-GCM for secrets the platform must be able to read back, such as a
// connected mailbox's app password. The key is derived per purpose from
// AUTH_SECRET: a leaked database alone reveals nothing, and a ciphertext
// sealed for one purpose won't open as another. Rotating AUTH_SECRET makes
// stored secrets unreadable — the owner reconnects.
// ---------------------------------------------------------------------------

function keyFor(purpose: string, secret: string = env.AUTH_SECRET): Buffer {
  return createHash("sha256").update(`zf-sealed:${purpose}:${secret}`).digest();
}

/** Vorige AUTH_SECRET's (komma-gescheiden in AUTH_SECRET_PREVIOUS), zodat een wissel niets onleesbaar maakt. */
function vorigeSleutels(): string[] {
  return (env.AUTH_SECRET_PREVIOUS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 32);
}

export function sealSecret(plain: string, purpose: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(purpose), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), body.toString("base64url")].join(".");
}

export function openSecret(sealed: string, purpose: string): string {
  const [version, iv, tag, body] = sealed.split(".");
  if (version !== "v1" || !iv || !tag || body === undefined) throw new Error("sealed secret: unknown format");
  let laatsteFout: unknown;
  for (const secret of [env.AUTH_SECRET, ...vorigeSleutels()]) {
    try {
      const decipher = createDecipheriv("aes-256-gcm", keyFor(purpose, secret), Buffer.from(iv, "base64url"));
      decipher.setAuthTag(Buffer.from(tag, "base64url"));
      return Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]).toString("utf8");
    } catch (e) {
      laatsteFout = e; // verkeerde sleutel (GCM-tag klopt niet): de volgende proberen
    }
  }
  throw laatsteFout instanceof Error ? laatsteFout : new Error("sealed secret: kan niet openen");
}

// ---------------------------------------------------------------------------
// Dezelfde AES-256-GCM voor bestanden (17 dec 2026, de video van de ID-controle, lib/kyc/video): bytes in, bytes uit.
// Opbouw: "ZFS1" (4 bytes) + iv (12) + tag (16) + versleutelde bytes. De sleutel hangt van het doel af, zoals hierboven:
// wat voor "id-video" verzegeld is, gaat niet open als iets anders. Een bestand van 16 MB gaat in één keer door het geheugen.
// ---------------------------------------------------------------------------

const BYTES_KOP = Buffer.from("ZFS1", "ascii");

export function sealBytes(plain: Buffer, purpose: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(purpose), iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([BYTES_KOP, iv, cipher.getAuthTag(), body]);
}

export function openBytes(sealed: Buffer, purpose: string): Buffer {
  if (sealed.length < 32 || !sealed.subarray(0, 4).equals(BYTES_KOP)) throw new Error("sealed bytes: unknown format");
  const iv = sealed.subarray(4, 16);
  const tag = sealed.subarray(16, 32);
  const body = sealed.subarray(32);
  let laatsteFout: unknown;
  for (const secret of [env.AUTH_SECRET, ...vorigeSleutels()]) {
    try {
      const decipher = createDecipheriv("aes-256-gcm", keyFor(purpose, secret), iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(body), decipher.final()]);
    } catch (e) {
      laatsteFout = e; // verkeerde sleutel (GCM-tag klopt niet): de volgende proberen
    }
  }
  throw laatsteFout instanceof Error ? laatsteFout : new Error("sealed bytes: kan niet openen");
}
