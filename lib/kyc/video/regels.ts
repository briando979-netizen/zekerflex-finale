// ---------------------------------------------------------------------------
// Video-opname van de ID-controle (17 dec 2026, eigenaar: "bij de knop drukken begint de opname van de achterkant en de video
// voorkant met geluid voor onze eigen safe, en wanneer de laatste stap is gedaan en op indienen wordt geklikt stopt hij").
// Doel: iemand tegenhouden die het ID van een ander laat zien, bijvoorbeeld op een tweede telefoon. Alleen zichtbaar en
// eerlijk: de werker leest vooraf wat, waarom, wie en hoe lang (lib/i18n/scan-extra.ts) en ziet tijdens de opname altijd een
// rood bolletje "Opname". Dit bestand is puur (geen database, geen DOM): constanten en rekenregels voor de browser, de
// server en Beheer. Alle hulpjes zijn getest in tests/id-video-regels.test.ts.
// ---------------------------------------------------------------------------

export const VIDEO = {
  /** de opname stopt na zoveel milliseconden (ongeveer 6 minuten), met de vlag "afgekapt" */
  maxMs: 6 * 60_000,
  /** de server rekent met wat de browser meldt, met wat marge (6 min en 40 s) voordat hij zelf afkapt */
  maxMsServer: 400_000,
  /** alle segmenten samen */
  maxBytes: 40_000_000,
  /** één segment (het moet door Caddy en door het verzoek van 25 MB); de browser begint een nieuw segment rond 10 MB */
  maxBytesSegment: 16_000_000,
  segmentWisselBytes: 10_000_000,
  maxSegmenten: 12,
  /** lage bitrate: ongeveer 5 MB per minuut, zodat de foto's (op hoge resolutie) en het insturen er niet onder lijden */
  videoBitsPerSecond: 750_000,
  audioBitsPerSecond: 48_000,
  /** zo groot is het beeld van de opname; de foto's komen apart, op de volle resolutie van de camera */
  beeldBreedte: 640,
  beeldFps: 15,
  /** nieuwe segmenten worden aangenomen tot zoveel tijd na het eerste segment van deze controle */
  sessieVensterMs: 3 * 3_600_000,
  /** hoeveel controles per persoon tegelijk (tegen misbruik van de opslag) */
  maxSessiesPerPersoon: 8,
  /** pogingen van de browser om een segment te uploaden voordat de vlag "upload mislukt" volgt */
  uploadPogingen: 4,
} as const;

/**
 * Bewaartermijnen in dagen, na het besluit (goedgekeurd, afgewezen) of na de controle (nog niet beoordeeld).
 * `zonderControle`: er is wel een video aangekomen maar nooit een controle ingediend (de werker stopte of het indienen
 * mislukte): zonder dossier valt er niets te beoordelen, dus kort bewaren.
 */
export const BEWAAR_DAGEN = { goedgekeurd: 30, afgewezen: 180, nietBeoordeeld: 60, zonderControle: 7 } as const;

const DAG_MS = 86_400_000;

/** Vlaggen van de video in het dossier. `server`: door de server vastgesteld; de andere meldt de browser (best effort). */
export const VIDEO_VLAGGEN = {
  "geen-video": { tekst: "Geen video: dit toestel of deze browser kan niet opnemen", server: false },
  "geen-geluid": { tekst: "Geen geluid: de microfoon is geweigerd of niet beschikbaar", server: false },
  afgekapt: { tekst: "Opname afgekapt: de grens van ongeveer 6 minuten of 40 MB is bereikt", server: false },
  "upload-mislukt": { tekst: "Video niet (helemaal) aangekomen: het uploaden is na een paar pogingen mislukt", server: false },
  "niet-aangekomen": { tekst: "Video niet aangekomen: er is geen opname ontvangen bij deze controle", server: true },
} as const;
export type VideoVlag = keyof typeof VIDEO_VLAGGEN;

/** Wat de browser mag melden (de enige vlag die de server zelf vaststelt, "niet-aangekomen", kan hij niet melden). */
export const MELDBARE_VLAGGEN = ["geen-video", "geen-geluid", "afgekapt", "upload-mislukt"] as const;
export type MeldbareVlag = (typeof MELDBARE_VLAGGEN)[number];

/** "geen-geluid,afgekapt" → ["geen-geluid","afgekapt"]; onbekende waarden, dubbelen en te veel worden genegeerd. */
export function leesVlaggen(invoer: unknown): MeldbareVlag[] {
  if (typeof invoer !== "string") return [];
  const uit: MeldbareVlag[] = [];
  for (const deel of invoer.split(",").slice(0, 8)) {
    const v = deel.trim();
    if ((MELDBARE_VLAGGEN as readonly string[]).includes(v) && !uit.includes(v as MeldbareVlag)) uit.push(v as MeldbareVlag);
  }
  return uit;
}

const SESSIE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** Het nummer van één controlepoging: een willekeurige UUID uit de browser (crypto.randomUUID). */
export function isVideoSessie(v: unknown): v is string {
  return typeof v === "string" && SESSIE.test(v);
}

export type VideoSoort = "video/mp4" | "video/webm";

// Beeldformaten die ook met "ftyp" beginnen (HEIC, AVIF): geen video
const BEELD_MERKEN = new Set(["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1", "avif", "avis", "crx "]);

/**
 * Het soort video aan de inhoud zelf (de eerste bytes), nooit aan wat de browser opgeeft: WebM/Matroska begint met
 * 1A 45 DF A3, MP4 met een "ftyp"-blok op plaats 4. Alles anders, ook een foto of een ander bestand dat zich "video" noemt, is null.
 */
export function videoSoortUitBytes(bytes: Uint8Array): VideoSoort | null {
  if (bytes.length < 16) return null;
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const merk = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
    return BEELD_MERKEN.has(merk) ? null : "video/mp4";
  }
  return null;
}

/**
 * Het Range-verzoek van een speler ("bytes=0-1", "bytes=100-", "bytes=-500"). `null` = geen Range (het hele bestand),
 * "ongeldig" = antwoord 416. Eén bereik; meerdere bereiken worden als het eerste behandeld.
 */
export function leesRange(header: string | null | undefined, grootte: number): { start: number; end: number } | "ongeldig" | null {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)(?:,.*)?$/.exec(header.trim());
  if (!m || grootte <= 0) return "ongeldig";
  const [, a, b] = m;
  if (a === "" && b === "") return "ongeldig";
  if (a === "") {
    const laatste = Number(b);
    if (!Number.isFinite(laatste) || laatste <= 0) return "ongeldig";
    return { start: Math.max(0, grootte - laatste), end: grootte - 1 };
  }
  const start = Number(a);
  const end = b === "" ? grootte - 1 : Math.min(Number(b), grootte - 1);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= grootte || end < start) return "ongeldig";
  return { start, end };
}

export type ControleStand = "VERIFIED" | "REJECTED" | "PENDING";

/**
 * Tot wanneer de video bewaard wordt (daarna ruimt de ronde hem op, lib/kyc/video/opslag.ts):
 *  - goedgekeurd: 30 dagen na het besluit;
 *  - afgewezen (ook bij fraude): 180 dagen na het besluit;
 *  - nog niet beoordeeld: 60 dagen na de controle;
 *  - zonder controle (nooit ingediend): 7 dagen na de eerste opname.
 */
export function bewaarTot(i: { stand: ControleStand | null; besluitOp: Date | null; controleOp: Date | null; opnameOp: Date }): Date {
  if (i.stand === "VERIFIED") return new Date((i.besluitOp ?? i.controleOp ?? i.opnameOp).getTime() + BEWAAR_DAGEN.goedgekeurd * DAG_MS);
  if (i.stand === "REJECTED") return new Date((i.besluitOp ?? i.controleOp ?? i.opnameOp).getTime() + BEWAAR_DAGEN.afgewezen * DAG_MS);
  if (i.stand === "PENDING") return new Date((i.controleOp ?? i.opnameOp).getTime() + BEWAAR_DAGEN.nietBeoordeeld * DAG_MS);
  return new Date(i.opnameOp.getTime() + BEWAAR_DAGEN.zonderControle * DAG_MS);
}

export interface ControleKort {
  status: ControleStand;
  /** wanneer er besloten is (goedgekeurd of afgewezen); null zolang de controle wacht */
  besluitOp: Date | null;
  controleOp: Date;
}

/**
 * Wat de bewaartermijn van een controle (IdentityVerification) nodig heeft. Goedgekeurd: het tijdstip van goedkeuren
 * (`verifiedAt`, anders de laatste wijziging); afgewezen: de laatste wijziging; alle andere standen tellen als "wacht".
 */
export function controleKortUitRij(rij: { status: string; verifiedAt: Date | null; updatedAt: Date; createdAt: Date }): ControleKort {
  const status: ControleStand = rij.status === "VERIFIED" ? "VERIFIED" : rij.status === "REJECTED" ? "REJECTED" : "PENDING";
  return { status, besluitOp: status === "VERIFIED" ? (rij.verifiedAt ?? rij.updatedAt) : status === "REJECTED" ? rij.updatedAt : null, controleOp: rij.createdAt };
}

/** Hoeveel hele dagen nog (0 = vandaag of al voorbij). */
export function dagenOver(tot: Date, nu: Date): number {
  return Math.max(0, Math.ceil((tot.getTime() - nu.getTime()) / DAG_MS));
}

/** Wat een segment waard is voor de server: een opname per camera (achter = document, voor = selfie en hoofddraai). */
export type VideoKant = "achter" | "voor";

export function isVideoKant(v: unknown): v is VideoKant {
  return v === "achter" || v === "voor";
}

/**
 * Het bestandstype dat de browser voor de opname gebruikt, het eerste dat `isOndersteund` (MediaRecorder.isTypeSupported)
 * goedkeurt. Apple-toestellen (iPhone, iPad, Safari) nemen mp4 met H.264 op en spelen dat ook zonder gedoe af; Android en
 * Chrome nemen WebM op. Geeft null als niets lukt: dan is er geen opname, en gaat de controle gewoon door.
 */
export function kiesOpnameType(isOndersteund: (type: string) => boolean, userAgent: string): string | null {
  const mp4 = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4"];
  // VP8 eerst: lichter voor de processor dan VP9, en het beeld is klein; de foto's van het document gaan er niet trager door
  const webm = ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus", "video/webm"];
  // alleen Safari en browsers op iOS gebruiken de WebKit-motor zonder "Chrome"/"Android" erin: daar eerst mp4
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (/Safari\//.test(userAgent) && !/Chrome|Chromium|Android|Firefox/.test(userAgent));
  for (const type of apple ? [...mp4, ...webm] : [...webm, ...mp4]) {
    try {
      if (isOndersteund(type)) return type;
    } catch {
      /* een browser die de vraag niet snapt: volgende */
    }
  }
  return null;
}
