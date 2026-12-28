// ---------------------------------------------------------------------------
// De opname in de browser (17 dec 2026): alleen voor de ID-scan, alleen na de uitleg en met een zichtbaar rood bolletje.
//
//  - Het beeld komt NIET rechtstreeks van de camera (die staat op tot 4K voor de foto's van het document), maar van een
//    verborgen canvas van 640 punten dat het <video>-element 15 keer per seconde overtekent. Zo heeft de encoder niets met
//    de foto's te maken: de foto's blijven op de volle resolutie van dezelfde camerastroom en worden er niet trager door.
//  - Eén geluidsspoor over de hele opname (een eigen getUserMedia({audio:true})), los van de camera's.
//  - Eén MediaRecorder per camera: achter (voor- en achterkant van het document) en voor (selfie en hoofddraai). Wisselt de
//    camera, tijdens de chipstap (pauze) of bij ongeveer 10 MB, dan sluit het segment en begint er een nieuw.
//  - Grenzen: ongeveer 6 minuten en 40 MB samen; daarna stopt de opname met de vlag "afgekapt".
//  - Nergens een fout naar buiten: lukt iets niet, dan gaat de controle gewoon door en krijgt het dossier een vlag.
//
// Dit bestand raakt DOM en MediaRecorder en wordt dus alleen in de browser gebruikt (components/app/IdScan.tsx).
// De rekenregels staan puur in lib/kyc/video/regels.ts en zijn daar getest.
// ---------------------------------------------------------------------------

import { VIDEO, kiesOpnameType, type MeldbareVlag, type VideoKant } from "@/lib/kyc/video/regels";

export interface OpnameSegment {
  /** de volgorde in de opname, vanaf 1 (doorlopend over de hele controle, ook na een nieuwe selfie) */
  n: number;
  kant: VideoKant;
  bestand: Blob;
  /** de volledige mime van de opname, bijvoorbeeld "video/webm;codecs=vp9,opus" */
  mime: string;
  ms: number;
  /** was er een levend geluidsspoor bij dit segment */
  geluid: boolean;
}

export interface OpnameEind {
  segmenten: OpnameSegment[];
  /** wat de browser zelf meldt: geen video, geen geluid, afgekapt */
  vlaggen: MeldbareVlag[];
}

interface Lopend {
  n: number;
  kant: VideoKant;
  recorder: MediaRecorder;
  chunks: Blob[];
  bytes: number;
  begin: number;
  mime: string;
  geluid: boolean;
  tekenaar: ReturnType<typeof setInterval>;
  /** na het stoppen: bewaren of weggooien */
  weggooien: boolean;
  klaar: Promise<void>;
  /** het werk na het stoppen van de recorder (één keer): het segment bewaren of weggooien en `klaar` oplossen */
  afronden: () => void;
}

/** Kan deze browser opnemen (MediaRecorder én een canvas dat zijn beeld levert)? */
export function kanOpnemen(): boolean {
  if (typeof window === "undefined") return false;
  const MR = (window as unknown as { MediaRecorder?: typeof MediaRecorder }).MediaRecorder;
  if (typeof MR !== "function" || typeof MR.isTypeSupported !== "function") return false;
  if (typeof HTMLCanvasElement === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") return false;
  return kiesOpnameType((t) => MR.isTypeSupported(t), navigator.userAgent) !== null;
}

export class IdOpnemer {
  private readonly mime: string | null;
  private actief = false;
  private gepauzeerd = false;
  private afgekapt = false;
  private audio: MediaStream | null = null;
  private audioGereed = false;
  private audioGeweigerd = false;
  private audioLeeft = true;
  private bron: { v: HTMLVideoElement; kant: VideoKant } | null = null;
  private huidig: Lopend | null = null;
  private teller = 0;
  private klaar: OpnameSegment[] = [];
  private wachten: Promise<void>[] = [];
  private stoppend = false;
  private msKlaar = 0;
  private bytesKlaar = 0;
  private grensTimer: ReturnType<typeof setInterval> | null = null;
  /** een nieuwe start of stop maakt oude, nog wachtende vragen ongeldig */
  private ronde = 0;

  constructor(
    /** meldt of er nu echt iets wordt opgenomen (voor het rode bolletje) */
    private readonly opStand: (opnemend: boolean) => void = () => undefined,
  ) {
    const MR = typeof window !== "undefined" ? (window as unknown as { MediaRecorder?: typeof MediaRecorder }).MediaRecorder : undefined;
    this.mime =
      kanOpnemen() && MR ? kiesOpnameType((t) => MR.isTypeSupported(t), navigator.userAgent) : null;
  }

  get ondersteund(): boolean {
    return this.mime !== null;
  }

  /** Loopt de opname (ook als hij even wacht op de microfoon of een camera)? */
  get loopt(): boolean {
    return this.actief;
  }

  /** Begin met opnemen (na een tik van de werker). Doet niets als de opname al loopt of de browser het niet kan. */
  async start(): Promise<void> {
    if (this.actief || this.mime === null) return;
    this.actief = true;
    this.gepauzeerd = false;
    const ronde = ++this.ronde;
    this.grensTimer ??= setInterval(() => this.controleerGrens(), 1000);
    await this.haalAudio(ronde);
    this.zorgVoorSegment();
  }

  /** Het beeld van de camera die nu in beeld is (een nieuwe stap = een nieuw element). */
  zetBeeld(v: HTMLVideoElement, kant: VideoKant): void {
    this.bron = { v, kant };
    this.zorgVoorSegment();
  }

  /** De camera van deze stap sluit; de opname loopt door (het geluid blijft, het laatste beeld blijft staan). */
  laatBeeldLos(v: HTMLVideoElement): void {
    if (this.bron?.v === v) this.bron = null;
  }

  /** Pauze (de chipstap in de app): het segment sluit en de microfoon gaat uit; `hervat` begint een nieuw segment. */
  pauzeer(): void {
    if (!this.actief || this.gepauzeerd) return;
    this.gepauzeerd = true;
    this.ronde++;
    this.sluitSegment(false);
    this.stopAudio();
  }

  async hervat(): Promise<void> {
    if (!this.actief || !this.gepauzeerd) return;
    this.gepauzeerd = false;
    const ronde = ++this.ronde;
    await this.haalAudio(ronde);
    this.zorgVoorSegment();
  }

  /** Stoppen bij "Indienen": sluit het laatste segment en geeft alles terug wat er sinds de vorige keer opgenomen is. */
  async stop(): Promise<OpnameEind> {
    this.stoppend = true;
    this.actief = false;
    this.ronde++;
    this.gepauzeerd = false;
    if (this.grensTimer) clearInterval(this.grensTimer);
    this.grensTimer = null;
    this.sluitSegment(false);
    // het indienen wacht nooit lang op de opname: een recorder die niet antwoordt, laat het segment los na 2 seconden
    await Promise.race([Promise.all(this.wachten.splice(0)), new Promise<void>((klaar) => setTimeout(klaar, 2000))]);
    this.stopAudio();
    const segmenten = this.klaar.splice(0).sort((a, b) => a.n - b.n);
    const vlaggen: MeldbareVlag[] = [];
    if (this.mime === null || this.teller === 0) vlaggen.push("geen-video");
    if (this.mime !== null && (this.audioGeweigerd || !this.audioLeeft || segmenten.some((s) => !s.geluid))) vlaggen.push("geen-geluid");
    if (this.afgekapt) vlaggen.push("afgekapt");
    this.opStand(false);
    this.stoppend = false;
    return { segmenten, vlaggen };
  }

  /** Alles weggooien (annuleren, weggaan, opnieuw beginnen): niets wordt bewaard of verstuurd. */
  weggooien(): void {
    // een opname die net wordt afgesloten om te versturen, blijft van het versturen (het scherm mag intussen sluiten)
    if (this.stoppend) return;
    this.actief = false;
    this.ronde++;
    this.gepauzeerd = false;
    if (this.grensTimer) clearInterval(this.grensTimer);
    this.grensTimer = null;
    this.sluitSegment(true);
    this.stopAudio();
    this.wachten.splice(0);
    this.klaar = [];
    this.msKlaar = 0;
    this.bytesKlaar = 0;
    this.teller = 0;
    this.afgekapt = false;
    this.audioGeweigerd = false;
    this.audioLeeft = true;
    this.bron = null;
    this.opStand(false);
  }

  // ---- intern ------------------------------------------------------------

  private async haalAudio(ronde: number): Promise<void> {
    this.audioGereed = false;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("geen microfoon");
      const stroom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      if (ronde !== this.ronde) {
        // intussen gestopt of gepauzeerd: de microfoon niet openhouden
        stroom.getTracks().forEach((tr) => tr.stop());
        return;
      }
      this.audio = stroom;
      this.audioGeweigerd = false;
      this.audioLeeft = true;
      stroom.getAudioTracks().forEach((tr) =>
        tr.addEventListener("ended", () => {
          this.audioLeeft = false;
        }),
      );
    } catch {
      // geweigerd of geen microfoon: de opname gaat door zonder geluid (en het dossier krijgt de vlag)
      if (ronde === this.ronde) {
        this.audio = null;
        this.audioGeweigerd = true;
      }
    }
    if (ronde === this.ronde) this.audioGereed = true;
  }

  private stopAudio(): void {
    this.audio?.getTracks().forEach((tr) => tr.stop());
    this.audio = null;
    this.audioGereed = false;
  }

  private zorgVoorSegment(): void {
    if (!this.actief || this.gepauzeerd || this.afgekapt || !this.audioGereed || !this.bron || this.mime === null) return;
    if (this.huidig && this.huidig.kant === this.bron.kant) return;
    // een andere camera: het oude segment sluit, het nieuwe begint
    this.sluitSegment(false);
    this.beginSegment(this.bron.kant);
  }

  private beginSegment(kant: VideoKant): void {
    const mime = this.mime;
    if (mime === null || !this.bron) return;
    if (this.teller >= VIDEO.maxSegmenten) {
      this.afgekapt = true;
      return;
    }
    try {
      const canvas = document.createElement("canvas");
      const bw = this.bron.v.videoWidth || 640;
      const bh = this.bron.v.videoHeight || 480;
      const schaal = VIDEO.beeldBreedte / Math.max(bw, bh);
      // even getallen: sommige encoders weigeren een oneven breedte of hoogte
      canvas.width = Math.max(2, Math.round((bw * schaal) / 2) * 2);
      canvas.height = Math.max(2, Math.round((bh * schaal) / 2) * 2);
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("geen canvas");
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const beeld = canvas.captureStream(VIDEO.beeldFps);
      const spoor = this.audio?.getAudioTracks().find((tr) => tr.readyState === "live") ?? null;
      const stroom = new MediaStream([...beeld.getVideoTracks(), ...(spoor ? [spoor] : [])]);
      const recorder = new MediaRecorder(stroom, {
        mimeType: mime,
        videoBitsPerSecond: VIDEO.videoBitsPerSecond,
        audioBitsPerSecond: VIDEO.audioBitsPerSecond,
      });
      const lopend: Lopend = {
        n: ++this.teller,
        kant,
        recorder,
        chunks: [],
        bytes: 0,
        begin: Date.now(),
        mime,
        geluid: spoor !== null,
        tekenaar: setInterval(() => this.teken(canvas, ctx), Math.round(1000 / VIDEO.beeldFps)),
        weggooien: false,
        klaar: Promise.resolve(),
        afronden: () => undefined,
      };
      lopend.klaar = new Promise<void>((klaar) => {
        let gedaan = false;
        lopend.afronden = () => {
          if (gedaan) return;
          gedaan = true;
          clearInterval(lopend.tekenaar);
          beeld.getTracks().forEach((tr) => tr.stop());
          const ms = Math.max(0, Date.now() - lopend.begin);
          // een segment van niets (geen data) telt niet
          if (!lopend.weggooien && lopend.bytes > 0) {
            this.klaar.push({
              n: lopend.n,
              kant: lopend.kant,
              bestand: new Blob(lopend.chunks, { type: mime.split(";")[0] ?? "video/webm" }),
              mime,
              ms,
              // geluid: het spoor was er en leefde nog aan het eind
              geluid: spoor !== null && spoor.readyState === "live" && !spoor.muted,
            });
            this.msKlaar += ms;
            this.bytesKlaar += lopend.bytes;
          }
          lopend.chunks = [];
          klaar();
        };
        recorder.onstop = () => lopend.afronden();
      });
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0 && !lopend.weggooien) {
          lopend.chunks.push(e.data);
          lopend.bytes += e.data.size;
          // rond 10 MB een nieuw segment: kleine verzoeken, en een afgebroken upload kost niet alles
          if (lopend.bytes >= VIDEO.segmentWisselBytes && this.huidig === lopend) this.wissel();
        }
      };
      recorder.onerror = () => {
        // de encoder viel om: dit segment is klaar, de controle gaat gewoon door
        if (this.huidig === lopend) this.sluitSegment(false);
      };
      recorder.start(1000);
      this.huidig = lopend;
      this.opStand(true);
    } catch {
      // MediaRecorder of canvas weigerde: geen opname (de vlag "geen video" volgt aan het eind als er niets was)
      this.huidig = null;
      this.opStand(false);
    }
  }

  private wissel(): void {
    const kant = this.huidig?.kant;
    this.sluitSegment(false);
    if (kant && this.bron && this.bron.kant === kant && !this.afgekapt) this.beginSegment(kant);
  }

  private sluitSegment(weggooien: boolean): void {
    const l = this.huidig;
    if (!l) return;
    this.huidig = null;
    l.weggooien = weggooien;
    this.wachten.push(l.klaar);
    try {
      if (l.recorder.state !== "inactive") l.recorder.stop();
      else l.afronden();
    } catch {
      l.afronden();
    }
    this.opStand(false);
  }

  private teken(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
    const v = this.bron?.v;
    if (!v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) return;
    // het hele beeld, zonder uitsnede (passend in het canvas)
    const s = Math.min(canvas.width / v.videoWidth, canvas.height / v.videoHeight);
    const w = v.videoWidth * s;
    const h = v.videoHeight * s;
    ctx.drawImage(v, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  }

  private controleerGrens(): void {
    if (!this.actief || this.afgekapt) return;
    const nu = Date.now();
    const ms = this.msKlaar + (this.huidig ? nu - this.huidig.begin : 0);
    const bytes = this.bytesKlaar + (this.huidig?.bytes ?? 0);
    if (ms >= VIDEO.maxMs || bytes >= VIDEO.maxBytes) {
      // de grens is bereikt: hier stopt de opname (de controle gaat gewoon door); het eindresultaat komt bij stop()
      this.afgekapt = true;
      this.sluitSegment(false);
      this.stopAudio();
    }
  }
}

/** Het nummer van deze controle: een willekeurige UUID versie 4 (de server accepteert alleen dat). */
export function nieuweVideoSessie(): string {
  const c = typeof crypto !== "undefined" ? crypto : undefined;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === "function") c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
