import { describe, expect, it } from "vitest";
import { DOC_MAAT, hoeken, paginaUitBand, zoekCodeBand } from "@/lib/kyc/document-zoek";
import { aannemelijk, leesStuk, projectie, trekRecht, vakStuk, verfijnHoeken, verplaatsVierhoek, vierhoekBijnaGelijk, type Punt, type Vierhoek } from "@/lib/kyc/document-hoeken";

// De echte hoeken van het document en het rechttrekken (lib/kyc/document-hoeken.ts), op nagemaakte beelden: een lichte
// paspoortpagina die schuin en gekanteld (in perspectief) in beeld ligt. Echte documenten zijn hier niet.

const B = 320;
const H = 427;

function leeg(waarde: number): Uint8Array {
  return new Uint8Array(B * H).fill(waarde);
}

/** Tekent een paspoortpagina in de vierhoek `q`: licht papier, een pasfoto en de twee regels van de code. */
function tekenPagina(g: Uint8Array, q: Vierhoek): void {
  const naar = projectie(q);
  const maat = DOC_MAAT.td3;
  const codeV = 1 - maat.codeBoven / maat.hoogte;
  const stapV = 6.35 / 125 / maat.hoogte;
  const lijnV = 0.02 / maat.hoogte;
  const N = 900;
  for (let j = 0; j <= N; j++) {
    const v = j / N;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      let w = 215;
      if (u > 0.06 && u < 0.31 && v > 0.2 && v < 0.62) w = 90;
      for (const r of [-0.5, 0.5]) {
        const midden = codeV + r * stapV;
        // streepjes van ongeveer een halve letter breed
        if (Math.abs(v - midden) < lijnV / 2 && u > (1 - maat.regels) / 2 && u < (1 + maat.regels) / 2 && Math.floor(u * 100) % 2 === 0) w = 35;
      }
      const [x, y] = naar(u, v);
      const xi = Math.round(x);
      const yi = Math.round(y);
      if (xi >= 0 && yi >= 0 && xi < B && yi < H) g[yi * B + xi] = w;
    }
  }
}

const afstand = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe("de echte hoeken zoeken", () => {
  const echt: Vierhoek = [
    [62, 128],
    [262, 140],
    [252, 276],
    [56, 258],
  ];

  it("vindt de vier hoeken van een gekantelde pagina vanaf een schatting die er een paar pixels naast ligt", () => {
    const g = leeg(80);
    tekenPagina(g, echt);
    const start: Vierhoek = [
      [58, 133],
      [266, 136],
      [247, 280],
      [61, 254],
    ];
    const gevonden = verfijnHoeken(g, B, H, start, 8, 12);
    expect(gevonden).not.toBeNull();
    gevonden!.forEach((p, i) => expect(afstand(p, echt[i] as Punt), `hoek ${i}`).toBeLessThan(3));
    expect(aannemelijk(gevonden!, DOC_MAAT.td3.hoogte, start)).toBe(true);
  });

  it("werkt vanaf de schatting uit de regels met de code (de hele keten)", () => {
    const g = leeg(80);
    tekenPagina(g, echt);
    const band = zoekCodeBand(g, B, H);
    expect(band).not.toBeNull();
    const start = hoeken(paginaUitBand(band!, "td3")) as Vierhoek;
    const breed = afstand(start[0], start[1]);
    const gevonden = verfijnHoeken(g, B, H, start, breed * 0.045, breed * 0.1);
    expect(gevonden).not.toBeNull();
    gevonden!.forEach((p, i) => expect(afstand(p, echt[i] as Punt), `hoek ${i}`).toBeLessThan(5));
  });

  it("geeft niets terug als er geen randen zijn", () => {
    const start: Vierhoek = [
      [60, 130],
      [260, 130],
      [260, 270],
      [60, 270],
    ];
    expect(verfijnHoeken(leeg(120), B, H, start, 8, 12)).toBeNull();
    expect(verfijnHoeken(new Uint8Array(10), 5, 2, start, 8, 12)).toBeNull();
  });

  it("één zijde zonder duidelijke rand (de vouw van het paspoort) houdt de schatting", () => {
    const g = leeg(80);
    tekenPagina(g, echt);
    // boven de pagina ligt de andere pagina van het boekje: net zo licht, dus geen rand aan de bovenkant
    const naar = projectie(echt);
    for (let j = 0; j <= 300; j++)
      for (let i = 0; i <= 900; i++) {
        const [x, y] = naar(i / 900, -0.6 + (j / 300) * 0.6);
        const xi = Math.round(x);
        const yi = Math.round(y);
        if (xi >= 0 && yi >= 0 && xi < B && yi < H) g[yi * B + xi] = 215;
      }
    const gevonden = verfijnHoeken(g, B, H, echt, 8, 12);
    expect(gevonden).not.toBeNull();
    // de onderste hoeken zijn gemeten, de bovenste volgen de schatting
    expect(afstand(gevonden![2], echt[2])).toBeLessThan(3);
    expect(afstand(gevonden![3], echt[3])).toBeLessThan(3);
    expect(verfijnHoeken(g, B, H, echt, 8, 12, 4)).toBeNull();
  });
});

describe("is het een document, en ligt het stil", () => {
  const recht: Vierhoek = [
    [0, 0],
    [200, 0],
    [200, 140],
    [0, 140],
  ];
  it("een nette pagina wel; een vlinderdas, een ruit met de verkeerde vorm of een sprong niet", () => {
    expect(aannemelijk(recht, 0.704)).toBe(true);
    expect(aannemelijk([recht[0], recht[1], recht[3], recht[2]], 0.704)).toBe(false);
    expect(aannemelijk(recht, 0.3)).toBe(false);
    expect(aannemelijk([[0, 0], [200, 0], [120, 140], [80, 140]], 0.704)).toBe(false);
    expect(aannemelijk(recht, 0.704, verplaatsVierhoek(recht, 1, 60, 0))).toBe(false);
  });
  it("een trilling van een pixel telt niet als verschuiven", () => {
    expect(vierhoekBijnaGelijk(recht, verplaatsVierhoek(recht, 1, 1, 1))).toBe(true);
    expect(vierhoekBijnaGelijk(recht, verplaatsVierhoek(recht, 1, 8, 0))).toBe(false);
  });
});

describe("rechttrekken", () => {
  const q: Vierhoek = [
    [62, 128],
    [262, 140],
    [252, 276],
    [56, 258],
  ];
  it("de projectie legt de hoeken van het document op de hoeken van de vierhoek", () => {
    const naar = projectie(q);
    for (const [uv, p] of [
      [[0, 0], q[0]],
      [[1, 0], q[1]],
      [[1, 1], q[2]],
      [[0, 1], q[3]],
    ] as const) {
      const [x, y] = naar(uv[0], uv[1]);
      expect(x).toBeCloseTo(p[0], 6);
      expect(y).toBeCloseTo(p[1], 6);
    }
  });

  it("het leesstuk heeft de vorm van het kader met de code midden in de onderste 45%", () => {
    const m = DOC_MAAT.td3;
    const s = leesStuk(m.hoogte, m.codeBoven);
    const breed = s.u1 - s.u0;
    const hoog = (s.v1 - s.v0) * m.hoogte;
    expect(breed / hoog).toBeCloseTo(1.586, 3);
    const codeV = 1 - m.codeBoven / m.hoogte;
    expect((s.v1 - codeV) / (s.v1 - s.v0)).toBeCloseTo(0.225, 3);
    const vak = vakStuk(s, m.hoogte);
    expect((vak.u1 - vak.u0) / ((vak.v1 - vak.v0) * m.hoogte)).toBeCloseTo(3 / 4, 3);
    expect((s.u1 - s.u0) / (vak.u1 - vak.u0)).toBeCloseTo(0.88, 3);
  });

  it("na het rechttrekken liggen de regels van de code weer recht en op de verwachte hoogte", () => {
    const g = leeg(80);
    tekenPagina(g, q);
    const rgba = new Uint8ClampedArray(B * H * 4);
    for (let i = 0; i < B * H; i++) {
      rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = g[i] ?? 0;
      rgba[i * 4 + 3] = 255;
    }
    const m = DOC_MAAT.td3;
    const stuk = leesStuk(m.hoogte, m.codeBoven);
    const uitB = 320;
    const uitH = Math.round(uitB / 1.586);
    const recht = trekRecht(rgba, B, H, q, stuk, uitB, uitH);
    const grijs = new Uint8Array(uitB * uitH);
    for (let i = 0; i < grijs.length; i++) grijs[i] = recht[i * 4] ?? 0;
    const band = zoekCodeBand(grijs, uitB, uitH);
    expect(band).not.toBeNull();
    expect(Math.abs(band!.hoek)).toBeLessThan((1.5 * Math.PI) / 180);
    // het midden van de code op 22,5% boven de onderrand
    expect(Math.abs((uitH - band!.cy) / uitH - 0.225)).toBeLessThan(0.04);
    // buiten het beeld is zwart, en alles is dekkend
    expect(recht[3]).toBe(255);
  });
});
