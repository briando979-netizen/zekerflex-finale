import type { Rechthoek } from "@/lib/kyc/camera-live";

// ---------------------------------------------------------------------------
// De camera zoekt het document zelf (7 dec 2026, eigenaar: "alleen je camera boven je paspoort houden", zoals bij een
// bank). Tot nu toe moest het document precies in het vaste kader liggen. Hier zoekt de browser in het hele camerabeeld
// naar de regels met letters en cijfers onderaan (de code, MRZ): die vormen een brede, lage band met heel veel kleine
// overgangen van licht naar donker, en dat is op een klein grijs beeld goed te vinden zonder zwaar gereedschap.
// Uit die band volgt waar het document ligt, en daaruit het stuk beeld dat de rest van de keten verwacht: het document
// op de plek van het kader (lib/kyc/camera-live.ts, kaderInVideo). De server en het lezen van de code veranderen niet.
//
// Alleen rekenen op een klein grijs beeld, in de browser: er gaat hier niets naar buiten en er wordt niets bewaard.
// De maten zijn een eerste instelling op nagemaakte beelden, niet gemeten op echte documenten: het vaste kader blijft
// daarom om en om meedoen (components/app/IdScan.tsx), zodat dit het scannen nooit slechter maakt.
// ---------------------------------------------------------------------------

export const DOC_ZOEK = {
  /** breedte van het beeld waarop gezocht wordt (pixels) */
  zoekBreedte: 320,
  /** de band is minstens zo breed, als deel van het beeld */
  minBandBreedte: 0.3,
  /** dikte gedeeld door lengte van een streep tekst: één dunne regel tot drie regels die in elkaar lopen */
  minVorm: 0.012,
  maxVorm: 0.34,
  /** het document is minstens zo breed, als deel van het beeld: kleiner is te ver weg om de code te lezen */
  minDocBreedte: 0.45,
  /** onder deze sterkte is er geen tekst (gemiddeld verschil tussen buurpixels, 0–255) */
  minSterkte: 9,
} as const;

/** verhouding van het kader op het scherm en hoe breed het in het vak staat (gelijk aan kaderInVideo) */
const KADER_VERHOUDING = 1.586;
const KADER_BREEDTE = 0.88;
const VAK = 3 / 4;

export interface CodeBand extends Rechthoek {
  /** gemiddelde sterkte van de overgangen in de band (0–255) */
  sterkte: number;
  /** het midden van de band */
  cx: number;
  cy: number;
  /** hoe scheef de regels lopen, in radialen (0 = recht; positief = rechts lager dan links) */
  hoek: number;
  /** lengte van de regels langs de band, en de dikte van de band dwars daarop */
  lengte: number;
  dikte: number;
}

/** Een rechthoek die scheef mag liggen: midden, maat en hoek (radialen, om het midden). */
export interface Scheef {
  cx: number;
  cy: number;
  w: number;
  h: number;
  hoek: number;
}

/** Drempel volgens Otsu op waarden van 0 tot 255. */
function otsu(m: Float32Array): number {
  const hist = new Uint32Array(256);
  for (let i = 0; i < m.length; i++) hist[Math.min(255, Math.max(0, Math.round(m[i] ?? 0)))] = (hist[Math.min(255, Math.max(0, Math.round(m[i] ?? 0)))] ?? 0) + 1;
  const totaal = m.length;
  let som = 0;
  for (let i = 0; i < 256; i++) som += i * (hist[i] ?? 0);
  let somA = 0;
  let nA = 0;
  let beste = 0;
  let drempel = 0;
  for (let i = 0; i < 256; i++) {
    nA += hist[i] ?? 0;
    if (nA === 0) continue;
    const nB = totaal - nA;
    if (nB === 0) break;
    somA += i * (hist[i] ?? 0);
    const gemA = somA / nA;
    const gemB = (som - somA) / nB;
    const tussen = nA * nB * (gemA - gemB) * (gemA - gemB);
    if (tussen > beste) {
      beste = tussen;
      drempel = i;
    }
  }
  return drempel;
}

/** Gemiddelde over een venster van 2r+1 langs één richting (stap 1 = horizontaal, stap `breedte` = verticaal). */
function vervaag(bron: Float32Array, breedte: number, hoogte: number, r: number, horizontaal: boolean): Float32Array {
  const uit = new Float32Array(bron.length);
  const lang = horizontaal ? breedte : hoogte;
  const lijnen = horizontaal ? hoogte : breedte;
  for (let l = 0; l < lijnen; l++) {
    const idx = (p: number) => (horizontaal ? l * breedte + p : p * breedte + l);
    let som = 0;
    let n = 0;
    for (let p = 0; p <= Math.min(r, lang - 1); p++) {
      som += bron[idx(p)] ?? 0;
      n++;
    }
    for (let p = 0; p < lang; p++) {
      uit[idx(p)] = n ? som / n : 0;
      const erbij = p + r + 1;
      if (erbij < lang) {
        som += bron[idx(erbij)] ?? 0;
        n++;
      }
      const eraf = p - r;
      if (eraf >= 0) {
        som -= bron[idx(eraf)] ?? 0;
        n--;
      }
    }
  }
  return uit;
}

/**
 * Zoekt de band met de regels letters en cijfers in een grijs beeld. Geeft de band in pixels van dat beeld, of null
 * als er geen brede, lage strook met dichte tekst is.
 */
export function zoekCodeBand(g: ArrayLike<number>, breedte: number, hoogte: number): CodeBand | null {
  if (breedte < 40 || hoogte < 40 || g.length < breedte * hoogte) return null;
  // 1. overgangen van links naar rechts: tekst heeft er heel veel, een egaal vlak geen
  const gx = new Float32Array(breedte * hoogte);
  for (let y = 0; y < hoogte; y++) {
    const rij = y * breedte;
    for (let x = 1; x < breedte - 1; x++) gx[rij + x] = Math.abs((g[rij + x + 1] ?? 0) - (g[rij + x - 1] ?? 0));
  }
  // 2. uitsmeren: breed langs de regel (letters worden één streep), een beetje omhoog en omlaag (regels worden één band)
  const rx = Math.max(4, Math.round(breedte / 24));
  // weinig: de regels van de code blijven dan losse strepen, die we verderop bij elkaar zoeken (op een echt document
  // is de ruimte tussen de regels groter dan de letters zelf, dus uitsmeren tot één band lukt niet op elke afstand)
  const ry = 1;
  const m = vervaag(vervaag(gx, breedte, hoogte, rx, true), breedte, hoogte, ry, false);
  const drempel = Math.max(DOC_ZOEK.minSterkte, otsu(m));

  // 3. aaneengesloten vlekken boven de drempel: de code is één brede, lage vlek, ook als het document scheef ligt
  const n = breedte * hoogte;
  const gezien = new Uint8Array(n);
  const stapel = new Int32Array(n);
  const minLang = breedte * DOC_ZOEK.minBandBreedte;
  const maxHoek = (20 * Math.PI) / 180;
  const strepen: CodeBand[] = [];
  for (let begin = 0; begin < n; begin++) {
    if (gezien[begin] || (m[begin] ?? 0) < drempel) continue;
    // de vlek aflopen en meteen de sommen bijhouden voor het zwaartepunt en de richting
    let top = 0;
    stapel[top++] = begin;
    gezien[begin] = 1;
    const leden: number[] = [];
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    let som = 0;
    while (top > 0) {
      const i = stapel[--top] ?? 0;
      const x = i % breedte;
      const y = (i - x) / breedte;
      leden.push(i);
      sx += x;
      sy += y;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
      som += m[i] ?? 0;
      if (x > 0 && !gezien[i - 1] && (m[i - 1] ?? 0) >= drempel) {
        gezien[i - 1] = 1;
        stapel[top++] = i - 1;
      }
      if (x < breedte - 1 && !gezien[i + 1] && (m[i + 1] ?? 0) >= drempel) {
        gezien[i + 1] = 1;
        stapel[top++] = i + 1;
      }
      if (y > 0 && !gezien[i - breedte] && (m[i - breedte] ?? 0) >= drempel) {
        gezien[i - breedte] = 1;
        stapel[top++] = i - breedte;
      }
      if (y < hoogte - 1 && !gezien[i + breedte] && (m[i + breedte] ?? 0) >= drempel) {
        gezien[i + breedte] = 1;
        stapel[top++] = i + breedte;
      }
    }
    const aantal = leden.length;
    if (aantal < minLang * 2) continue;
    // 4. de richting van de vlek (de hoofdas) en hoe lang en dik hij langs die richting is
    const gx0 = sx / aantal;
    const gy0 = sy / aantal;
    const vxx = sxx / aantal - gx0 * gx0;
    const vyy = syy / aantal - gy0 * gy0;
    const vxy = sxy / aantal - gx0 * gy0;
    const hoek = 0.5 * Math.atan2(2 * vxy, vxx - vyy);
    // een hoge vlek (een hek, een toetsenbord) of een erg scheve: geen document dat iemand voor de camera houdt
    if (Math.abs(hoek) > maxHoek) continue;
    const c = Math.cos(hoek);
    const z = Math.sin(hoek);
    let uMin = Infinity;
    let uMax = -Infinity;
    let vMin = Infinity;
    let vMax = -Infinity;
    for (const i of leden) {
      const dx = (i % breedte) - gx0;
      const dy = Math.floor(i / breedte) - gy0;
      const u = dx * c + dy * z;
      const v = -dx * z + dy * c;
      if (u < uMin) uMin = u;
      if (u > uMax) uMax = u;
      if (v < vMin) vMin = v;
      if (v > vMax) vMax = v;
    }
    // het uitsmeren langs de regel maakt de streep aan elk eind een half venster langer: dat gaat er weer af
    const lengte = Math.max(1, uMax - uMin + 1 - rx);
    const dikte = vMax - vMin + 1;
    if (lengte < minLang || dikte < 3) continue;
    const vorm = dikte / lengte;
    if (vorm < DOC_ZOEK.minVorm || vorm > DOC_ZOEK.maxVorm) continue;
    const sterkte = som / aantal;
    // het midden van de vlek langs beide assen, terug naar het beeld
    const um = (uMin + uMax) / 2;
    const vm = (vMin + vMax) / 2;
    const cx = gx0 + um * c - vm * z;
    const cy = gy0 + um * z + vm * c;
    const halfB = (lengte * Math.abs(c) + dikte * Math.abs(z)) / 2;
    const halfH = (lengte * Math.abs(z) + dikte * Math.abs(c)) / 2;
    strepen.push({ x: cx - halfB, y: cy - halfH, w: 2 * halfB, h: 2 * halfH, sterkte, cx, cy, hoek, lengte, dikte });
  }

  // 5. strepen die bij elkaar horen (even lang, even scheef, recht onder elkaar, dicht op elkaar) zijn samen de code:
  //    twee regels op een paspoort, drie op een ID-kaart. Eén losse streep telt ook, maar minder zwaar.
  let beste: CodeBand | null = null;
  let besteScore = 0;
  for (const kern of strepen) {
    const c = Math.cos(kern.hoek);
    const z = Math.sin(kern.hoek);
    // de plek van elke andere streep langs (u) en dwars op (v) de kern
    const groep: { s: CodeBand; v: number }[] = [{ s: kern, v: 0 }];
    const anderen = strepen
      .filter((s) => s !== kern && Math.abs(s.hoek - kern.hoek) <= (4 * Math.PI) / 180 && s.lengte >= 0.8 * kern.lengte && s.lengte <= 1.25 * kern.lengte)
      .map((s) => ({ s, u: (s.cx - kern.cx) * c + (s.cy - kern.cy) * z, v: -(s.cx - kern.cx) * z + (s.cy - kern.cy) * c }))
      .filter((a) => Math.abs(a.u) <= 0.08 * kern.lengte)
      .sort((a, b) => Math.abs(a.v) - Math.abs(b.v));
    for (const a of anderen) {
      if (groep.length >= 3) break;
      const dichtst = Math.min(...groep.map((g) => Math.abs(g.v - a.v)));
      if (dichtst >= 0.025 * kern.lengte && dichtst <= 0.13 * kern.lengte) groep.push({ s: a.s, v: a.v });
    }
    const sterkte = groep.reduce((t, g) => t + g.s.sterkte, 0) / groep.length;
    const lengte = Math.max(...groep.map((g) => g.s.lengte));
    const score = lengte * sterkte * groep.length;
    if (score <= besteScore) continue;
    besteScore = score;
    const vMin = Math.min(...groep.map((g) => g.v - g.s.dikte / 2));
    const vMax = Math.max(...groep.map((g) => g.v + g.s.dikte / 2));
    const uGem = groep.reduce((t, g) => t + ((g.s.cx - kern.cx) * c + (g.s.cy - kern.cy) * z), 0) / groep.length;
    const vm = (vMin + vMax) / 2;
    const cx = kern.cx + uGem * c - vm * z;
    const cy = kern.cy + uGem * z + vm * c;
    const dikte = vMax - vMin;
    const halfB = (lengte * Math.abs(c) + dikte * Math.abs(z)) / 2;
    const halfH = (lengte * Math.abs(z) + dikte * Math.abs(c)) / 2;
    beste = { x: cx - halfB, y: cy - halfH, w: 2 * halfB, h: 2 * halfH, sterkte: Math.round(sterkte * 10) / 10, cx, cy, hoek: kern.hoek, lengte, dikte };
  }
  return beste;
}

/** De maten van een document ten opzichte van zijn breedte (ICAO 9303): paspoortpagina (TD3) en ID-kaart (TD1). */
export const DOC_MAAT = {
  /** paspoort: pagina 125 × 88 mm, twee regels van 44 tekens (111,8 mm), het midden van de code ±11,6 mm boven de rand */
  td3: { hoogte: 88 / 125, regels: 111.76 / 125, codeBoven: 11.6 / 125 },
  /** ID-kaart: 85,6 × 54 mm, drie regels van 30 tekens (76,2 mm), het midden van de code ±11,6 mm boven de rand */
  td1: { hoogte: 54 / 85.6, regels: 76.2 / 85.6, codeBoven: 11.6 / 85.6 },
} as const;
export type DocVorm = keyof typeof DOC_MAAT;

/** De hele pagina (paspoort) of kaart, uit de band met de code: zo groot en zo scheef als het document zelf ligt. */
export function paginaUitBand(band: CodeBand, vorm: DocVorm): Scheef {
  const maat = DOC_MAAT[vorm];
  const w = band.lengte / maat.regels;
  const h = w * maat.hoogte;
  // van het midden van de code omlaag naar de onderrand, en vandaar een halve hoogte omhoog naar het midden
  const omlaag = maat.codeBoven * w - h / 2;
  return { cx: band.cx - Math.sin(band.hoek) * omlaag, cy: band.cy + Math.cos(band.hoek) * omlaag, w, h, hoek: band.hoek };
}

/**
 * Het stuk dat de server leest, in de vorm van het kader op het scherm (1,586): iets breder dan het document (de
 * regels mogen niet worden afgesneden als de breedte iets te klein is geschat) en zo geplaatst dat de code midden in
 * de onderste 45% ligt, want daar zoekt de server (lib/kyc/document-live.ts).
 */
export function leesvakUitBand(band: CodeBand, vorm: DocVorm): Scheef {
  const w = (band.lengte / DOC_MAAT[vorm].regels) * 1.08;
  const h = w / KADER_VERHOUDING;
  // het midden van de code ligt op 22,5% van de hoogte boven de onderrand: het midden van de onderste 45%
  const omhoog = h / 2 - 0.225 * h;
  return { cx: band.cx + Math.sin(band.hoek) * omhoog, cy: band.cy - Math.cos(band.hoek) * omhoog, w, h, hoek: band.hoek };
}

/** De vier hoeken van een scheve rechthoek: linksboven, rechtsboven, rechtsonder, linksonder. */
export function hoeken(s: Scheef): [number, number][] {
  const c = Math.cos(s.hoek);
  const z = Math.sin(s.hoek);
  const punt = (dx: number, dy: number): [number, number] => [s.cx + dx * c - dy * z, s.cy + dx * z + dy * c];
  return [punt(-s.w / 2, -s.h / 2), punt(s.w / 2, -s.h / 2), punt(s.w / 2, s.h / 2), punt(-s.w / 2, s.h / 2)];
}

/** Het vak van 3 bij 4 rond een leesvak, waarin dat leesvak precies op de plek van het kader ligt (zelfde midden en hoek). */
export function vakRond(s: Scheef): Scheef {
  const w = s.w / KADER_BREEDTE;
  return { cx: s.cx, cy: s.cy, w, h: w / VAK, hoek: s.hoek };
}

/** Naar een ander assenstelsel: eerst vergroten met `schaal`, dan verschuiven. De hoek blijft. */
export function verplaatsScheef(s: Scheef, schaal: number, dx = 0, dy = 0): Scheef {
  return { cx: s.cx * schaal + dx, cy: s.cy * schaal + dy, w: s.w * schaal, h: s.h * schaal, hoek: s.hoek };
}

/** Liggen twee scheve rechthoeken zo goed als op dezelfde plek? Dan negeren we het verschil (anders trilt alles). */
export function bijnaGelijk(a: Scheef, b: Scheef, speling = 0.03): boolean {
  const maat = Math.max(a.w, b.w);
  return Math.hypot(a.cx - b.cx, a.cy - b.cy) <= speling * maat && Math.abs(a.w - b.w) <= 2 * speling * maat && Math.abs(a.hoek - b.hoek) <= (1.5 * Math.PI) / 180;
}

/** Een gewone rechthoek als scheve rechthoek zonder hoek. */
export function alsScheef(r: Rechthoek): Scheef {
  return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, w: r.w, h: r.h, hoek: 0 };
}

/** Is het gevonden document groot genoeg in beeld om de code te kunnen lezen? */
export function documentGrootGenoeg(breedteDocument: number, beeldBreedte: number): boolean {
  return beeldBreedte > 0 && breedteDocument / beeldBreedte >= DOC_ZOEK.minDocBreedte;
}

/** Overlap van twee rechthoeken: het gedeelde oppervlak gedeeld door het gezamenlijke (0 = los, 1 = gelijk). */
export function overlap(a: Rechthoek, b: Rechthoek): number {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const samen = x * y;
  const totaal = a.w * a.h + b.w * b.h - samen;
  return totaal > 0 ? samen / totaal : 0;
}

/** Een rechthoek naar een ander assenstelsel: eerst vergroten met `schaal`, dan verschuiven. */
export function verplaats(r: Rechthoek, schaal: number, dx = 0, dy = 0): Rechthoek {
  return { x: r.x * schaal + dx, y: r.y * schaal + dy, w: r.w * schaal, h: r.h * schaal };
}
