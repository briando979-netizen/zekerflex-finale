import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

// leesMrzVanFoto (lib/kyc/mrz-lezen.ts) zoekt de code nu ook zelf op in de foto (7 dec 2026). Een echte poging gaf "de
// code onderop het document is niet zeker gelezen": het document lag niet op een van de vaste plekken (de onderkant van
// de foto, het kader). De OCR is hier nagebootst: hij "ziet" de code alleen als de regels een flink deel van het beeld
// vullen, zoals in de uitsnede rond de gevonden band. De MRZ is het ICAO-voorbeeld (Utopia): verzonnen, geen BSN.

const TD1 = ["I<UTOD231458907<<<<<<<<<<<<<<<", "7408122F1204159UTO<<<<<<<<<<<6", "ERIKSSON<<ANNA<MARIA<<<<<<<<<<"].join("\n");

const ocr = vi.hoisted(() => ({ donker: [] as number[] }));
vi.mock("@/lib/ocr/engine", () => ({
  leesMrzTekst: async (png: Buffer) => {
    const { data } = await sharp(png).grayscale().raw().toBuffer({ resolveWithObject: true });
    let n = 0;
    for (const v of data) if (v < 60) n++;
    const deel = n / data.length;
    ocr.donker.push(deel);
    // een egaal vlak wordt na het oprekken van het contrast helemaal donker: dat is geen tekst
    return { tekst: deel > 0.03 && deel < 0.6 ? TD1 : "", ms: 1 };
  },
}));

import { leesMrzVanFoto } from "@/lib/kyc/mrz-lezen";

const NU = new Date("2026-11-12T18:00:00+01:00");

/** Een staande foto met een lichte kaart bovenin (dus niet in het kader en niet onderaan), met drie regels "code". */
async function fotoMetKaartBovenin(): Promise<Buffer> {
  const B = 1200;
  const H = 1600;
  const docB = 760;
  const docH = Math.round(docB / 1.586);
  const x = 300;
  const y = 70;
  const strepen: string[] = [];
  const bandB = docB * 0.89;
  for (let r = 0; r < 3; r++) {
    const ry = y + docH - docB * 0.135 + (r - 1) * docB * 0.074 - 8;
    for (let i = 0; i < 60; i++) strepen.push(`<rect x="${(x + (docB - bandB) / 2 + (i * bandB) / 60).toFixed(1)}" y="${ry.toFixed(1)}" width="${(bandB / 120).toFixed(1)}" height="16" fill="#111"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${B}" height="${H}"><rect width="${B}" height="${H}" fill="#8a8a8a"/><rect x="${x}" y="${y}" width="${docB}" height="${docH}" fill="#ececec"/>${strepen.join("")}</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer();
}

beforeEach(() => {
  ocr.donker.length = 0;
});

describe("de eindcontrole zoekt de code zelf op in de foto", () => {
  it("een kaart bovenin de foto: de vaste plekken missen hem, de gezochte uitsnede leest hem als derde poging", async () => {
    const r = await leesMrzVanFoto(await fotoMetKaartBovenin(), NU);
    expect(r.uitslag?.geldig).toBe(true);
    expect(r.pogingen).toBe(3);
    // de eerste twee (onderkant van de foto, het kader) zien de regels niet; de derde wel
    expect(ocr.donker[0]).toBeLessThan(0.03);
    expect(ocr.donker[1]).toBeLessThan(0.03);
    expect(ocr.donker[2]).toBeGreaterThan(0.03);
  });

  it("zonder code in beeld slaat de gezochte uitsnede zichzelf over en blijft het bij de vaste pogingen", async () => {
    const leeg = await sharp({ create: { width: 1200, height: 1600, channels: 3, background: "#c8c8c8" } }).jpeg().toBuffer();
    const r = await leesMrzVanFoto(leeg, NU);
    expect(r.uitslag).toBeNull();
    expect(r.pogingen).toBe(9);
  });
});
