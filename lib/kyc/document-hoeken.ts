// ---------------------------------------------------------------------------
// De echte hoeken van het document en het rechttrekken in perspectief (7 dec 2026, eigenaar: "het kader moet gebaseerd
// zijn op de daadwerkelijk gedetecteerde documenthoeken", met perspectiefcorrectie).
//
// lib/kyc/document-zoek.ts geeft een eerste schatting van waar het document ligt (uit de regels met de code, of het
// vaste kader). Hier zoeken we vanaf die schatting de echte randen van het papier of de kaart: langs elke zijde de
// sterkste overgang van licht naar donker, daar een rechte lijn doorheen, en de vier snijpunten zijn de hoeken. Met
// die vier hoeken kan het beeld worden rechtgetrokken alsof de camera er recht boven hing (projectie).
//
// Alleen rekenen op een klein grijs beeld, in de browser: er gaat niets naar buiten en er wordt niets bewaard.
// Vindt dit geen betrouwbare randen (drukke ondergrond, weinig contrast), dan geeft het null en blijft de eerste
// schatting gelden. De maten zijn ingesteld op nagemaakte beelden, niet gemeten op echte documenten.
// ---------------------------------------------------------------------------

export type Punt = [number, number];
/** linksboven, rechtsboven, rechtsonder, linksonder */
export type Vierhoek = [Punt, Punt, Punt, Punt];

export const DOC_HOEKEN = {
  /** zoveel meetpunten per zijde */
  punten: 26,
  /** een overgang telt vanaf dit verschil in helderheid (0–255) tussen binnen en buiten de rand */
  minVerschil: 14,
  /** zoveel van de meetpunten moeten op één lijn liggen */
  minOpLijn: 0.55,
  /** zo ver mag een meetpunt van de lijn liggen (pixels op het kleine beeld) */
  speling: 2.5,
} as const;

function helderheid(g: ArrayLike<number>, b: number, h: number, x: number, y: number): number {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= b || yi >= h) return -1;
  return g[yi * b + xi] ?? 0;
}

interface Lijn {
  /** een punt op de lijn en de richting (eenheidsvector) */
  p: Punt;
  r: Punt;
}

/**
 * Zoekt langs één zijde (van `a` naar `b`) de echte rand. `buiten` is de eenheidsvector die van het document af
 * wijst; er wordt `naarBinnen` pixels naar binnen en `naarBuiten` pixels naar buiten gezocht.
 */
function zoekRand(g: ArrayLike<number>, breedte: number, hoogte: number, a: Punt, b: Punt, buiten: Punt, naarBinnen: number, naarBuiten: number): Lijn | null {
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (lang < 20) return null;
  const langs: Punt = [(b[0] - a[0]) / lang, (b[1] - a[1]) / lang];
  const gevonden: { s: number; d: number; teken: number }[] = [];
  for (let i = 0; i < DOC_HOEKEN.punten; i++) {
    // niet tot in de hoeken: daar loopt de andere zijde
    const s = lang * (0.1 + (0.8 * i) / (DOC_HOEKEN.punten - 1));
    const px = a[0] + langs[0] * s;
    const py = a[1] + langs[1] * s;
    let beste = 0;
    let besteD = 0;
    for (let d = -naarBinnen; d <= naarBuiten; d++) {
      // verschil tussen net buiten en net binnen deze plek, over twee pixels gemiddeld (minder gevoelig voor ruis)
      let uit = 0;
      let inn = 0;
      let ok = true;
      for (const k of [1, 2]) {
        const u = helderheid(g, breedte, hoogte, px + buiten[0] * (d + k), py + buiten[1] * (d + k));
        const v = helderheid(g, breedte, hoogte, px + buiten[0] * (d - k), py + buiten[1] * (d - k));
        if (u < 0 || v < 0) {
          ok = false;
          break;
        }
        uit += u;
        inn += v;
      }
      if (!ok) continue;
      const verschil = (uit - inn) / 2;
      if (Math.abs(verschil) > Math.abs(beste)) {
        beste = verschil;
        besteD = d;
      }
    }
    if (Math.abs(beste) >= DOC_HOEKEN.minVerschil) gevonden.push({ s, d: besteD, teken: Math.sign(beste) });
  }
  // de rand van één document is over de hele zijde óf lichter óf donkerder dan de ondergrond: de meerderheid telt
  const plus = gevonden.filter((p) => p.teken > 0).length;
  let punten = gevonden.filter((p) => (plus * 2 >= gevonden.length ? p.teken > 0 : p.teken < 0));
  const nodig = Math.ceil(DOC_HOEKEN.punten * DOC_HOEKEN.minOpLijn);
  if (punten.length < nodig) return null;
  // een rechte lijn d = c0 + c1·s, twee keer opnieuw met alleen de punten die er dichtbij liggen
  let c0 = [...punten].sort((x, y) => x.d - y.d)[Math.floor(punten.length / 2)]?.d ?? 0;
  let c1 = 0;
  for (let ronde = 0; ronde < 3; ronde++) {
    const dichtbij = punten.filter((p) => Math.abs(p.d - (c0 + c1 * p.s)) <= (ronde === 0 ? DOC_HOEKEN.speling * 2 : DOC_HOEKEN.speling));
    if (dichtbij.length < nodig) return null;
    const n = dichtbij.length;
    let ss = 0;
    let sd = 0;
    let sss = 0;
    let ssd = 0;
    for (const p of dichtbij) {
      ss += p.s;
      sd += p.d;
      sss += p.s * p.s;
      ssd += p.s * p.d;
    }
    const noemer = n * sss - ss * ss;
    if (noemer <= 0) return null;
    c1 = (n * ssd - ss * sd) / noemer;
    c0 = (sd - c1 * ss) / n;
    punten = dichtbij;
  }
  // terug naar het beeld: twee punten op de gevonden lijn
  const p0: Punt = [a[0] + buiten[0] * c0, a[1] + buiten[1] * c0];
  const p1: Punt = [a[0] + langs[0] * lang + buiten[0] * (c0 + c1 * lang), a[1] + langs[1] * lang + buiten[1] * (c0 + c1 * lang)];
  const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  return l > 0 ? { p: p0, r: [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l] } : null;
}

function snijpunt(a: Lijn, b: Lijn): Punt | null {
  const det = a.r[0] * b.r[1] - a.r[1] * b.r[0];
  if (Math.abs(det) < 1e-6) return null;
  const t = ((b.p[0] - a.p[0]) * b.r[1] - (b.p[1] - a.p[1]) * b.r[0]) / det;
  return [a.p[0] + a.r[0] * t, a.p[1] + a.r[1] * t];
}

/**
 * De echte hoeken, vanaf een eerste schatting. `naarBinnen` en `naarBuiten` zijn hoe ver er vanaf de geschatte zijde
 * gezocht wordt (pixels). Een zijde zonder duidelijke rand houdt de schatting; met minder dan `minZijden` gevonden
 * zijden is het geen betrouwbare vondst en komt er null terug.
 */
export function verfijnHoeken(g: ArrayLike<number>, breedte: number, hoogte: number, start: Vierhoek, naarBinnen: number, naarBuiten: number, minZijden = 3): Vierhoek | null {
  if (breedte < 40 || hoogte < 40 || g.length < breedte * hoogte) return null;
  const midden: Punt = [(start[0][0] + start[1][0] + start[2][0] + start[3][0]) / 4, (start[0][1] + start[1][1] + start[2][1] + start[3][1]) / 4];
  const lijnen: Lijn[] = [];
  let gevonden = 0;
  for (let i = 0; i < 4; i++) {
    const a = start[i] as Punt;
    const b = start[(i + 1) % 4] as Punt;
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (lang < 20) return null;
    // de normaal die van het midden af wijst
    let n: Punt = [(b[1] - a[1]) / lang, -(b[0] - a[0]) / lang];
    const zijMidden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if ((zijMidden[0] - midden[0]) * n[0] + (zijMidden[1] - midden[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const rand = zoekRand(g, breedte, hoogte, a, b, n, Math.round(naarBinnen), Math.round(naarBuiten));
    if (rand) gevonden++;
    lijnen.push(rand ?? { p: a, r: [(b[0] - a[0]) / lang, (b[1] - a[1]) / lang] });
  }
  if (gevonden < minZijden) return null;
  // hoek i ligt op zijde i-1 en zijde i
  const uit: Punt[] = [];
  for (let i = 0; i < 4; i++) {
    const s = snijpunt(lijnen[(i + 3) % 4] as Lijn, lijnen[i] as Lijn);
    if (!s) return null;
    uit.push(s);
  }
  return uit as Vierhoek;
}

/** Lengtes van de vier zijden: boven, rechts, onder, links. */
function zijden(q: Vierhoek): [number, number, number, number] {
  const l = (a: Punt, b: Punt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [l(q[0], q[1]), l(q[1], q[2]), l(q[2], q[3]), l(q[3], q[0])];
}

/**
 * Kan deze vierhoek een document zijn met de verhouding `verhouding` (hoogte gedeeld door breedte)? Bol, de
 * tegenoverliggende zijden ongeveer even lang (een flauwe kanteling mag), de vorm ongeveer goed en niet te ver van de
 * eerste schatting.
 */
export function aannemelijk(q: Vierhoek, verhouding: number, start?: Vierhoek): boolean {
  let teken = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i] as Punt;
    const b = q[(i + 1) % 4] as Punt;
    const c = q[(i + 2) % 4] as Punt;
    const kruis = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (kruis === 0) return false;
    if (teken === 0) teken = Math.sign(kruis);
    else if (Math.sign(kruis) !== teken) return false;
  }
  const [boven, rechts, onder, links] = zijden(q);
  if (Math.min(boven, onder) / Math.max(boven, onder) < 0.72) return false;
  if (Math.min(rechts, links) / Math.max(rechts, links) < 0.72) return false;
  const vorm = (rechts + links) / (boven + onder);
  if (vorm < verhouding * 0.75 || vorm > verhouding * 1.3) return false;
  if (start) {
    const maat = (zijden(start)[0] + zijden(start)[2]) / 2;
    for (let i = 0; i < 4; i++) {
      const a = q[i] as Punt;
      const b = start[i] as Punt;
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.2 * maat) return false;
    }
  }
  return true;
}

/** Liggen twee vierhoeken zo goed als op dezelfde plek (elke hoek binnen `speling` × de breedte)? */
export function vierhoekBijnaGelijk(a: Vierhoek, b: Vierhoek, speling = 0.015): boolean {
  const maat = (zijden(a)[0] + zijden(a)[2]) / 2;
  for (let i = 0; i < 4; i++) if (Math.hypot((a[i] as Punt)[0] - (b[i] as Punt)[0], (a[i] as Punt)[1] - (b[i] as Punt)[1]) > speling * maat) return false;
  return true;
}

export function verplaatsVierhoek(q: Vierhoek, schaal: number, dx = 0, dy = 0): Vierhoek {
  return q.map(([x, y]) => [x * schaal + dx, y * schaal + dy]) as Vierhoek;
}

/**
 * De projectie van het document naar het beeld: (u, v) loopt over het document van linksboven (0, 0) naar rechtsonder
 * (1, 1); terug komt het punt in het beeld. Buiten 0–1 mag ook: dat is de ruimte rond het document.
 */
export function projectie(q: Vierhoek): (u: number, v: number) => Punt {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const den = dx1 * dy2 - dx2 * dy1;
  const gg = den !== 0 ? (sx * dy2 - dx2 * sy) / den : 0;
  const hh = den !== 0 ? (dx1 * sy - sx * dy1) / den : 0;
  const a = x1 - x0 + gg * x1;
  const b = x3 - x0 + hh * x3;
  const d = y1 - y0 + gg * y1;
  const e = y3 - y0 + hh * y3;
  return (u, v) => {
    const w = gg * u + hh * v + 1;
    return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w];
  };
}

/** Een stuk van het document (in u en v, mag buiten 0–1 steken) met de maat waarin het wordt uitgesneden. */
export interface DocStuk {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

/**
 * Het stuk dat de server leest, voor een document met de code: het kader (verhouding 1,586), iets breder dan het
 * document, met het midden van de code op 22,5% boven de onderrand (het midden van de onderste 45% waar de server
 * zoekt). `hoogte` en `codeBoven` zijn de maten van het document ten opzichte van zijn breedte (DOC_MAAT).
 */
export function leesStuk(hoogte: number, codeBoven: number): DocStuk {
  const w = 1.08;
  const h = w / 1.586;
  const codeV = 1 - codeBoven / hoogte;
  const onder = codeV + (0.225 * h) / hoogte;
  return { u0: 0.5 - w / 2, u1: 0.5 + w / 2, v0: onder - h / hoogte, v1: onder };
}

/** Het vak van 3 bij 4 rond een stuk, waarin dat stuk precies op de plek van het kader ligt. `hoogte`: van het document. */
export function vakStuk(stuk: DocStuk, hoogte: number): DocStuk {
  const w = (stuk.u1 - stuk.u0) / 0.88;
  const h = (w * 4) / 3 / hoogte;
  const mu = (stuk.u0 + stuk.u1) / 2;
  const mv = (stuk.v0 + stuk.v1) / 2;
  return { u0: mu - w / 2, u1: mu + w / 2, v0: mv - h / 2, v1: mv + h / 2 };
}

/**
 * Trekt een stuk van het document recht: uit een RGBA-beeld (`bron`, `bronB` × `bronH`) naar een nieuw RGBA-beeld van
 * `uitB` × `uitH`. Wat buiten het beeld valt, wordt zwart. Tussen de pixels wordt gemengd (bilineair): scherper voor
 * het lezen van de kleine letters.
 */
export function trekRecht(bron: ArrayLike<number>, bronB: number, bronH: number, q: Vierhoek, stuk: DocStuk, uitB: number, uitH: number): Uint8ClampedArray {
  const uit = new Uint8ClampedArray(uitB * uitH * 4);
  const naar = projectie(q);
  for (let y = 0; y < uitH; y++) {
    const v = stuk.v0 + ((y + 0.5) / uitH) * (stuk.v1 - stuk.v0);
    for (let x = 0; x < uitB; x++) {
      const u = stuk.u0 + ((x + 0.5) / uitB) * (stuk.u1 - stuk.u0);
      const [px, py] = naar(u, v);
      const o = (y * uitB + x) * 4;
      uit[o + 3] = 255;
      const x0 = Math.floor(px);
      const y0 = Math.floor(py);
      if (x0 < 0 || y0 < 0 || x0 >= bronB - 1 || y0 >= bronH - 1) continue;
      const fx = px - x0;
      const fy = py - y0;
      const i = (y0 * bronB + x0) * 4;
      const j = i + bronB * 4;
      for (let k = 0; k < 3; k++) {
        const boven = (bron[i + k] ?? 0) * (1 - fx) + (bron[i + 4 + k] ?? 0) * fx;
        const onder = (bron[j + k] ?? 0) * (1 - fx) + (bron[j + 4 + k] ?? 0) * fx;
        uit[o + k] = boven * (1 - fy) + onder * fy;
      }
    }
  }
  return uit;
}
