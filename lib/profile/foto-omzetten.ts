import sharp, { type Sharp } from "sharp";
import { AppError } from "@/lib/errors";

// ---------------------------------------------------------------------------
// Elke foto omzetten naar een gewone JPG of PNG (29 dec 2026, eigenaar: "zorg dat elke type bestand als foto kan
// worden geaccepteerd"). Tot nu toe nam de upload alleen JPG, PNG, WebP, GIF en AVIF tot 8 MB aan, en bewaarde
// hij het bestand zoals het kwam. Een foto van een iPhone (HEIC) werd daardoor stil geweigerd, en een foto van
// 8 MB ging op volle grootte naar elke kluskaart.
// Nu: sharp leest JPG, PNG, WebP, GIF (eerste beeld), AVIF, TIFF, SVG en HEIF/AVIF; een HEIC-foto (HEVC, wat sharp
// zonder betaalde codec niet kan) gaat via heic-decode. Daarna rechtop gezet volgens de EXIF, hooguit 1600 px,
// zonder metadata (geen GPS). Een doorzichtig logo blijft PNG; al het andere wordt JPG.
// ---------------------------------------------------------------------------

export const FOTO_MAX_ZIJDE = 1600;
/** Grens voor het origineel: een HEIC-foto komt onverkleind binnen (de browser kan hem niet lezen). */
export const FOTO_MAX_BYTES = 25 * 1024 * 1024;
const MAX_PIXELS = 120_000_000;

export interface OmgezetteFoto {
  bytes: Buffer;
  mimeType: "image/jpeg" | "image/png";
  extensie: "jpg" | "png";
}

/** HEIC/HEIF herkennen aan het ftyp-blok (byte 4–11), niet aan de naam of het type dat de browser opgeeft. */
export function isHeic(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const kop = Buffer.from(bytes.subarray(4, 12)).toString("latin1");
  return /^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(kop);
}

async function naarUitvoer(invoer: Sharp): Promise<OmgezetteFoto> {
  const beeld = invoer.rotate().resize({ width: FOTO_MAX_ZIJDE, height: FOTO_MAX_ZIJDE, fit: "inside", withoutEnlargement: true });
  const meta = await beeld.clone().metadata();
  // alleen PNG als er echt iets doorzichtig is (een PNG-foto zonder doorzichtige pixels wordt gewoon JPG)
  const doorzichtig = meta.hasAlpha ? !(await beeld.clone().stats()).isOpaque : false;
  if (doorzichtig) {
    return { bytes: await beeld.png({ compressionLevel: 9 }).toBuffer(), mimeType: "image/png", extensie: "png" };
  }
  const jpg = await beeld.flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return { bytes: jpg, mimeType: "image/jpeg", extensie: "jpg" };
}

async function viaHeicDecode(bytes: Buffer): Promise<OmgezetteFoto> {
  const { default: decode } = await import("heic-decode");
  const px = await decode({ buffer: bytes });
  const raw = Buffer.from(px.data.buffer, px.data.byteOffset, px.data.byteLength);
  return naarUitvoer(sharp(raw, { raw: { width: px.width, height: px.height, channels: 4 }, limitInputPixels: MAX_PIXELS }));
}

/**
 * Een geüploade foto, in welk formaat ook, als JPG of PNG van hooguit 1600 px. Is het geen foto die we kunnen
 * lezen, dan een validatiefout (422) met een zin die de gebruiker begrijpt.
 */
export async function zetFotoOm(bytes: Buffer): Promise<OmgezetteFoto> {
  if (bytes.length === 0) throw AppError.validation("Leeg bestand");
  if (bytes.length > FOTO_MAX_BYTES) throw AppError.validation("Deze foto is te groot (max 25 MB)");
  try {
    const meta = await sharp(bytes, { limitInputPixels: MAX_PIXELS }).metadata();
    // een SVG heeft geen vaste pixelmaat: zo scherp tekenen dat de langste zijde ±1600 px wordt
    const dichtheid =
      meta.format === "svg" && meta.width && meta.height
        ? Math.min(2400, Math.max(72, Math.round((72 * FOTO_MAX_ZIJDE) / Math.max(meta.width, meta.height))))
        : undefined;
    return await naarUitvoer(
      sharp(bytes, { failOn: "none", limitInputPixels: MAX_PIXELS, animated: false, ...(dichtheid ? { density: dichtheid } : {}) }),
    );
  } catch {
    if (isHeic(bytes)) {
      try {
        return await viaHeicDecode(bytes);
      } catch {
        // valt door naar de fout hieronder
      }
    }
    throw AppError.validation("Dit bestand kunnen we niet als foto lezen. Probeer een andere foto.");
  }
}
