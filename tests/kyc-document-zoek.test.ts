import { describe, expect, it } from "vitest";
import { kaderInVideo, type Rechthoek } from "@/lib/kyc/camera-live";
import { documentGrootGenoeg, documentUitBand, overlap, vakRondDocument, verplaats, zoekCodeBand } from "@/lib/kyc/document-zoek";

// De camera zoekt het document zelf (lib/kyc/document-zoek.ts). Getest op nagemaakte beelden: een lichte kaart met
// regels "tekst" op een rommelige ondergrond. Echte documenten zijn hier niet: de maten blijven een eerste instelling.

const B = 320;
const H = 427;

/** Vaste "toevals"getallen, zodat de test elke keer hetzelfde beeld maakt. */
function teller(zaad: number): () => number {
  let s = zaad >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function leeg(waarde: number, ruis: number, zaad = 7): Uint8Array {
  const r = teller(zaad);
  const g = new Uint8Array(B * H);
  for (let i = 0; i < g.length; i++) g[i] = Math.max(0, Math.min(255, Math.round(waarde + (r() - 0.5) * 2 * ruis)));
  return g;
}

function vlak(g: Uint8Array, x: number, y: number, w: number, h: number, waarde: number): void {
  for (let yy = Math.max(0, Math.round(y)); yy < Math.min(H, Math.round(y + h)); yy++)
    for (let xx = Math.max(0, Math.round(x)); xx < Math.min(B, Math.round(x + w)); xx++) g[yy * B + xx] = waarde;
}

/** Een regel tekst: smalle donkere streepjes met wisselende tussenruimte. */
function regel(g: Uint8Array, x: number, y: number, w: number, h: number, zaad: number): void {
  const r = teller(zaad);
  let xx = x;
  while (xx < x + w) {
    const dik = 1 + Math.round(r());
    vlak(g, xx, y, dik, h, 35);
    xx += dik + 1 + Math.round(r());
  }
}

/** Een document van `docB` breed met de linkerbovenhoek op (x, y); geeft terug waar de band met de code ligt. */
function document(g: Uint8Array, x: number, y: number, docB: number, regels: 2 | 3): { band: Rechthoek; doc: Rechthoek } {
  const docH = docB / (regels === 2 ? 1.42 : 1.586);
  vlak(g, x, y, docB, docH, 215);
  // pasfoto en een paar korte regels tekst (naam, nummer): niet de code
  if (regels === 2) {
    vlak(g, x + docB * 0.06, y + docH * 0.2, docB * 0.25, docH * 0.42, 90);
    regel(g, x + docB * 0.4, y + docH * 0.25, docB * 0.25, 3, 11);
    regel(g, x + docB * 0.4, y + docH * 0.4, docB * 0.2, 3, 12);
  }
  const lijnH = Math.max(3, Math.round(docB * 0.02));
  const stap = Math.round(docB * 0.05);
  const bandB = docB * 0.9;
  const bandX = x + docB * 0.05;
  const onder = y + docH - docB * 0.03;
  const bandY = onder - ((regels - 1) * stap + lijnH);
  for (let i = 0; i < regels; i++) regel(g, bandX, bandY + i * stap, bandB, lijnH, 100 + i);
  return { band: { x: bandX, y: bandY, w: bandB, h: (regels - 1) * stap + lijnH }, doc: { x, y, w: docB, h: docH } };
}

describe("de band met de code zoeken", () => {
  it("vindt de twee regels van een paspoort, ook als het document niet in het midden ligt", () => {
    for (const [x, y, docB] of [
      [60, 150, 210],
      [15, 40, 240],
      [90, 250, 200],
    ] as const) {
      const g = leeg(95, 6);
      const { band } = document(g, x, y, docB, 2);
      const gevonden = zoekCodeBand(g, B, H);
      expect(gevonden, `document op ${x},${y}`).not.toBeNull();
      expect(Math.abs(gevonden!.x + gevonden!.w / 2 - (band.x + band.w / 2)), "midden").toBeLessThan(10);
      expect(Math.abs(gevonden!.y + gevonden!.h / 2 - (band.y + band.h / 2)), "hoogte").toBeLessThan(8);
      expect(gevonden!.w / band.w, "breedte").toBeGreaterThan(0.8);
      expect(gevonden!.w / band.w, "breedte").toBeLessThan(1.25);
    }
  });

  it("vindt de drie regels op de achterkant van een ID-kaart", () => {
    const g = leeg(70, 5);
    const { band } = document(g, 40, 120, 230, 3);
    const gevonden = zoekCodeBand(g, B, H);
    expect(gevonden).not.toBeNull();
    expect(Math.abs(gevonden!.y + gevonden!.h / 2 - (band.y + band.h / 2))).toBeLessThan(8);
    expect(gevonden!.w / band.w).toBeGreaterThan(0.8);
  });

  it("vindt niets op een leeg beeld, in ruis of in een te klein beeld", () => {
    expect(zoekCodeBand(leeg(120, 0), B, H)).toBeNull();
    expect(zoekCodeBand(leeg(120, 4), B, H)).toBeNull();
    expect(zoekCodeBand(new Uint8Array(100), 10, 10)).toBeNull();
  });

  it("ziet een hoog vlak met strepen (een hek, een toetsenbord over het hele beeld) niet als de code", () => {
    const g = leeg(100, 3);
    for (let x = 20; x < 300; x += 4) vlak(g, x, 30, 2, 360, 30);
    expect(zoekCodeBand(g, B, H)).toBeNull();
  });
});

describe("van de band naar het document en het vak eromheen", () => {
  it("het document uit de band ligt op het echte document", () => {
    const g = leeg(95, 6);
    const { doc } = document(g, 60, 150, 210, 2);
    const band = zoekCodeBand(g, B, H);
    expect(band).not.toBeNull();
    const gevonden = documentUitBand(band!);
    // het kader is lager dan een paspoort: de onderkant en de breedte moeten kloppen
    expect(Math.abs(gevonden.w - doc.w) / doc.w).toBeLessThan(0.2);
    expect(Math.abs(gevonden.x + gevonden.w / 2 - (doc.x + doc.w / 2))).toBeLessThan(10);
    expect(Math.abs(gevonden.y + gevonden.h - (doc.y + doc.h))).toBeLessThan(12);
  });

  it("in het vak rond het document ligt het document precies op de plek van het kader", () => {
    const doc: Rechthoek = { x: 400, y: 900, w: 880, h: 880 / 1.586 };
    const vak = vakRondDocument(doc);
    expect(vak.w / vak.h).toBeCloseTo(3 / 4, 5);
    const kader = kaderInVideo(Math.round(vak.w), Math.round(vak.h));
    expect(kader).not.toBeNull();
    const inVak = verplaats(doc, 1, -vak.x, -vak.y);
    expect(overlap(inVak, kader!)).toBeGreaterThan(0.97);
  });

  it("te ver weg is te klein om te lezen", () => {
    expect(documentGrootGenoeg({ x: 0, y: 0, w: 100, h: 60 }, 320)).toBe(false);
    expect(documentGrootGenoeg({ x: 0, y: 0, w: 200, h: 120 }, 320)).toBe(true);
    expect(documentGrootGenoeg({ x: 0, y: 0, w: 200, h: 120 }, 0)).toBe(false);
  });

  it("overlap en verplaatsen rekenen zoals verwacht", () => {
    const a: Rechthoek = { x: 0, y: 0, w: 10, h: 10 };
    expect(overlap(a, a)).toBe(1);
    expect(overlap(a, { x: 20, y: 20, w: 5, h: 5 })).toBe(0);
    expect(overlap(a, { x: 5, y: 0, w: 10, h: 10 })).toBeCloseTo(1 / 3, 5);
    expect(verplaats(a, 2, 3, 4)).toEqual({ x: 3, y: 4, w: 20, h: 20 });
  });
});
