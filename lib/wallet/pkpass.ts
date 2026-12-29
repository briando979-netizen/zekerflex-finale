import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { maakZip } from "@/lib/boekhouding/export/zip";
import { maakManifest, maakPasJson, type PasBestand, type WerkpasGegevens } from "@/lib/wallet/pas";
import type { WalletConfig } from "@/lib/wallet/config";

// ---------------------------------------------------------------------------
// Maakt de .pkpass: pass.json, iconen, manifest.json en de handtekening daarover, in een zip.
// Ondertekenen met de openssl-opdracht uit de productie-image (node:crypto kent geen PKCS#7).
// De sleutel staat alleen even in een eigen tijdelijke map (mkdtemp: rechten 0700) die altijd
// wordt opgeruimd, en komt nooit in een log of foutmelding.
// ---------------------------------------------------------------------------

/** Maten in punten volgens Apple: icon 29x29, logo ten hoogste 50 hoog; @2x en @3x erbij. */
const BEELDEN: ReadonlyArray<readonly [string, number]> = [
  ["icon.png", 29],
  ["icon@2x.png", 58],
  ["icon@3x.png", 87],
  ["logo.png", 50],
  ["logo@2x.png", 100],
  ["logo@3x.png", 150],
];

async function beelden(): Promise<PasBestand[]> {
  const bron = await readFile(path.join(process.cwd(), "public", "icons", "icon-192.png"));
  return Promise.all(BEELDEN.map(async ([naam, maat]) => ({ naam, inhoud: await sharp(bron).resize(maat, maat).png().toBuffer() })));
}

const openssl = promisify(execFile);

/** De losstaande PKCS#7-handtekening (DER) over manifest.json. Geen shell, en alleen vaste argumenten. */
export async function ondertekenManifest(manifest: string, config: WalletConfig): Promise<Buffer> {
  const map = await mkdtemp(path.join(tmpdir(), "zf-wallet-"));
  try {
    const prive = { mode: 0o600 };
    await writeFile(path.join(map, "cert.pem"), config.certificaat, prive);
    await writeFile(path.join(map, "key.pem"), config.sleutel, prive);
    await writeFile(path.join(map, "wwdr.pem"), config.wwdr, prive);
    await writeFile(path.join(map, "manifest.json"), manifest, prive);
    await openssl(
      "openssl",
      ["smime", "-binary", "-sign", "-certfile", "wwdr.pem", "-signer", "cert.pem", "-inkey", "key.pem", "-in", "manifest.json", "-out", "signature", "-outform", "DER"],
      { cwd: map, timeout: 15_000 },
    );
    return await readFile(path.join(map, "signature"));
  } finally {
    await rm(map, { recursive: true, force: true });
  }
}

export async function maakPkpass(gegevens: WerkpasGegevens, config: WalletConfig): Promise<Uint8Array> {
  const bestanden: PasBestand[] = [
    { naam: "pass.json", inhoud: Buffer.from(JSON.stringify(maakPasJson(gegevens, config)), "utf8") },
    ...(await beelden()),
  ];
  const manifest = maakManifest(bestanden);
  const handtekening = await ondertekenManifest(manifest, config);
  return maakZip(
    [...bestanden, { naam: "manifest.json", inhoud: Buffer.from(manifest, "utf8") }, { naam: "signature", inhoud: handtekening }],
    { apenstaartje: true },
  );
}
