import { storeUpload, readUpload } from "@/lib/storage/local";
import { zetFotoOm } from "@/lib/profile/foto-omzetten";

// ---------------------------------------------------------------------------
// Profile & organisation images (avatars, company photos). Bytes go through
// the shared Upload store (local disk or S3 per STORAGE_BACKEND) — was its
// own local-disk implementation, unreliable on Vercel's serverless functions.
// Served to any signed-in user (photos are public within the platform).
// ---------------------------------------------------------------------------

/**
 * Elk soort foto (ook HEIC van een iPhone, TIFF, SVG of een foto van 20 MB): eerst omgezet naar een JPG of PNG
 * van hooguit 1600 px (lib/profile/foto-omzetten.ts, 29 dec 2026). Het type dat de browser opgeeft telt niet:
 * Windows geeft bij .heic vaak niets mee; wat sharp niet kan lezen, wordt een nette 422.
 */
export async function storeProfileImage(input: {
  filename: string;
  mimeType: string;
  bytes: Buffer;
}): Promise<{ id: string; mimeType: string }> {
  const foto = await zetFotoOm(input.bytes);
  const naam = `${input.filename.replace(/\.[^.]+$/, "").slice(0, 80) || "foto"}.${foto.extensie}`;
  const stored = await storeUpload({ filename: naam, mimeType: foto.mimeType, bytes: foto.bytes });
  return { id: stored.id, mimeType: stored.mimeType };
}

export async function readProfileImage(
  id: string,
): Promise<{ bytes: Buffer; mimeType: string } | null> {
  try {
    const file = await readUpload(id);
    return { bytes: file.bytes, mimeType: file.mimeType };
  } catch {
    return null;
  }
}
