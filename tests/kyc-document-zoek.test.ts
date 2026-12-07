import { describe, expect, it } from "vitest";
import { kaderInVideo, type Rechthoek } from "@/lib/kyc/camera-live";
import {
  DOC_MAAT,
  alsScheef,
  bijnaGelijk,
  documentGrootGenoeg,
  hoeken,
  leesvakUitBand,
  overlap,
  paginaUitBand,
  vakRond,
  verplaats,
  verplaatsScheef,
  zoekCodeBand,
  type DocVorm,
} from "@/lib/kyc/document-zoek";

// De camera zoekt het document zelf (lib/kyc/document-zoek.ts). Getest op nagemaakte beelden: een lichte pagina of
// kaart met regels "tekst" op de plek die ICAO 9303 voorschrijft, op een rommelige ondergrond, recht en scheef.
// Echte documenten zijn hier niet: de maten blijven een eerste instelling.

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

/** Een document van `docB` breed met de linkerbovenhoek op (x, y), met de code waar ICAO hem zet. */
function document(g: Uint8Array, x: number, y: number, docB: number, vorm: DocVorm): { bandMidden: [number, number]; doc: Rechthoek } {
  const maat = DOC_MAAT[vorm];
  const docH = docB * maat.hoogte;
  vlak(g, x, y, docB, docH, 215);
  // pasfoto en een paar korte regels tekst (naam, nummer): niet de code
  if (vorm === "td3") {
    vlak(g, x + docB * 0.06, y + docH * 0.2, docB * 0.25, docH * 0.42, 90);
    regel(g, x + docB * 0.4, y + docH * 0.25, docB * 0.25, 3, 11);
    regel(g, x + docB * 0.4, y + docH * 0.4, docB * 0.2, 3, 12);
  }
  const regels = vorm === "td3" ? 2 : 3;
  const lijnH = Math.max(3, Math.round(docB * 0.02));
  const stap = docB * (vorm === "td3" ? 6.35 / 125 : 6.35 / 85.6);
  const bandB = docB * maat.regels;
  const bandX = x + (docB - bandB) / 2;
  const middenY = y + docH - maat.codeBoven * docB;
  for (let i = 0; i < regels; i++) regel(g, bandX, middenY + (i - (regels - 1) / 2) * stap - lijnH / 2, bandB, lijnH, 100 + i);
  return { bandMidden: [x + docB / 2, middenY], doc: { x, y, w: docB, h: docH } };
}

/** Draait het beeld om (cx, cy) over `hoek` radialen (positief = met de klok mee op het scherm). */
function draai(g: Uint8Array, hoek: number, cx: number, cy: number, achtergrond: number): Uint8Array {
  const uit = new Uint8Array(B * H).fill(achtergrond);
  const c = Math.cos(hoek);
  const z = Math.sin(hoek);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < B; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const bx = Math.round(cx + dx * c + dy * z);
      const by = Math.round(cy - dx * z + dy * c);
      if (bx >= 0 && bx < B && by >= 0 && by < H) uit[y * B + x] = g[by * B + bx] ?? achtergrond;
    }
  return uit;
}

describe("de band met de code zoeken", () => {
  it("vindt de twee regels van een paspoort, ook als het document niet in het midden ligt", () => {
    for (const [x, y, docB] of [
      [60, 150, 210],
      [15, 40, 240],
      [90, 250, 200],
    ] as const) {
      const g = leeg(95, 6);
      const { bandMidden } = document(g, x, y, docB, "td3");
      const gevonden = zoekCodeBand(g, B, H);
      expect(gevonden, `document op ${x},${y}`).not.toBeNull();
      expect(Math.abs(gevonden!.cx - bandMidden[0]), "midden").toBeLessThan(8);
      expect(Math.abs(gevonden!.cy - bandMidden[1]), "hoogte").toBeLessThan(5);
      expect(gevonden!.lengte / (docB * DOC_MAAT.td3.regels), "lengte").toBeGreaterThan(0.85);
      expect(gevonden!.lengte / (docB * DOC_MAAT.td3.regels), "lengte").toBeLessThan(1.2);
      expect(Math.abs(gevonden!.hoek), "recht").toBeLessThan((2 * Math.PI) / 180);
    }
  });

  it("vindt de drie regels op de achterkant van een ID-kaart", () => {
    const g = leeg(70, 5);
    const { bandMidden } = document(g, 40, 120, 230, "td1");
    const gevonden = zoekCodeBand(g, B, H);
    expect(gevonden).not.toBeNull();
    expect(Math.abs(gevonden!.cy - bandMidden[1])).toBeLessThan(6);
    expect(gevonden!.lengte / (230 * DOC_MAAT.td1.regels)).toBeGreaterThan(0.85);
  });

  it("meet hoe scheef het document ligt", () => {
    for (const graden of [-7, 5]) {
      const recht = leeg(95, 0);
      document(recht, 55, 140, 210, "td3");
      const hoek = (graden * Math.PI) / 180;
      const g = draai(recht, hoek, 160, 213, 95);
      const gevonden = zoekCodeBand(g, B, H);
      expect(gevonden, `${graden}°`).not.toBeNull();
      expect(Math.abs((gevonden!.hoek * 180) / Math.PI - graden), `${graden}°`).toBeLessThan(2.5);
    }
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

describe("van de band naar de hele pagina, de hoeken en het leesvak", () => {
  it("de pagina uit de band ligt op het hele paspoort, niet alleen op de onderkant", () => {
    const g = leeg(95, 6);
    const { doc } = document(g, 60, 150, 210, "td3");
    const band = zoekCodeBand(g, B, H);
    expect(band).not.toBeNull();
    const pagina = paginaUitBand(band!, "td3");
    const [lb, rb, ro, lo] = hoeken(pagina) as [[number, number], [number, number], [number, number], [number, number]];
    // alle vier de hoeken dicht bij de echte hoeken
    for (const [punt, echt] of [
      [lb, [doc.x, doc.y]],
      [rb, [doc.x + doc.w, doc.y]],
      [ro, [doc.x + doc.w, doc.y + doc.h]],
      [lo, [doc.x, doc.y + doc.h]],
    ] as const) {
      expect(Math.hypot(punt[0] - echt[0], punt[1] - echt[1])).toBeLessThan(doc.w * 0.12);
    }
    expect(pagina.h / pagina.w).toBeCloseTo(88 / 125, 5);
  });

  it("de hoeken draaien mee met een scheef document", () => {
    const recht = leeg(95, 0);
    const { doc } = document(recht, 55, 140, 210, "td3");
    const hoek = (6 * Math.PI) / 180;
    const band = zoekCodeBand(draai(recht, hoek, 160, 213, 95), B, H);
    expect(band).not.toBeNull();
    const gevonden = hoeken(paginaUitBand(band!, "td3"));
    const c = Math.cos(hoek);
    const z = Math.sin(hoek);
    const echt = (
      [
        [doc.x, doc.y],
        [doc.x + doc.w, doc.y],
        [doc.x + doc.w, doc.y + doc.h],
        [doc.x, doc.y + doc.h],
      ] as const
    ).map(([x, y]) => [160 + (x - 160) * c - (y - 213) * z, 213 + (x - 160) * z + (y - 213) * c] as const);
    gevonden.forEach((punt, i) => {
      expect(Math.hypot(punt[0] - echt[i]![0], punt[1] - echt[i]![1]), `hoek ${i}`).toBeLessThan(doc.w * 0.15);
    });
  });

  it("in het leesvak ligt de code midden in de onderste 45%, waar de server zoekt", () => {
    const g = leeg(95, 6);
    document(g, 60, 150, 210, "td3");
    const band = zoekCodeBand(g, B, H)!;
    const vak = leesvakUitBand(band, "td3");
    expect(vak.w / vak.h).toBeCloseTo(1.586, 3);
    const onder = vak.cy + vak.h / 2;
    expect((onder - band.cy) / vak.h).toBeCloseTo(0.225, 2);
    // breder dan het document: de regels worden niet afgesneden
    expect(vak.w).toBeGreaterThan(band.lengte);
  });

  it("in het vak rond het leesvak ligt dat precies op de plek van het kader", () => {
    const leesvak = { cx: 840, cy: 1180, w: 880, h: 880 / 1.586, hoek: 0 };
    const vak = vakRond(leesvak);
    expect(vak.w / vak.h).toBeCloseTo(3 / 4, 5);
    const kader = kaderInVideo(Math.round(vak.w), Math.round(vak.h));
    expect(kader).not.toBeNull();
    const inVak: Rechthoek = { x: leesvak.cx - leesvak.w / 2 - (vak.cx - vak.w / 2), y: leesvak.cy - leesvak.h / 2 - (vak.cy - vak.h / 2), w: leesvak.w, h: leesvak.h };
    expect(overlap(inVak, kader!)).toBeGreaterThan(0.97);
  });

  it("te ver weg is te klein om te lezen", () => {
    expect(documentGrootGenoeg(100, 320)).toBe(false);
    expect(documentGrootGenoeg(200, 320)).toBe(true);
    expect(documentGrootGenoeg(200, 0)).toBe(false);
  });

  it("kleine hulpjes rekenen zoals verwacht", () => {
    const a: Rechthoek = { x: 0, y: 0, w: 10, h: 10 };
    expect(overlap(a, a)).toBe(1);
    expect(overlap(a, { x: 20, y: 20, w: 5, h: 5 })).toBe(0);
    expect(verplaats(a, 2, 3, 4)).toEqual({ x: 3, y: 4, w: 20, h: 20 });
    expect(alsScheef(a)).toEqual({ cx: 5, cy: 5, w: 10, h: 10, hoek: 0 });
    expect(verplaatsScheef({ cx: 5, cy: 5, w: 10, h: 10, hoek: 0.1 }, 2, 1, 1)).toEqual({ cx: 11, cy: 11, w: 20, h: 20, hoek: 0.1 });
    const s = { cx: 100, cy: 100, w: 200, h: 120, hoek: 0 };
    expect(bijnaGelijk(s, { ...s, cx: 103 })).toBe(true);
    expect(bijnaGelijk(s, { ...s, cx: 120 })).toBe(false);
    expect(bijnaGelijk(s, { ...s, hoek: 0.1 })).toBe(false);
    expect(hoeken(s)).toEqual([
      [0, 40],
      [200, 40],
      [200, 160],
      [0, 160],
    ]);
  });
});
