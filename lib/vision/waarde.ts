// ---------------------------------------------------------------------------
// XR Vision (27 dec 2026, eigenaar: "met de camera van een telefoon objecten herkennen en scannen en de waarde zien").
// De rekenkern: welk voorwerp het herkenningsmodel ziet (de 80 soorten van COCO, EfficientDet-Lite0), hoe het in het
// Nederlands heet, wat het ongeveer waard is (tweedehands en nieuw, in Nederland) en wat de staat daaraan verandert.
// Puur en browser-veilig: de camera (components/vision/XrVision.tsx), de AI-schatting (lib/vision/schat-ai.ts) en de
// tests lezen hetzelfde. De tabel geeft per soort een bandbreedte; de pagina noemt één bedrag (het midden, of het bedrag
// van de AI die merk, model en staat op de foto ziet). Een schatting van wat zoiets in Nederland opbrengt, geen taxatie.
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

/**
 * Eén bedrag zoals XR Vision het noemt (28 dec 2026, eigenaar: "echt exact het bedrag zeggen", dus geen van–tot meer):
 * hele euro's, onder € 10 op 50 cent, onder € 1 op 5 cent.
 */
export function bedragAf(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n < 1) return Math.round(n * 20) / 20 || 0.05;
  if (n < 10) return Math.round(n * 2) / 2;
  return Math.round(n);
}

/** Waar de waarde van één regel uit volgt: de soort en de prijzen uit de tabel of van de AI. */
export type Basis = Pick<VisionKlasse, "soort" | "tweedehands" | "nieuw"> & {
  /** het bedrag dat de AI op de foto noemde (voor de staat "gebruikt"), boven het midden van de tabel */
  punt?: number;
};

const midden = (b: Bereik) => (b[0] + b[1]) / 2;

/**
 * Wat één stuk in deze staat waard is, als één bedrag. Gebruikt: het bedrag van de AI, anders het midden van wat zoiets
 * tweedehands opbrengt. Zo goed als nieuw ±30 procent meer (hooguit 85 procent van de nieuwprijs), nieuw en ongebruikt
 * ±80 procent van de nieuwprijs (nooit minder dan zo goed als nieuw), beschadigd ±35 procent. Eten: de winkelprijs.
 * Zonder prijs (dier, openbaar): null.
 */
export function waardeVan(b: Basis, staat: Staat): number | null {
  if (b.soort === "eten") return b.nieuw ? bedragAf(midden(b.nieuw)) : null;
  const gebruikt = b.punt !== undefined && b.punt > 0 ? b.punt : b.tweedehands ? midden(b.tweedehands) : null;
  if (gebruikt === null) return null;
  const nieuwprijs = b.nieuw ? midden(b.nieuw) : null;
  const alsNieuw = nieuwprijs ? Math.max(gebruikt, Math.min(gebruikt * 1.3, nieuwprijs * 0.85)) : gebruikt * 1.3;
  if (staat === "als-nieuw") return bedragAf(alsNieuw);
  if (staat === "nieuw") return bedragAf(nieuwprijs ? Math.max(nieuwprijs * 0.8, alsNieuw) : gebruikt * 1.6);
  if (staat === "beschadigd") return bedragAf(gebruikt * 0.35);
  return bedragAf(gebruikt);
}

/** € 1.250 of € 3,50 (Nederlandse schrijfwijze, zonder ,00 bij hele euro's). */
export function euro(n: number): string {
  const heel = Number.isInteger(n);
  return `€ ${n.toLocaleString("nl-NL", { minimumFractionDigits: heel ? 0 : 2, maximumFractionDigits: heel ? 0 : 2 })}`;
}

/** Het bedrag als tekst: "€ 425", of waarom er geen bedrag is. */
export function prijsTekst(n: number | null): string {
  if (n === null) return "geen prijs";
  if (n <= 0) return "geen doorverkoopwaarde";
  return euro(n);
}

/** Eén regel op de scanlijst. */
export interface ScanItem {
  id: string;
  naam: string;
  /** de Engelse naam uit het model (voor de tabel); leeg bij een eigen regel */
  label: string;
  aantal: number;
  staat: Staat;
  /** wat één stuk in deze staat waard is, als één bedrag (null = geen prijs) */
  bedrag: number | null;
  /** waar het bedrag uit volgt (tabel of AI): een andere staat rekent hiermee opnieuw */
  basis: Basis;
  /** "tabel" = de schatting voor dit soort voorwerp, "ai" = de AI keek naar de foto (merk, model, staat) */
  bron: "tabel" | "ai";
  /** de AI noemt soms merk en model, en een korte uitleg */
  merkModel?: string;
  uitleg?: string;
  /** kleine foto van het voorwerp (data-URL, alleen in deze browser) */
  foto?: string;
  op: string;
}

const stuks = (aantal: number) => Math.min(999, Math.max(1, Math.floor(Number(aantal) || 1)));

/** Het totaal van de lijst als één bedrag, aantallen meegeteld. */
export function totaal(items: readonly Pick<ScanItem, "aantal" | "bedrag">[]): number {
  let som = 0;
  for (const i of items) {
    if (i.bedrag === null || !Number.isFinite(i.bedrag)) continue;
    som += i.bedrag * stuks(i.aantal);
  }
  return Math.round(som * 100) / 100;
}

/**
 * Een regel uit de opslag van de browser, of null als hij niet klopt. Een regel van vóór 28 dec had nog een van–tot
 * ("waarde"): die krijgt hier zijn ene bedrag.
 */
export function leesItem(raw: unknown): ScanItem | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const { waarde: _oud, ...r } = raw as ScanItem & { waarde?: unknown };
  if (typeof r.id !== "string" || typeof r.naam !== "string" || !isStaat(r.staat)) return null;
  if (!r.basis || typeof r.basis !== "object" || typeof r.basis.soort !== "string") return null;
  const bedrag = typeof r.bedrag === "number" && Number.isFinite(r.bedrag) ? r.bedrag : waardeVan(r.basis, r.staat);
  return { ...r, aantal: stuks(r.aantal), bedrag };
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
  const kop = ["Voorwerp", "Merk en model", "Aantal", "Staat", "Waarde per stuk (EUR)", "Waarde totaal (EUR)", "Bron", "Gescand op"];
  const staatLabel = (s: Staat) => STATEN.find((x) => x.id === s)?.label ?? s;
  const regels = items.map((i) =>
    [
      hoofdletter(i.naam),
      i.merkModel ?? "",
      stuks(i.aantal),
      staatLabel(i.staat),
      i.bedrag ?? "",
      i.bedrag === null ? "" : Math.round(i.bedrag * stuks(i.aantal) * 100) / 100,
      i.bron === "ai" ? "AI op je foto" : "Schatting voor dit soort voorwerp",
      i.op,
    ]
      .map((v) => cel(v))
      .join(";"),
  );
  return [kop.join(";"), ...regels, ["Totaal", "", "", "", "", totaal(items), "", ""].map((v) => cel(v)).join(";")].join("\r\n");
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
  /** wat dit voorwerp, zoals op de foto, tweedehands opbrengt: één bedrag */
  prijs: number;
  nieuwprijs: number | null;
  uitleg: string;
}

/** De basis voor een andere staat uit een AI-schatting: het bedrag van de AI en de nieuwprijs. */
export function aiBasis(s: AiSchatting): Basis {
  return { soort: "spul", tweedehands: [s.prijs * 0.8, s.prijs * 1.2], nieuw: s.nieuwprijs ? [s.nieuwprijs, s.nieuwprijs] : null, punt: s.prijs };
}

const MAX_WAARDE = 1_000_000;
const tekst = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/**
 * Het antwoord van de AI soepel lezen (een model levert soms een getal als tekst, of toch een van–tot: dan het midden).
 * Zonder herkenbaar voorwerp of zonder bedrag: null, dan blijft de schatting voor dit soort voorwerp staan.
 */
export function leesAiSchatting(raw: unknown): AiSchatting | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const naam = tekst(r.naam, 80);
  if (!naam || /^(onbekend|unknown|geen|none|persoon|person)$/i.test(naam)) return null;
  let prijs = leesBedrag(r.prijs ?? r.bedrag ?? r.waarde);
  if (prijs === null) {
    const laag = leesBedrag(r.tweedehandsLaag ?? r.laag);
    const hoog = leesBedrag(r.tweedehandsHoog ?? r.hoog);
    prijs = laag !== null && hoog !== null ? (laag + hoog) / 2 : (laag ?? hoog);
  }
  if (prijs === null || prijs <= 0 || prijs > MAX_WAARDE) return null;
  const nieuw = leesBedrag(r.nieuwprijs);
  return {
    naam,
    merkModel: tekst(r.merkModel, 80),
    prijs: bedragAf(prijs),
    nieuwprijs: nieuw !== null && nieuw > 0 && nieuw <= MAX_WAARDE ? bedragAf(nieuw) : null,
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
