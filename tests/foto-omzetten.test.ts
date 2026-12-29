import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { readFileSync } from "node:fs";

// 29 dec 2026 (eigenaar: "zorg dat elke type bestand als foto kan worden geaccepteerd"): elke foto wordt een JPG of
// PNG van hooguit 1600 px, rechtop, en een HEIC-foto van een iPhone gaat via heic-decode (hier nagemaakt).
vi.mock("heic-decode", () => ({
  default: async () => ({ width: 4, height: 2, data: new Uint8ClampedArray(4 * 2 * 4).fill(255) }),
}));

import { FOTO_MAX_ZIJDE, isHeic, zetFotoOm } from "@/lib/profile/foto-omzetten";
import { AppError } from "@/lib/errors";

const vlak = (b: number, h: number, kanalen: 3 | 4, alpha = 255) =>
  sharp({ create: { width: b, height: h, channels: kanalen, background: { r: 20, g: 120, b: 90, alpha: alpha / 255 } } });

describe("zetFotoOm", () => {
  it("verkleint een grote foto tot hooguit 1600 px en maakt er een JPG van", async () => {
    const groot = await vlak(2400, 1800, 3).webp().toBuffer();
    const uit = await zetFotoOm(groot);
    expect(uit.mimeType).toBe("image/jpeg");
    expect(uit.extensie).toBe("jpg");
    const m = await sharp(uit.bytes).metadata();
    expect(m.format).toBe("jpeg");
    expect(m.width).toBe(FOTO_MAX_ZIJDE);
    expect(m.height).toBe(1200);
  });

  it("maakt een kleine foto nooit groter", async () => {
    const klein = await vlak(300, 200, 3).png().toBuffer();
    const m = await sharp((await zetFotoOm(klein)).bytes).metadata();
    expect([m.width, m.height]).toEqual([300, 200]);
  });

  it("houdt een doorzichtig logo doorzichtig (PNG)", async () => {
    const logo = await vlak(400, 100, 4, 0).png().toBuffer();
    const uit = await zetFotoOm(logo);
    expect(uit.mimeType).toBe("image/png");
    expect((await sharp(uit.bytes).metadata()).hasAlpha).toBe(true);
  });

  it("maakt van een PNG zonder doorzichtige pixels gewoon een JPG", async () => {
    const png = await vlak(400, 300, 4, 255).png().toBuffer();
    expect((await zetFotoOm(png)).mimeType).toBe("image/jpeg");
  });

  it("zet een liggend opgeslagen telefoonfoto rechtop (EXIF) en laat de metadata weg", async () => {
    const telefoon = await vlak(400, 200, 3).jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const m = await sharp((await zetFotoOm(telefoon)).bytes).metadata();
    expect([m.width, m.height]).toEqual([200, 400]);
    expect(m.orientation).toBeUndefined();
    expect(m.exif).toBeUndefined();
  });

  it("leest ook TIFF, GIF en AVIF", async () => {
    for (const bron of [vlak(120, 80, 3).tiff(), vlak(120, 80, 3).gif(), vlak(120, 80, 3).avif()]) {
      const uit = await zetFotoOm(await bron.toBuffer());
      expect(uit.mimeType).toBe("image/jpeg");
    }
  });

  it("tekent een SVG-logo scherp op ±1600 px", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><rect width="100" height="50" fill="#0E5C4A"/></svg>');
    const m = await sharp((await zetFotoOm(svg)).bytes).metadata();
    expect(m.width).toBe(FOTO_MAX_ZIJDE);
    expect(m.height).toBe(800);
  });

  it("zet een HEIC-foto (iPhone) om via heic-decode", async () => {
    const heic = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic", "latin1"), Buffer.alloc(64, 7)]);
    expect(isHeic(heic)).toBe(true);
    const uit = await zetFotoOm(heic);
    expect(uit.mimeType).toBe("image/jpeg");
    expect((await sharp(uit.bytes).metadata()).width).toBe(4);
  });

  it("geeft een nette 422 voor iets wat geen foto is, en voor een leeg bestand", async () => {
    for (const bytes of [Buffer.from("dit is geen foto, maar tekst"), Buffer.alloc(0)]) {
      const fout = await zetFotoOm(bytes).catch((e: unknown) => e);
      expect(fout).toBeInstanceOf(AppError);
      expect((fout as AppError).status).toBe(422);
    }
  });
});

describe("isHeic", () => {
  it("herkent HEIC/HEIF aan het ftyp-blok, niet een JPG of PNG", async () => {
    expect(isHeic(Buffer.concat([Buffer.from([0, 0, 0, 28]), Buffer.from("ftypmif1", "latin1")]))).toBe(true);
    expect(isHeic(await vlak(10, 10, 3).jpeg().toBuffer())).toBe(false);
    expect(isHeic(await vlak(10, 10, 3).png().toBuffer())).toBe(false);
    expect(isHeic(Buffer.from([1, 2, 3]))).toBe(false);
  });
});

describe("de uploadknoppen voor foto's", () => {
  const lees = (p: string) => readFileSync(p, "utf8");
  it("nemen elk soort foto aan en verkleinen hem eerst in de browser", () => {
    for (const p of ["components/app/OrgProfileForm.tsx", "components/app/EmployerOnboardingWizard.tsx"]) {
      const s = lees(p);
      expect(s).toContain("accept={FOTO_ACCEPT}");
      expect(s).toContain("await verkleinFoto(");
      expect(s).not.toContain('accept="image/*"');
    }
    for (const p of ["components/app/AvatarUpload.tsx", "components/app/ProfielFotoKnop.tsx"]) {
      expect(lees(p)).not.toContain('accept="image/*"');
    }
    expect(lees("lib/beeld/verklein.ts")).toMatch(/\.heic/);
  });
  it("de opslag neemt geen vaste lijst formaten meer aan, maar zet om", () => {
    const s = lees("lib/profile/media.ts");
    expect(s).toContain("zetFotoOm(");
    expect(s).not.toMatch(/Alleen JPG/);
  });
});
