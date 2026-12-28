// ---------------------------------------------------------------------------
// De video van de ID-controle opslaan, teruglezen en opruimen (17 dec 2026). Zie lib/kyc/video/regels.ts voor het waarom.
//
// Opslag:
//  - de bytes van elk segment staan VERSLEUTELD (AES-256-GCM, lib/security/sealed-secret.ts, doel "id-video") als gewone
//    upload (storeUpload, bestandstype "application/octet-stream"): zonder de sleutel van de server is het geen video, en een
//    gelekte database of back-up toont niets. Er is nooit een openbare URL: kijken kan alleen via de beheerroute
//    (app/api/admin/gebruikers/[id]/video/...), alleen PLATFORM_ADMIN, met een regel in het auditlogboek;
//  - de gegevens per controlepoging (welke segmenten in welke volgorde, de vlaggen, bij welke controle het hoort) staan in
//    KV onder id-video:<userId>:<sessie>. Bewust geen nieuwe tabel: een schemawijziging vraagt een migratie en een
//    nieuwe Prisma-client voor iedereen. Het voorvoegsel staat in ERASABLE_KV_PREFIXES (lib/privacy/user-kv.ts) en de
//    bestanden gaan mee bij het wissen van een account (lib/privacy/anonymize.ts, videoUploadIdsVan).
//
// Bewaren en opruimen (ruimVideosOp, elk uur via /api/internal/kyc/video-opruimen): goedgekeurd 30 dagen na het besluit,
// afgewezen 180 dagen, nog niet beoordeeld 60 dagen na de controle, zonder controle 7 dagen. Het besluit komt uit de controle
// zelf (IdentityVerification.status), niet uit rawPayload: de oude opschoonronde (lib/privacy/sweep.ts) schrijft die na 30
// dagen leeg, en het besluit mag daar niet van afhangen.
//
// Indienen mag nooit mislukken door de video: niets hier gooit een fout naar het indienen toe (verify.ts roept alleen
// koppelControle aan, met een catch), en de upload is een eigen route die de browser naast het indienen aanroept.
// ---------------------------------------------------------------------------

import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvDelete, kvGet, kvListEntries, kvListKeys, kvSet } from "@/lib/storage/kv";
import { deleteUpload, readUpload, storeUpload } from "@/lib/storage/local";
import { openBytes, sealBytes } from "@/lib/security/sealed-secret";
import {
  VIDEO,
  bewaarTot,
  controleKortUitRij,
  isVideoSessie,
  videoSoortUitBytes,
  type ControleKort,
  type MeldbareVlag,
  type VideoKant,
  type VideoSoort,
} from "@/lib/kyc/video/regels";

export const VIDEO_KV_PREFIX = "id-video:";
const DOEL = "id-video";

export interface VideoSegment {
  /** de volgorde in de opname, vanaf 1 */
  n: number;
  kant: VideoKant;
  /** de versleutelde bytes (Upload) */
  uploadId: string;
  mime: VideoSoort;
  /** grootte van het bestand zoals de browser het stuurde */
  bytes: number;
  /** hoe lang dit segment duurde, zoals de browser meldt (begrensd) */
  ms: number;
  /** zat er een audiospoor in (de browser meldt het) */
  geluid: boolean;
  op: string;
}

export interface VideoRecord {
  v: 1;
  userId: string;
  sessie: string;
  /** het begin van de eerste opname van deze poging */
  start: string;
  segmenten: VideoSegment[];
  vlaggen: MeldbareVlag[];
  /** bij welke ID-controle (IdentityVerification.id) deze opname hoort; pas bekend na het indienen */
  verificatieId?: string;
}

const sleutel = (userId: string, sessie: string) => `${VIDEO_KV_PREFIX}${userId}:${sessie}`;

function isRecord(v: unknown, userId: string): v is VideoRecord {
  const r = v as Partial<VideoRecord> | null;
  return Boolean(r && typeof r === "object" && r.v === 1 && r.userId === userId && typeof r.sessie === "string" && typeof r.start === "string" && Array.isArray(r.segmenten) && Array.isArray(r.vlaggen));
}

export async function leesRecord(userId: string, sessie: string): Promise<VideoRecord | null> {
  if (!isVideoSessie(sessie)) return null;
  const r = await kvGet<unknown>(sleutel(userId, sessie)).catch(() => null);
  return isRecord(r, userId) ? r : null;
}

/** Alle opnames van deze persoon, de nieuwste eerst. `strikt`: een storing van de opslag geeft een fout in plaats van een lege lijst. */
export async function lijstVideos(userId: string, strikt = false): Promise<VideoRecord[]> {
  const vraag = kvListEntries<unknown>(`${VIDEO_KV_PREFIX}${userId}:`, 100);
  const rijen = strikt ? await vraag : await vraag.catch(() => []);
  return rijen
    .map((r) => r.value)
    .filter((v): v is VideoRecord => isRecord(v, userId))
    .sort((a, b) => b.start.localeCompare(a.start));
}

/** De upload-id's van alle opnames van deze persoon: voor het wissen van een account (lib/privacy/anonymize.ts). */
export async function videoUploadIdsVan(userId: string): Promise<string[]> {
  // strikt: lukt het opzoeken niet, dan mag het wissen van het account niet stil doorgaan en bestanden zonder verwijzing achterlaten
  return (await lijstVideos(userId, true)).flatMap((r) => r.segmenten.map((s) => s.uploadId));
}

/** De controle waar deze opname bij hoort: de eerste die haar sessie in rawPayload.video heeft. */
async function zoekControle(userId: string, sessie: string, strikt = false): Promise<string | null> {
  const vraag = prisma.identityVerification.findFirst({ where: { userId, rawPayload: { path: ["video", "sessie"], equals: sessie } }, orderBy: { createdAt: "desc" }, select: { id: true } });
  // bij het opslaan een storing negeren (de koppeling volgt later); bij het opruimen juist niet: dan blijft de opname staan
  const rij = strikt ? await vraag : await vraag.catch(() => null);
  return rij?.id ?? null;
}

export type SegmentUitkomst =
  | { ok: true; afgekapt: boolean; dubbel?: boolean }
  | { ok: false; reden: "sessie" | "geen-video" | "te-groot" | "vol" | "venster" | "opslag" };

export interface SegmentInvoer {
  userId: string;
  sessie: string;
  /** de volgorde in de opname, vanaf 1 */
  n: number;
  kant: VideoKant;
  ms: number;
  geluid: boolean;
  /** de browser kapte de opname zelf af (zes minuten of de grootte) */
  afgekapt: boolean;
  bytes: Buffer;
  nu?: Date;
}

/**
 * Eén segment aannemen: de inhoud moet echt een video zijn (de eerste bytes, nooit het opgegeven type), de grootte en het
 * aantal blijven binnen de grenzen, en er mogen niet meer opnames tegelijk zijn dan VIDEO.maxSessiesPerPersoon. Boven de
 * grens van ongeveer 6 minuten of 40 MB wordt niets meer opgeslagen en komt de vlag "afgekapt" (de controle gaat gewoon door).
 */
export async function slaSegmentOp(i: SegmentInvoer): Promise<SegmentUitkomst> {
  const nu = i.nu ?? new Date();
  if (!isVideoSessie(i.sessie) || !Number.isInteger(i.n) || i.n < 1 || i.n > VIDEO.maxSegmenten) return { ok: false, reden: "sessie" };
  const soort = videoSoortUitBytes(i.bytes);
  if (!soort) return { ok: false, reden: "geen-video" };
  if (i.bytes.length > VIDEO.maxBytesSegment) return { ok: false, reden: "te-groot" };

  let record = await leesRecord(i.userId, i.sessie);
  if (!record) {
    const bestaand = await kvListKeys(`${VIDEO_KV_PREFIX}${i.userId}:`, VIDEO.maxSessiesPerPersoon + 2).catch(() => []);
    if (bestaand.length >= VIDEO.maxSessiesPerPersoon) return { ok: false, reden: "vol" };
    record = { v: 1, userId: i.userId, sessie: i.sessie, start: nu.toISOString(), segmenten: [], vlaggen: [] };
  } else if (nu.getTime() - new Date(record.start).getTime() > VIDEO.sessieVensterMs) {
    return { ok: false, reden: "venster" };
  }
  const heeft = record.segmenten.find((s) => s.n === i.n);
  if (heeft) return { ok: true, afgekapt: record.vlaggen.includes("afgekapt"), dubbel: true };

  const ms = Number.isFinite(i.ms) ? Math.max(0, Math.min(Math.round(i.ms), VIDEO.maxMs)) : 0;
  const totaalBytes = record.segmenten.reduce((a, s) => a + s.bytes, 0) + i.bytes.length;
  const totaalMs = record.segmenten.reduce((a, s) => a + s.ms, 0) + ms;
  const teVeel = totaalBytes > VIDEO.maxBytes || totaalMs > VIDEO.maxMsServer || record.segmenten.length >= VIDEO.maxSegmenten;
  if (teVeel) {
    const met = { ...record, vlaggen: record.vlaggen.includes("afgekapt") ? record.vlaggen : [...record.vlaggen, "afgekapt" as const] };
    await kvSet(sleutel(i.userId, i.sessie), met).catch(() => undefined);
    return { ok: true, afgekapt: true };
  }

  let uploadId: string;
  try {
    const opgeslagen = await storeUpload({
      filename: `id-video-${i.n}.bin`,
      mimeType: "application/octet-stream",
      bytes: sealBytes(i.bytes, DOEL),
      uploadedById: i.userId,
    });
    uploadId = opgeslagen.id;
  } catch (err) {
    logger.warn("id-video: opslaan mislukt", { error: (err as Error).message });
    return { ok: false, reden: "opslag" };
  }

  const vlaggen = [...record.vlaggen];
  if (i.afgekapt && !vlaggen.includes("afgekapt")) vlaggen.push("afgekapt");
  if (!i.geluid && !vlaggen.includes("geen-geluid")) vlaggen.push("geen-geluid");
  const verificatieId = record.verificatieId ?? (await zoekControle(i.userId, i.sessie)) ?? undefined;
  const nieuw: VideoRecord = {
    ...record,
    segmenten: [...record.segmenten, { n: i.n, kant: i.kant, uploadId, mime: soort, bytes: i.bytes.length, ms, geluid: i.geluid, op: nu.toISOString() }].sort((a, b) => a.n - b.n),
    vlaggen,
    ...(verificatieId ? { verificatieId } : {}),
  };
  await kvSet(sleutel(i.userId, i.sessie), nieuw);
  return { ok: true, afgekapt: vlaggen.includes("afgekapt") };
}

/**
 * Alleen vlaggen (de browser kon niet opnemen, de microfoon was geweigerd, het uploaden mislukte): zo ziet de beoordelaar het.
 * Maakt zo nodig een lege opname aan, binnen dezelfde grenzen als een segment.
 */
export async function zetVlaggen(userId: string, sessie: string, vlaggen: readonly MeldbareVlag[], nu: Date = new Date()): Promise<boolean> {
  if (!isVideoSessie(sessie) || vlaggen.length === 0) return false;
  let record = await leesRecord(userId, sessie);
  if (!record) {
    const bestaand = await kvListKeys(`${VIDEO_KV_PREFIX}${userId}:`, VIDEO.maxSessiesPerPersoon + 2).catch(() => []);
    if (bestaand.length >= VIDEO.maxSessiesPerPersoon) return false;
    record = { v: 1, userId, sessie, start: nu.toISOString(), segmenten: [], vlaggen: [] };
  }
  const samen = [...record.vlaggen];
  for (const v of vlaggen) if (!samen.includes(v)) samen.push(v);
  const verificatieId = record.verificatieId ?? (await zoekControle(userId, sessie)) ?? undefined;
  await kvSet(sleutel(userId, sessie), { ...record, vlaggen: samen, ...(verificatieId ? { verificatieId } : {}) });
  return true;
}

/**
 * Na het indienen (lib/onboarding/verify.ts): deze opname hoort bij deze controle. Komt de opname pas daarna aan, dan legt
 * slaSegmentOp de koppeling zelf. Nooit een fout naar buiten.
 */
export async function koppelControle(userId: string, sessie: string, verificatieId: string): Promise<void> {
  try {
    const record = await leesRecord(userId, sessie);
    if (!record || record.verificatieId === verificatieId) return;
    await kvSet(sleutel(userId, sessie), { ...record, verificatieId });
  } catch (err) {
    logger.warn("id-video: koppelen aan de controle mislukt", { error: (err as Error).message });
  }
}

/** Eén segment ontsleuteld teruggeven aan de beheerroute; null als het er niet (meer) is of niet van deze persoon is. */
export async function leesSegment(userId: string, sessie: string, n: number): Promise<{ bytes: Buffer; mime: VideoSoort } | null> {
  const record = await leesRecord(userId, sessie);
  const seg = record?.segmenten.find((s) => s.n === n);
  if (!record || !seg) return null;
  try {
    const bestand = await readUpload(seg.uploadId);
    return { bytes: openBytes(bestand.bytes, DOEL), mime: seg.mime };
  } catch (err) {
    logger.warn("id-video: lezen mislukt", { error: (err as Error).message });
    return null;
  }
}

/** Wat de ronde van een controle moet weten (status en tijden); null als hij er niet (meer) is. */
export async function controleKort(verificatieId: string): Promise<ControleKort | null> {
  // een storing in de database gooit hier bewust een fout: de ronde laat die opname dan staan, in plaats van te denken dat er geen controle is
  const rij = await prisma.identityVerification.findUnique({ where: { id: verificatieId }, select: { status: true, verifiedAt: true, updatedAt: true, createdAt: true } });
  return rij ? controleKortUitRij(rij) : null;
}

/** Tot wanneer deze opname bewaard blijft, gegeven de controle waar hij bij hoort. */
export function bewaarTotVoor(record: VideoRecord, controle: ControleKort | null): Date {
  return bewaarTot({ stand: controle?.status ?? null, besluitOp: controle?.besluitOp ?? null, controleOp: controle?.controleOp ?? null, opnameOp: new Date(record.start) });
}

export interface RondeUitslag {
  gekeken: number;
  verwijderd: number;
  bestanden: number;
}

/** Eén opname wissen: de versleutelde bestanden en het KV-blok. */
export async function wisOpname(record: VideoRecord): Promise<number> {
  let bestanden = 0;
  for (const s of record.segmenten) {
    try {
      await deleteUpload(s.uploadId);
      bestanden++;
    } catch (err) {
      logger.warn("id-video: bestand wissen mislukt", { error: (err as Error).message });
    }
  }
  await kvDelete(sleutel(record.userId, record.sessie));
  return bestanden;
}

/** De ronde: alle opnames waarvan de bewaartermijn voorbij is, weg (met hun bestanden). Nooit een fout naar buiten. */
export async function ruimVideosOp(nu: Date = new Date()): Promise<RondeUitslag> {
  const uit: RondeUitslag = { gekeken: 0, verwijderd: 0, bestanden: 0 };
  const rijen = await kvListEntries<unknown>(VIDEO_KV_PREFIX, 2000).catch(() => []);
  for (const rij of rijen) {
    const v = rij.value as Partial<VideoRecord> | null;
    if (!v || typeof v.userId !== "string" || !isRecord(v, v.userId)) continue;
    uit.gekeken++;
    try {
      const verificatieId = v.verificatieId ?? (await zoekControle(v.userId, v.sessie, true)) ?? undefined;
      const controle = verificatieId ? await controleKort(verificatieId) : null;
      if (nu.getTime() < bewaarTotVoor(v, controle).getTime()) continue;
      uit.bestanden += await wisOpname(v);
      uit.verwijderd++;
    } catch (err) {
      logger.warn("id-video: opruimen van één opname mislukt", { error: (err as Error).message });
    }
  }
  return uit;
}
