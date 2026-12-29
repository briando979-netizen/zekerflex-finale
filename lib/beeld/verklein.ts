// ---------------------------------------------------------------------------
// Foto's kiezen en verkleinen in de browser (29 dec 2026, eigenaar: "zorg dat elke type bestand als foto kan worden
// geaccepteerd"). Puur bestand zonder imports: mag in elk clientonderdeel.
// De server zet daarna alles nog eens om (lib/profile/foto-omzetten.ts), ook wat de browser zelf niet kan lezen
// (HEIC van een iPhone in Chrome of Edge).
// ---------------------------------------------------------------------------

/** Voor `<input type="file" accept=…>`: alle foto's, plus de extensies die Windows niet altijd onder image/* rekent. */
export const FOTO_ACCEPT = "image/*,.heic,.heif,.avif,.jfif,.webp,.bmp,.tif,.tiff,.ico,.svg";

/** De langste zijde na het verkleinen in de browser; de server houdt 1600 px aan. */
const MAX_ZIJDE = 2000;

/**
 * Elke foto die de browser zelf kan lezen (JPG, PNG, WebP, GIF, AVIF, BMP, ICO, SVG, en HEIC in Safari) verkleinen
 * tot hooguit 2000 px, rechtop gezet. JPG en HEIC worden JPG; de rest PNG, zodat een doorzichtig logo doorzichtig
 * blijft. Lukt dat niet, dan gaat het origineel mee en zet de server het om.
 */
export async function verkleinFoto(bestand: File): Promise<File> {
  if (typeof document === "undefined") return bestand;
  const url = URL.createObjectURL(bestand);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const b = img.naturalWidth;
    const h = img.naturalHeight;
    if (!b || !h) return bestand;
    const svg = /svg/i.test(bestand.type) || /\.svg$/i.test(bestand.name);
    // een SVG heeft geen vaste pixelmaat: op volle grootte tekenen, de rest alleen verkleinen
    const schaal = svg ? MAX_ZIJDE / Math.max(b, h) : Math.min(1, MAX_ZIJDE / Math.max(b, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(b * schaal));
    canvas.height = Math.max(1, Math.round(h * schaal));
    const ctx = canvas.getContext("2d");
    if (!ctx) return bestand;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const alsJpg = /jpe?g|heic|heif/i.test(bestand.type) || /\.(jpe?g|jfif|heic|heif)$/i.test(bestand.name);
    const type = alsJpg ? "image/jpeg" : "image/png";
    const blob = await new Promise<Blob | null>((klaar) => canvas.toBlob(klaar, type, 0.9));
    if (!blob) return bestand;
    const naam = (bestand.name.replace(/\.[^.]+$/, "") || "foto") + (alsJpg ? ".jpg" : ".png");
    return new File([blob], naam, { type });
  } catch {
    return bestand;
  } finally {
    URL.revokeObjectURL(url);
  }
}
