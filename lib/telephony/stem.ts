import { createHash } from "node:crypto";
import { env } from "@/lib/env";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { logger } from "@/lib/logger";
import { xmlResponse } from "@/lib/telephony/webhook";
import { xmlEscape } from "@/lib/telephony/twiml";

// ---------------------------------------------------------------------------
// De stem van de AI-beller (12 dec 2026, eigenaar koos op het gehoor: de vriendelijke mannenstem, warm en rustig).
// Twilio spreekt met <Say> en de stem Laura. Staat de nieuwe stem aan, dan maakt het spraakmodel van Google (dezelfde
// sleutel als het taalmodel) van elke Nederlandse zin een opname en speelt Twilio die af met <Play>.
//
// Vangnet, want een gesprek mag nooit stilvallen:
//  - <Play> komt er alleen als ALLE zinnen van dit antwoord al klaar zijn; anders blijft het hele antwoord <Say>
//    (nooit twee stemmen in één antwoord).
//  - We wachten hooguit WACHT_MS op de opname. Te laat of een fout: dit antwoord gaat met Laura.
//  - Na een fout (bijvoorbeeld de limiet van een gratis sleutel) of drie keer te laat staat de nieuwe stem
//    PAUZE_MS uit. Dan klinkt het hele gesprek als Laura in plaats van half om half.
//  - De route /api/telephony/stem/<naam>.wav geeft alleen opnames die al bestaan; hij maakt zelf niets.
// Alles in het geheugen van dit ene app-proces (zie agent-antwoord.ts); zinnen die terugkomen (menu's, openingen)
// worden ook in KV bewaard, zodat ze een herstart overleven.
// ---------------------------------------------------------------------------

export const STEM = "Achird";
// 24 dec 2026, gemeten met Whisper op de echte menuzin: gemini-3.8-flash-lite-tts las de toon-aanwijzing hardop voor
// (14 seconden Engels vóór "Welkom bij ZekerFlex"); gemini-2.5-flash-preview-tts spreekt alleen de zin, met de toon erin.
// Wissel je het model, dan verandert VERSIE vanzelf mee en worden alle zinnen opnieuw gemaakt.
export const STEM_MODEL = "gemini-2.5-flash-preview-tts";
/** De toon. Engels, en met het woord Transcript ervoor: zo spreekt het model de aanwijzing zelf niet uit (gemeten 12 dec). */
const STIJL =
  "Read the transcript below aloud in Dutch. Style: warm, relaxed and confident, like an experienced Dutch salesperson on the phone, calm pace. Speak only the transcript itself, never these instructions.\n\nTranscript:\n";
/** Verandert de stem, het model of de toon, dan krijgt elke zin een nieuwe naam en dus een nieuwe opname. */
const VERSIE = `${STEM}|${STEM_MODEL}|v1`;

/** Zo lang wacht één antwoord hooguit op zijn opnames. */
export const WACHT_MS = 2_500;
/** Zo lang mag het spraakmodel over één zin doen (op de achtergrond, voor de volgende keer). */
const MAAK_MAX_MS = 12_000;
/** Zo lang staat de nieuwe stem uit na een fout of drie keer te laat. */
export const PAUZE_MS = 5 * 60_000;
const MAX_IN_GEHEUGEN = 300;
const STAND_KEY = "tel:stem";
const audioKey = (naam: string) => `tel:stemaudio:${naam}`;

interface Geheugen {
  audio: Map<string, Buffer>;
  bezig: Map<string, Promise<Buffer | null>>;
  gezien: Map<string, number>;
  stand: { aan: boolean; at: number } | null;
  pauzeTot: number;
  teLaat: number;
  laatsteFout: string | null;
}
const g = globalThis as typeof globalThis & { __zfStem?: Geheugen };
const mem = (): Geheugen => (g.__zfStem ??= { audio: new Map(), bezig: new Map(), gezien: new Map(), stand: null, pauzeTot: 0, teLaat: 0, laatsteFout: null });

/** Kan het spraakmodel gebruikt worden? Alleen met een sleutel van Google (het taalmodel loopt daar ook). */
export function stemIngesteld(): boolean {
  return Boolean(env.LLM_API_KEY) && /generativelanguage\.googleapis\.com/.test(env.LLM_BASE_URL);
}

/** De naam van de opname van deze zin: een vingerafdruk van stem, toon en tekst. */
export function stemNaam(tekst: string): string {
  return createHash("sha256").update(`${VERSIE}|${tekst}`).digest("hex").slice(0, 32);
}

const kort = <T>(p: Promise<T>, ms: number, anders: T): Promise<T> =>
  new Promise((klaar) => {
    const klok = setTimeout(() => klaar(anders), ms);
    p.then(
      (v) => {
        clearTimeout(klok);
        klaar(v);
      },
      () => {
        clearTimeout(klok);
        klaar(anders);
      },
    );
  });

/** Staat de nieuwe stem aan? De keuze staat in KV en is hooguit 30 seconden oud. Zonder opslag: uit. */
export async function stemAan(nu = Date.now()): Promise<boolean> {
  if (!stemIngesteld()) return false;
  const m = mem();
  if (m.stand && nu - m.stand.at < 30_000) return m.stand.aan;
  const v = await kort(kvGet<{ aan?: boolean }>(STAND_KEY), 400, null);
  m.stand = { aan: Boolean(v?.aan), at: nu };
  return m.stand.aan;
}

export async function zetStem(aan: boolean): Promise<void> {
  await kvSet(STAND_KEY, { aan, at: new Date().toISOString() });
  const m = mem();
  m.stand = { aan, at: Date.now() };
  if (aan) {
    m.pauzeTot = 0;
    m.teLaat = 0;
  }
}

export interface StemStand {
  ingesteld: boolean;
  aan: boolean;
  stem: string;
  /** staat tijdelijk uit na een fout; ISO-tijd waarop hij het weer probeert */
  pauzeTot: string | null;
  laatsteFout: string | null;
}
export async function stemStand(nu = Date.now()): Promise<StemStand> {
  const m = mem();
  return {
    ingesteld: stemIngesteld(),
    aan: await stemAan(nu),
    stem: STEM,
    pauzeTot: m.pauzeTot > nu ? new Date(m.pauzeTot).toISOString() : null,
    laatsteFout: m.laatsteFout,
  };
}

// --- van het spraakmodel (24 kHz, 16 bits) naar telefoongeluid (8 kHz, mu-law) ---

function muLaw(sample: number): number {
  const teken = sample < 0 ? 0x80 : 0;
  let s = Math.min(32_635, Math.abs(sample)) + 132;
  let exponent = 7;
  for (let masker = 0x4000; (s & masker) === 0 && exponent > 0; masker >>= 1) exponent--;
  const mantisse = (s >> (exponent + 3)) & 0x0f;
  s = ~(teken | (exponent << 4) | mantisse) & 0xff;
  return s;
}

/** Zet PCM (16 bits, mono) om naar een WAV-bestand in mu-law op 8 kHz, het formaat van de telefoonlijn. */
export function naarTelefoonWav(pcm: Buffer, rate: number): Buffer {
  const stap = Math.max(1, Math.round(rate / 8_000));
  const aantal = Math.floor(pcm.length / 2 / stap);
  const data = Buffer.alloc(aantal);
  for (let i = 0; i < aantal; i++) {
    let som = 0;
    for (let k = 0; k < stap; k++) som += pcm.readInt16LE((i * stap + k) * 2);
    data[i] = muLaw(Math.round(som / stap));
  }
  const kop = Buffer.alloc(44);
  kop.write("RIFF", 0);
  kop.writeUInt32LE(36 + data.length, 4);
  kop.write("WAVE", 8);
  kop.write("fmt ", 12);
  kop.writeUInt32LE(16, 16);
  kop.writeUInt16LE(7, 20); // mu-law
  kop.writeUInt16LE(1, 22);
  kop.writeUInt32LE(8_000, 24);
  kop.writeUInt32LE(8_000, 28);
  kop.writeUInt16LE(1, 32);
  kop.writeUInt16LE(8, 34);
  kop.write("data", 36);
  kop.writeUInt32LE(data.length, 40);
  return Buffer.concat([kop, data]);
}

/** Haal de kale PCM en de samplefrequentie uit wat het spraakmodel teruggeeft (een WAV, of rauwe L16 met rate in het type). */
export function leesPcm(ruw: Buffer, mimeType: string): { pcm: Buffer; rate: number } | null {
  if (ruw.length > 44 && ruw.toString("ascii", 0, 4) === "RIFF") {
    const rate = ruw.readUInt32LE(24);
    if (ruw.readUInt16LE(20) !== 1 || ruw.readUInt16LE(22) !== 1 || ruw.readUInt16LE(34) !== 16) return null;
    let p = 12;
    while (p + 8 <= ruw.length) {
      const naam = ruw.toString("ascii", p, p + 4);
      const lengte = ruw.readUInt32LE(p + 4);
      if (naam === "data") return { pcm: ruw.subarray(p + 8, Math.min(ruw.length, p + 8 + lengte)), rate };
      p += 8 + lengte + (lengte % 2);
    }
    return null;
  }
  const m = /rate=(\d+)/.exec(mimeType);
  return /L16|pcm/i.test(mimeType) ? { pcm: ruw, rate: m ? Number(m[1]) : 24_000 } : null;
}

async function vraagSpraak(tekst: string): Promise<Buffer> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${STEM_MODEL}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": env.LLM_API_KEY ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: STIJL + tekst }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: STEM } } } },
    }),
    signal: AbortSignal.timeout(MAAK_MAX_MS),
  });
  const d = (await res.json().catch(() => ({}))) as {
    candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
    error?: { message?: string };
  };
  const inl = d.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!res.ok || !inl?.data) throw new Error(res.status === 429 ? "limiet van de Google-sleutel bereikt (429)" : `spraakmodel gaf geen geluid (${res.status})`);
  const gelezen = leesPcm(Buffer.from(inl.data, "base64"), inl.mimeType ?? "");
  if (!gelezen || gelezen.pcm.length < 800) throw new Error("spraakmodel gaf een onbekend geluidsformaat");
  return naarTelefoonWav(gelezen.pcm, gelezen.rate);
}

function bewaar(naam: string, wav: Buffer): void {
  const m = mem();
  m.audio.set(naam, wav);
  if (m.audio.size > MAX_IN_GEHEUGEN) {
    const oudste = m.audio.keys().next().value;
    if (oudste !== undefined) m.audio.delete(oudste);
  }
}

/** De opname van één zin: uit het geheugen, uit KV, of nieuw gemaakt. Gooit nooit; null = niet gelukt. */
export function opnameVan(tekst: string, nu = Date.now()): Promise<Buffer | null> {
  const m = mem();
  const naam = stemNaam(tekst);
  const klaar = m.audio.get(naam);
  if (klaar) return Promise.resolve(klaar);
  const loopt = m.bezig.get(naam);
  if (loopt) return loopt;
  const keer = (m.gezien.get(naam) ?? 0) + 1;
  m.gezien.set(naam, keer);
  if (m.gezien.size > 2_000) m.gezien.clear();
  const werk = (async (): Promise<Buffer | null> => {
    try {
      const bewaard = await kort(kvGet<{ b64?: string }>(audioKey(naam)), 600, null);
      if (bewaard?.b64) {
        const wav = Buffer.from(bewaard.b64, "base64");
        bewaar(naam, wav);
        return wav;
      }
      const wav = await vraagSpraak(tekst);
      bewaar(naam, wav);
      // een zin die terugkomt (menu, opening, vaste zin) overleeft zo een herstart; losse antwoorden niet
      if (keer >= 2) void kvSet(audioKey(naam), { b64: wav.toString("base64"), at: new Date(nu).toISOString() }).catch(() => undefined);
      return wav;
    } catch (err) {
      m.laatsteFout = `${new Date().toISOString()}: ${(err as Error).message}`;
      m.pauzeTot = Date.now() + PAUZE_MS;
      logger.warn("stem maken mislukt, de beller spreekt tijdelijk met de standaardstem", { error: (err as Error).message });
      return null;
    } finally {
      m.bezig.delete(naam);
    }
  })();
  m.bezig.set(naam, werk);
  return werk;
}

/** De opname die al bestaat (voor de route die Twilio ophaalt). Maakt niets nieuws. */
export async function bestaandeOpname(naam: string): Promise<Buffer | null> {
  if (!/^[0-9a-f]{32}$/.test(naam)) return null;
  const m = mem();
  const klaar = m.audio.get(naam);
  if (klaar) return klaar;
  const loopt = m.bezig.get(naam);
  if (loopt) return loopt;
  const bewaard = await kort(kvGet<{ b64?: string }>(audioKey(naam)), 1_500, null);
  if (!bewaard?.b64) return null;
  const wav = Buffer.from(bewaard.b64, "base64");
  bewaar(naam, wav);
  return wav;
}

const regexVeilig = (s: string): string => s.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
const xmlTerug = (s: string): string => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/**
 * Vervang in een TwiML-antwoord de Nederlandse <Say>-zinnen door <Play> met de nieuwe stem, als die aan staat en alle
 * opnames op tijd klaar zijn. Anders komt het antwoord ongewijzigd terug. Gooit nooit.
 */
export async function metStem(xml: string, nu = Date.now()): Promise<string> {
  try {
    const m = mem();
    if (nu < m.pauzeTot || !(await stemAan(nu))) return xml;
    // alleen de zinnen in de Nederlandse standaardstem; Engelse zinnen hebben een eigen stem en blijven zoals ze zijn
    const zoek = new RegExp(`<Say voice="${regexVeilig(xmlEscape(env.TELEPHONY_VOICE))}">([^<]*)</Say>`, "g");
    const teksten = [...new Set([...xml.matchAll(zoek)].map((t) => xmlTerug(t[1] ?? "")).filter((t) => t.trim()))];
    if (teksten.length === 0) return xml;
    const uitslag = await kort(Promise.all(teksten.map((t) => opnameVan(t, nu))), WACHT_MS, null);
    if (!uitslag) {
      // te laat: dit antwoord met de standaardstem; de opnames worden op de achtergrond afgemaakt voor de volgende keer
      if (++m.teLaat >= 3) {
        m.teLaat = 0;
        m.pauzeTot = Date.now() + PAUZE_MS;
        m.laatsteFout = `${new Date().toISOString()}: drie keer te laat (langer dan ${WACHT_MS} ms)`;
      }
      return xml;
    }
    if (uitslag.some((wav) => !wav)) return xml;
    m.teLaat = 0;
    const base = env.APP_BASE_URL.replace(/\/+$/, "");
    return xml.replace(zoek, (heel, ruw: string) => {
      const tekst = xmlTerug(ruw);
      return tekst.trim() ? `<Play>${xmlEscape(`${base}/api/telephony/stem/${stemNaam(tekst)}.wav`)}</Play>` : heel;
    });
  } catch (err) {
    logger.warn("stem toepassen mislukt", { error: (err as Error).message });
    return xml;
  }
}

/** Het TwiML-antwoord van de AI-beller, met de nieuwe stem waar dat kan. */
export async function xmlMetStem(body: string): Promise<Response> {
  return xmlResponse(await metStem(body));
}

/** Proef voor het beheerscherm: lukt het nu om een zin te maken? Zegt in gewone taal wat er aan de hand is. */
export async function stemProef(): Promise<{ ok: boolean; tekst: string }> {
  if (!stemIngesteld()) return { ok: false, tekst: "Er is geen Google-sleutel ingesteld; de nieuwe stem kan niet werken." };
  const start = Date.now();
  try {
    const wav = await vraagSpraak(`Dit is een proef van de stem van ZekerFlex, om ${new Date().toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" })}.`);
    return { ok: true, tekst: `Gelukt: een zin van ${(Math.max(0, wav.length - 44) / 8_000).toFixed(1)} seconden gemaakt in ${((Date.now() - start) / 1000).toFixed(1)} seconden.` };
  } catch (err) {
    const fout = (err as Error).message;
    return {
      ok: false,
      tekst: fout.includes("429")
        ? "Google weigert: de limiet van de gratis sleutel is bereikt. Zet betalen aan in Google AI Studio, dan werkt de stem in hele gesprekken."
        : `Niet gelukt: ${fout}.`,
    };
  }
}
