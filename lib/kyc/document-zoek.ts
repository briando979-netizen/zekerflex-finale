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
  /** hoogte gedeeld door breedte van de band: twee regels (paspoort) tot drie regels (ID-kaart) */
  minVorm: 0.035,
  maxVorm: 0.34,
  /** de regels zijn zo breed als dit deel van het document */
  bandVanDocument: 0.9,
  /** de ruimte onder de onderste regel, als deel van de breedte van het document */
  randOnder: 0.03,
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
  const ry = Math.max(1, Math.round(breedte / 100));
  const m = vervaag(vervaag(gx, breedte, hoogte, rx, true), breedte, hoogte, ry, false);
  const drempel = Math.max(DOC_ZOEK.minSterkte, otsu(m));

  // 3. per rij de lange stukken boven de drempel, en die onder elkaar tot banden rijgen
  interface Band {
    y0: number;
    y1: number;
    somX0: number;
    somX1: number;
    rijen: number;
    som: number;
    n: number;
  }
  const minLang = Math.round(breedte * DOC_ZOEK.minBandBreedte);
  const open: Band[] = [];
  const klaar: Band[] = [];
  for (let y = 0; y < hoogte; y++) {
    const rij = y * breedte;
    let x = 0;
    while (x < breedte) {
      if ((m[rij + x] ?? 0) < drempel) {
        x++;
        continue;
      }
      const start = x;
      let som = 0;
      while (x < breedte && (m[rij + x] ?? 0) >= drempel) {
        som += m[rij + x] ?? 0;
        x++;
      }
      const eind = x - 1;
      if (eind - start + 1 < minLang) continue;
      // hoort dit stuk bij een band die tot de vorige rij liep en er grotendeels boven ligt?
      const bij = open.find((b) => {
        if (b.y1 !== y - 1) return false;
        const b0 = b.somX0 / b.rijen;
        const b1 = b.somX1 / b.rijen;
        const overlap = Math.min(b1, eind) - Math.max(b0, start) + 1;
        return overlap >= 0.7 * Math.min(b1 - b0 + 1, eind - start + 1);
      });
      if (bij) {
        bij.y1 = y;
        bij.somX0 += start;
        bij.somX1 += eind;
        bij.rijen++;
        bij.som += som;
        bij.n += eind - start + 1;
      } else {
        open.push({ y0: y, y1: y, somX0: start, somX1: eind, rijen: 1, som, n: eind - start + 1 });
      }
    }
    // banden die deze rij niet verder gingen, zijn af
    for (let i = open.length - 1; i >= 0; i--) {
      const b = open[i];
      if (b && b.y1 < y) {
        klaar.push(b);
        open.splice(i, 1);
      }
    }
  }
  klaar.push(...open);

  // 4. de beste band: breed, laag (twee of drie regels) en sterk
  let beste: CodeBand | null = null;
  let besteScore = 0;
  for (const b of klaar) {
    const x0 = b.somX0 / b.rijen;
    const x1 = b.somX1 / b.rijen;
    const w = x1 - x0 + 1;
    const h = b.y1 - b.y0 + 1;
    if (h < 3 || w < minLang) continue;
    const vorm = h / w;
    if (vorm < DOC_ZOEK.minVorm || vorm > DOC_ZOEK.maxVorm) continue;
    const sterkte = b.n ? b.som / b.n : 0;
    const score = w * sterkte;
    if (score > besteScore) {
      besteScore = score;
      beste = { x: Math.round(x0), y: b.y0, w: Math.round(w), h, sterkte: Math.round(sterkte * 10) / 10 };
    }
  }
  return beste;
}

/**
 * Waar het document ligt, uit de band met de code: even breed als het kader op het scherm (verhouding 1,586), met de
 * onderkant net onder de onderste regel. Bij een paspoort (hoger dan een kaart) valt de bovenrand er dan buiten: dat
 * is hetzelfde als in het vaste kader, en de code en de pasfoto staan er volledig in.
 */
export function documentUitBand(band: Rechthoek): Rechthoek {
  const w = band.w / DOC_ZOEK.bandVanDocument;
  const h = w / KADER_VERHOUDING;
  const midden = band.x + band.w / 2;
  const onder = band.y + band.h + DOC_ZOEK.randOnder * w;
  return { x: midden - w / 2, y: onder - h, w, h };
}

/** Is het gevonden document groot genoeg in beeld om de code te kunnen lezen? */
export function documentGrootGenoeg(doc: Rechthoek, beeldBreedte: number): boolean {
  return beeldBreedte > 0 && doc.w / beeldBreedte >= DOC_ZOEK.minDocBreedte;
}

/**
 * Het stuk beeld rondom het document waarin het document precies op de plek van het kader ligt: een vak van 3 bij 4
 * met het document op 88% van de breedte, in het midden. Zo'n uitsnede is voor de rest van de keten (het lezen van de
 * code, de beoordeling) gelijk aan een foto waarop het document netjes in het kader lag. Het vak mag buiten het beeld
 * steken: wie uitsnijdt, vult dat deel zwart.
 */
export function vakRondDocument(doc: Rechthoek): Rechthoek {
  const w = doc.w / KADER_BREEDTE;
  const h = w / VAK;
  return { x: doc.x + doc.w / 2 - w / 2, y: doc.y + doc.h / 2 - h / 2, w, h };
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
