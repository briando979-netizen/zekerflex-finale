// ---------------------------------------------------------------------------
// XR Vision (27 dec 2026, eigenaar: "met de camera van een telefoon objecten herkennen en scannen en de waarde zien").
// De rekenkern: welk voorwerp het herkenningsmodel ziet (de 80 soorten van COCO, EfficientDet-Lite0), hoe het in het
// Nederlands heet, wat het ongeveer waard is (tweedehands en nieuw, in Nederland) en wat de staat daaraan verandert.
// Puur en browser-veilig: de camera (components/vision/XrVision.tsx), de AI-schatting (lib/vision/schat-ai.ts) en de
// tests lezen hetzelfde. De bedragen zijn een indicatie (wat zoiets in Nederland meestal kost of opbrengt), geen taxatie.
// ---------------------------------------------------------------------------

/** spul = heeft een prijs; eten = winkelprijs; dier en openbaar = wel een naam, geen prijs; persoon = nooit tonen */
export type Soort = "spul" | "voertuig" | "eten" | "dier" | "openbaar" | "persoon";

export type Bereik = readonly [number, number];

export interface VisionKlasse {
  naam: string;
  soort: Soort;
  /** wat het tweedehands meestal opbrengt (Marktplaats-niveau) */
  tweedehands: Bereik | null;
  /** wat het nieuw ongeveer kost */
  nieuw: Bereik | null;
}

const spul = (naam: string, tweedehands: Bereik, nieuw: Bereik): VisionKlasse => ({ naam, soort: "spul", tweedehands, nieuw });
const voertuig = (naam: string, tweedehands: Bereik, nieuw: Bereik): VisionKlasse => ({ naam, soort: "voertuig", tweedehands, nieuw });
const eten = (naam: string, winkel: Bereik): VisionKlasse => ({ naam, soort: "eten", tweedehands: null, nieuw: winkel });
const zonder = (naam: string, soort: "dier" | "openbaar" | "persoon"): VisionKlasse => ({ naam, soort, tweedehands: null, nieuw: null });

/** De 80 soorten die het model kent (Engelse naam uit het model → Nederlands, soort en waarde). */
export const KLASSEN: Readonly<Record<string, VisionKlasse>> = {
  person: zonder("persoon", "persoon"),
  bicycle: voertuig("fiets", [80, 450], [450, 1500]),
  car: voertuig("auto", [2500, 25000], [20000, 50000]),
  motorcycle: voertuig("motor of scooter", [800, 8000], [2500, 18000]),
  airplane: zonder("vliegtuig", "openbaar"),
  bus: zonder("bus", "openbaar"),
  train: zonder("trein", "openbaar"),
  truck: voertuig("vrachtwagen of bestelbus", [5000, 40000], [35000, 120000]),
  boat: voertuig("boot", [800, 15000], [5000, 60000]),
  "traffic light": zonder("verkeerslicht", "openbaar"),
  "fire hydrant": zonder("brandkraan", "openbaar"),
  "stop sign": zonder("stopbord", "openbaar"),
  "parking meter": zonder("parkeermeter", "openbaar"),
  bench: spul("bankje", [20, 120], [80, 350]),
  bird: zonder("vogel", "dier"),
  cat: zonder("kat", "dier"),
  dog: zonder("hond", "dier"),
  horse: zonder("paard", "dier"),
  sheep: zonder("schaap", "dier"),
  cow: zonder("koe", "dier"),
  elephant: zonder("olifant", "dier"),
  bear: zonder("beer", "dier"),
  zebra: zonder("zebra", "dier"),
  giraffe: zonder("giraf", "dier"),
  backpack: spul("rugzak", [10, 60], [30, 150]),
  umbrella: spul("paraplu", [3, 15], [10, 40]),
  handbag: spul("handtas", [15, 150], [40, 400]),
  tie: spul("stropdas", [3, 15], [15, 60]),
  suitcase: spul("koffer", [20, 90], [60, 250]),
  frisbee: spul("frisbee", [2, 8], [5, 20]),
  skis: spul("ski's", [40, 200], [200, 600]),
  snowboard: spul("snowboard", [50, 200], [250, 600]),
  "sports ball": spul("bal", [5, 20], [15, 50]),
  kite: spul("vlieger", [5, 25], [15, 80]),
  "baseball bat": spul("honkbalknuppel", [10, 40], [25, 120]),
  "baseball glove": spul("honkbalhandschoen", [10, 40], [30, 150]),
  skateboard: spul("skateboard", [15, 60], [50, 150]),
  surfboard: spul("surfplank", [80, 350], [300, 900]),
  "tennis racket": spul("tennisracket", [15, 60], [60, 220]),
  bottle: spul("fles", [1, 10], [2, 25]),
  "wine glass": spul("wijnglas", [1, 5], [3, 15]),
  cup: spul("kopje of beker", [1, 5], [3, 15]),
  fork: spul("vork", [0.5, 3], [2, 10]),
  knife: spul("mes", [1, 10], [3, 60]),
  spoon: spul("lepel", [0.5, 3], [2, 10]),
  bowl: spul("kom", [1, 6], [4, 20]),
  banana: eten("banaan", [0.2, 0.4]),
  apple: eten("appel", [0.3, 0.6]),
  sandwich: eten("broodje", [2, 6]),
  orange: eten("sinaasappel", [0.3, 0.7]),
  broccoli: eten("broccoli", [1, 2.5]),
  carrot: eten("wortel", [0.1, 0.3]),
  "hot dog": eten("hotdog", [2, 5]),
  pizza: eten("pizza", [5, 14]),
  donut: eten("donut", [1, 3]),
  cake: eten("taart", [8, 30]),
  chair: spul("stoel", [10, 60], [40, 250]),
  couch: spul("bank (zitbank)", [75, 400], [400, 1500]),
  "potted plant": spul("plant in pot", [5, 25], [10, 60]),
  bed: spul("bed", [50, 300], [300, 1200]),
  "dining table": spul("eettafel", [40, 250], [200, 900]),
  toilet: spul("toilet", [20, 80], [120, 400]),
  tv: spul("televisie", [60, 400], [250, 1200]),
  laptop: spul("laptop", [150, 700], [500, 1800]),
  mouse: spul("computermuis", [5, 25], [15, 80]),
  remote: spul("afstandsbediening", [3, 15], [10, 35]),
  keyboard: spul("toetsenbord", [8, 40], [25, 150]),
  "cell phone": spul("mobiele telefoon", [60, 500], [200, 1300]),
  microwave: spul("magnetron", [20, 70], [60, 250]),
  oven: spul("oven", [50, 250], [300, 900]),
  toaster: spul("broodrooster", [8, 25], [25, 80]),
  sink: spul("gootsteen", [20, 100], [80, 300]),
  refrigerator: spul("koelkast", [80, 350], [350, 1200]),
  book: spul("boek", [1, 8], [10, 30]),
  clock: spul("klok", [5, 40], [15, 120]),
  vase: spul("vaas", [3, 25], [10, 60]),
  scissors: spul("schaar", [1, 6], [5, 20]),
  "teddy bear": spul("knuffel", [2, 10], [10, 35]),
  "hair drier": spul("föhn", [5, 20], [20, 80]),
  toothbrush: spul("tandenborstel", [0, 0], [2, 60]),
};

/** Andere namen die sommige versies van het model gebruiken. */
const ALIAS: Readonly<Record<string, string>> = {
  tvmonitor: "tv",
  sofa: "couch",
  motorbike: "motorcycle",
  aeroplane: "airplane",
  diningtable: "dining table",
  pottedplant: "potted plant",
  "mobile phone": "cell phone",
  "hair dryer": "hair drier",
};

/** De soort bij een naam uit het model; onbekend = null. */
export function klasseVan(label: string | null | undefined): VisionKlasse | null {
  const l = (label ?? "").trim().toLowerCase();
  const sleutel = Object.hasOwn(ALIAS, l) ? (ALIAS[l] ?? l) : l;
  return Object.hasOwn(KLASSEN, sleutel) ? (KLASSEN[sleutel] ?? null) : null;
}

/** Wordt een herkend voorwerp in beeld getoond? Personen nooit: XR Vision kijkt naar spullen, niet naar mensen. */
export function tonen(k: VisionKlasse | null): k is VisionKlasse {
  return k !== null && k.soort !== "persoon";
}

/** Kan het op de scanlijst (heeft het een prijs)? */
export function heeftWaarde(k: VisionKlasse | null): boolean {
  return k !== null && (k.soort === "spul" || k.soort === "voertuig" || k.soort === "eten") && k.nieuw !== null;
}

export type Staat = "nieuw" | "als-nieuw" | "gebruikt" | "beschadigd";

export const STATEN: readonly { id: Staat; label: string }[] = [
  { id: "nieuw", label: "Nieuw, ongebruikt" },
  { id: "als-nieuw", label: "Zo goed als nieuw" },
  { id: "gebruikt", label: "Gebruikt" },
  { id: "beschadigd", label: "Beschadigd of kapot" },
];

export function isStaat(v: unknown): v is Staat {
  return v === "nieuw" || v === "als-nieuw" || v === "gebruikt" || v === "beschadigd";
}

/** Een bedrag afgerond zoals een mens het noemt: € 3,50, € 45, € 120, € 1.250. */
export function rondAf(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n < 1) return Math.round(n * 20) / 20 || 0.05;
  if (n < 10) return Math.round(n * 2) / 2;
  if (n < 200) return Math.round(n / 5) * 5 || 5;
  if (n < 2000) return Math.round(n / 10) * 10;
  return Math.round(n / 50) * 50;
}

/**
 * Wat het voorwerp in deze staat ongeveer waard is. Eten heeft alleen een winkelprijs. Nieuw en ongebruikt brengt bij
 * doorverkoop meestal 75 tot 90 procent van de nieuwprijs op; beschadigd hooguit de onderkant van de tweedehandsprijs.
 */
export function schatting(k: Pick<VisionKlasse, "soort" | "tweedehands" | "nieuw">, staat: Staat): Bereik | null {
  if (k.soort === "eten") return k.nieuw ? [rondAf(k.nieuw[0]), rondAf(k.nieuw[1])] : null;
  const t = k.tweedehands;
  if (staat === "nieuw") {
    const n = k.nieuw ?? (t ? ([t[0] * 1.6, t[1] * 1.6] as const) : null);
    return n ? [rondAf(n[0] * 0.75), rondAf(n[1] * 0.9)] : null;
  }
  if (!t) return null;
  if (staat === "als-nieuw") return [rondAf((t[0] + t[1]) / 2), rondAf(t[1])];
  if (staat === "beschadigd") return [rondAf(t[0] * 0.3), rondAf(t[0])];
  return [rondAf(t[0]), rondAf(t[1])];
}

/** € 1.250 of € 3,50 (Nederlandse schrijfwijze, zonder ,00 bij hele euro's). */
export function euro(n: number): string {
  const heel = Number.isInteger(n);
  return `€ ${n.toLocaleString("nl-NL", { minimumFractionDigits: heel ? 0 : 2, maximumFractionDigits: heel ? 0 : 2 })}`;
}

export function bereikTekst(b: Bereik | null): string {
  if (!b) return "geen prijs";
  if (b[1] <= 0) return "geen doorverkoopwaarde";
  return b[0] === b[1] ? euro(b[0]) : `${euro(b[0])} – ${euro(b[1])}`;
}

/** Eén regel op de scanlijst. */
export interface ScanItem {
  id: string;
  naam: string;
  /** de Engelse naam uit het model (voor de tabel); leeg bij een eigen regel */
  label: string;
  aantal: number;
  staat: Staat;
  /** de bandbreedte van de waarde voor één stuk, in deze staat */
  waarde: Bereik | null;
  /** waar de waarde uit volgt (tabel of AI): een andere staat rekent hiermee opnieuw */
  basis: Pick<VisionKlasse, "soort" | "tweedehands" | "nieuw">;
  /** "tabel" = de indicatie hierboven, "ai" = een schatting van de AI op de foto */
  bron: "tabel" | "ai";
  /** de AI noemt soms merk en model, en een korte uitleg */
  merkModel?: string;
  uitleg?: string;
  /** kleine foto van het voorwerp (data-URL, alleen in deze browser) */
  foto?: string;
  op: string;
}

/** Het totaal van de lijst: laag en hoog, aantallen meegeteld. */
export function totaal(items: readonly Pick<ScanItem, "aantal" | "waarde">[]): Bereik {
  let laag = 0;
  let hoog = 0;
  for (const i of items) {
    if (!i.waarde) continue;
    const n = Math.max(1, Math.floor(i.aantal || 1));
    laag += i.waarde[0] * n;
    hoog += i.waarde[1] * n;
  }
  return [Math.round(laag * 100) / 100, Math.round(hoog * 100) / 100];
}

/** "kopje of beker" → "Kopje of beker". */
export function hoofdletter(s: string): string {
  return s ? `${s.charAt(0).toUpperCase()}${s.slice(1)}` : s;
}

/**
 * Een cel voor een CSV die Excel opent: geen formule (=, +, -, @ vooraan) en aanhalingstekens verdubbeld. Een bedrag
 * met een komma (2,5): Excel in het Nederlands leest "2.5" niet als getal.
 */
function cel(v: string | number): string {
  let s = typeof v === "number" ? String(v).replace(".", ",") : v;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** De scanlijst als CSV (puntkomma, zoals Excel in Nederland verwacht). */
export function naarCsv(items: readonly ScanItem[]): string {
  const kop = ["Voorwerp", "Merk en model", "Aantal", "Staat", "Waarde laag (EUR)", "Waarde hoog (EUR)", "Bron", "Gescand op"];
  const staatLabel = (s: Staat) => STATEN.find((x) => x.id === s)?.label ?? s;
  const regels = items.map((i) =>
    [hoofdletter(i.naam), i.merkModel ?? "", i.aantal, staatLabel(i.staat), i.waarde?.[0] ?? "", i.waarde?.[1] ?? "", i.bron === "ai" ? "AI-schatting" : "Indicatie", i.op]
      .map((v) => cel(v))
      .join(";"),
  );
  const [laag, hoog] = totaal(items);
  return [kop.join(";"), ...regels, ["Totaal", "", "", "", laag, hoog, "", ""].map((v) => cel(v)).join(";")].join("\r\n");
}

/** "€ 1.200,50", "1200", 1200 → 1200.5; onleesbaar → null. */
export function leesBedrag(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? v : null;
  if (typeof v !== "string") return null;
  let s = v.replace(/[€\s]|eur(o)?/gi, "");
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d+,\d+$/.test(s)) s = s.replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export interface AiSchatting {
  naam: string;
  merkModel: string;
  waarde: Bereik;
  nieuwprijs: number | null;
  uitleg: string;
}

/** De basis voor een andere staat uit een AI-schatting: de tweedehandsprijs, en de nieuwprijs met wat speling. */
export function aiBasis(s: AiSchatting): Pick<VisionKlasse, "soort" | "tweedehands" | "nieuw"> {
  return { soort: "spul", tweedehands: s.waarde, nieuw: s.nieuwprijs ? [s.nieuwprijs * 0.9, s.nieuwprijs * 1.1] : null };
}

const MAX_WAARDE = 1_000_000;
const tekst = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/**
 * Het antwoord van de AI soepel lezen (een model levert soms een getal als tekst of draait laag en hoog om). Zonder
 * herkenbaar voorwerp of zonder bedrag: null, dan blijft de indicatie staan.
 */
export function leesAiSchatting(raw: unknown): AiSchatting | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const naam = tekst(r.naam, 80);
  if (!naam || /^(onbekend|unknown|geen|none|persoon|person)$/i.test(naam)) return null;
  let laag = leesBedrag(r.tweedehandsLaag ?? r.laag);
  let hoog = leesBedrag(r.tweedehandsHoog ?? r.hoog);
  if (laag === null && hoog === null) return null;
  laag ??= hoog;
  hoog ??= laag;
  if (laag === null || hoog === null) return null;
  if (laag > hoog) [laag, hoog] = [hoog, laag];
  if (hoog > MAX_WAARDE) return null;
  const nieuw = leesBedrag(r.nieuwprijs);
  return {
    naam,
    merkModel: tekst(r.merkModel, 80),
    waarde: [rondAf(laag) || laag, rondAf(hoog) || hoog],
    nieuwprijs: nieuw !== null && nieuw <= MAX_WAARDE ? rondAf(nieuw) : null,
    uitleg: tekst(r.uitleg, 280),
  };
}

export interface Rechthoek {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

/**
 * Welk deel (0 tot 1) van een kader binnen het zichtbare stuk van het beeld valt. De camera vult het telefoonscherm
 * ("cover"): links en rechts valt een flink stuk van het beeld weg. Een voorwerp daar telt niet mee en wordt niet
 * gescand (27 dec live gezien: "1 voorwerp in beeld" zonder kader, want het kopje stond buiten het scherm).
 */
export function zichtbaarDeel(k: Rechthoek, zicht: Rechthoek): number {
  if (k.width <= 0 || k.height <= 0) return 0;
  const b = Math.min(k.originX + k.width, zicht.originX + zicht.width) - Math.max(k.originX, zicht.originX);
  const h = Math.min(k.originY + k.height, zicht.originY + zicht.height) - Math.max(k.originY, zicht.originY);
  return b > 0 && h > 0 ? (b * h) / (k.width * k.height) : 0;
}

/** Zo veel van een kader moet op het scherm staan om mee te tellen. */
export const MIN_ZICHTBAAR = 0.4;

/** Hoe ver twee kaders samenvallen (0 = los, 1 = precies hetzelfde): gedeelde oppervlakte gedeeld door het geheel. */
export function overlap(a: Rechthoek, b: Rechthoek): number {
  const w = Math.min(a.originX + a.width, b.originX + b.width) - Math.max(a.originX, b.originX);
  const h = Math.min(a.originY + a.height, b.originY + b.height) - Math.max(a.originY, b.originY);
  if (w <= 0 || h <= 0) return 0;
  const samen = w * h;
  return samen / (a.width * a.height + b.width * b.height - samen);
}

/**
 * Drempels voor de camera. Een nieuw voorwerp moet het model met 42 procent zekerheid zien. Staat het er al, dan blijft
 * het staan zolang er op dezelfde plek iets met 25 procent wordt gezien, en houdt het zijn naam: het model wisselt per
 * beeld van naam bij hetzelfde voorwerp (27 dec gemeten: één laptop, 1 op 8 beelden "laptop 0,64", de rest "bank 0,36").
 */
export const DREMPEL_NIEUW = 0.42;
export const DREMPEL_HOUDEN = 0.25;
export const ZELFDE_PLEK = 0.5;

/** De grootste foto die de AI-schatting aanneemt (een JPEG van ±640 px is ±60–150 kB). */
export const MAX_FOTO_TEKENS = 700_000;

/** Alleen een JPEG-, PNG- of WebP-foto als data-URL, binnen de grens. */
export function geldigeFoto(v: unknown): v is string {
  return typeof v === "string" && v.length <= MAX_FOTO_TEKENS && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
}
