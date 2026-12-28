"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DREMPEL_HOUDEN,
  DREMPEL_NIEUW,
  MIN_ZICHTBAAR,
  STATEN,
  ZELFDE_PLEK,
  aiBasis,
  euro,
  heeftWaarde,
  hoofdletter,
  isStaat,
  klasseVan,
  leesItem,
  naarCsv,
  overlap,
  prijsTekst,
  tonen,
  totaal,
  waardeVan,
  zichtbaarDeel,
  type AiSchatting,
  type Basis,
  type ScanItem,
  type Staat,
  type VisionKlasse,
} from "@/lib/vision/waarde";

// XR Vision (/vision, 27 dec 2026): de camera van de telefoon herkent voorwerpen, zet er een kader met naam en waarde
// omheen, en met één tik staat het op de scanlijst met het totaal. Het herkennen gebeurt helemaal op het toestel
// (MediaPipe Object Detector met EfficientDet-Lite0, zelf gehost onder /paskamer/ml en /vision): het camerabeeld
// verlaat de telefoon niet. Sinds 28 dec één bedrag (eigenaar: "echt exact het bedrag zeggen"): wat je op de lijst zet,
// gaat als één uitsnede naar onze AI (/api/vision/schat), die merk, model en staat ziet en het bedrag noemt. Onder de
// lijst staat de weg naar een klus (verhuizen, opruimen): daar verdient ZekerFlex aan (/klus-plaatsen?via=vision).

const ML = "/paskamer/ml";
const MODEL = "/vision/efficientdet_lite0.tflite";
const OPSLAG = "zf-xr-vision-lijst";
const VASTHOUDEN_MS = 800; // een gevolgd voorwerp dat een paar beelden helemaal wegvalt, blijft zo lang staan
const ELKE_MS = 150; // ±6 keer per seconde herkennen: vlot genoeg, en de telefoon blijft koel

interface Kader {
  originX: number;
  originY: number;
  width: number;
  height: number;
}
interface Detectie {
  categories: { categoryName: string; score: number }[];
  boundingBox?: Kader;
}
interface Detector {
  detectForVideo(video: HTMLVideoElement, tijd: number): { detections: Detectie[] };
  detect(beeld: HTMLImageElement | HTMLCanvasElement): { detections: Detectie[] };
  setOptions(o: { runningMode: "VIDEO" | "IMAGE" }): Promise<void>;
  close(): void;
}
interface VisionModule {
  FilesetResolver: { forVisionTasks(pad: string): Promise<unknown> };
  ObjectDetector: { createFromOptions(fileset: unknown, opties: unknown): Promise<Detector> };
}

/** Een herkend voorwerp in beeld, in de maten van het camerabeeld zelf. */
interface Gezien {
  label: string;
  klasse: VisionKlasse;
  score: number;
  kader: Kader;
}

type Fase = "start" | "laden" | "camera" | "foto" | "fout";

function nieuwId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Een uitsnede van het beeld als JPEG (data-URL), hooguit `max` pixels breed of hoog. */
function uitsnede(bron: CanvasImageSource, bw: number, bh: number, k: Kader | null, max: number, kwaliteit: number): string {
  const marge = k ? Math.max(k.width, k.height) * 0.08 : 0;
  const x = k ? Math.max(0, k.originX - marge) : 0;
  const y = k ? Math.max(0, k.originY - marge) : 0;
  const w = k ? Math.min(bw - x, k.width + marge * 2) : bw;
  const h = k ? Math.min(bh - y, k.height + marge * 2) : bh;
  const schaal = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * schaal));
  c.height = Math.max(1, Math.round(h * schaal));
  c.getContext("2d")?.drawImage(bron, x, y, w, h, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", kwaliteit);
}

/** Een afgerond kader (Safari vóór 16 kent roundRect niet: dan recht). */
function rond(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Mag dit document WebAssembly draaien? Kwam je via een interne link binnen, dan geldt de CSP van de vorige pagina. */
function wasmMag(): boolean {
  try {
    new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
    return true;
  } catch {
    return false;
  }
}
const HERLADEN = "zf-xr-vision-herladen";

function leesLijst(): ScanItem[] {
  try {
    const ruw: unknown = JSON.parse(localStorage.getItem(OPSLAG) ?? "[]");
    if (!Array.isArray(ruw)) return [];
    return ruw
      .map((i) => leesItem(i))
      .filter((i): i is ScanItem => i !== null)
      .slice(0, 300);
  } catch {
    return [];
  }
}

export function XrVision() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fotoRef = useRef<HTMLImageElement | null>(null);
  const detectorRef = useRef<Detector | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lusRef = useRef<number | null>(null);
  const gezienRef = useRef<Gezien[]>([]);
  // de voorwerpen die de camera volgt: naam van de laatste zekere herkenning, kader van het laatste beeld, en wanneer
  const sporenRef = useRef<{ g: Gezien; op: number }[]>([]);
  // wat er in beeld is: de camera (beeld vult het scherm, "cover") of een gekozen foto (past erin, "contain")
  const modusRef = useRef<"camera" | "foto">("camera");
  const pauzeRef = useRef(false);
  const fotoUrlRef = useRef<string | null>(null);
  // de grotere uitsnede per regel voor de AI: alleen in het geheugen, nooit in de opslag van de browser
  const groteFotoRef = useRef<Map<string, string>>(new Map());

  const [fase, setFase] = useState<Fase>("start");
  const [fout, setFout] = useState("");
  const [laadTekst, setLaadTekst] = useState("");
  const [lijst, setLijst] = useState<ScanItem[]>([]);
  const [lijstOpen, setLijstOpen] = useState(false);
  const [aantalGezien, setAantalGezien] = useState(0);
  const [melding, setMelding] = useState("");
  const [achter, setAchter] = useState(true);
  const [lampKan, setLampKan] = useState(false);
  const [lampAan, setLampAan] = useState(false);
  const [bezig, setBezig] = useState<Record<string, boolean>>({});
  const [wissenVraag, setWissenVraag] = useState(false);

  // de lijst uit de browser (na het laden, anders verschilt de server-HTML)
  useEffect(() => {
    setLijst(leesLijst());
    // binnengekomen via een interne link: dan geldt de CSP van de vorige pagina en mag WebAssembly niet. Eén keer
    // herladen geeft dit document zijn eigen CSP (lib/security/csp.ts); daarna niet nog eens (geen lus).
    try {
      if (wasmMag()) sessionStorage.removeItem(HERLADEN);
      else if (!sessionStorage.getItem(HERLADEN)) {
        sessionStorage.setItem(HERLADEN, "1");
        window.location.reload();
      }
    } catch {
      // geen sessionStorage (privévenster): dan meldt het laden straks zelf wat er mis is
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(OPSLAG, JSON.stringify(lijst));
    } catch {
      // vol of geblokkeerd: de lijst werkt dan alleen deze sessie
    }
  }, [lijst]);

  const zeg = useCallback((t: string) => {
    setMelding(t);
    window.setTimeout(() => setMelding((m) => (m === t ? "" : m)), 2600);
  }, []);

  /** Zo vertaal je een punt in het beeld (camera: "cover", foto: "contain") naar het scherm en terug. */
  const maat = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return null;
    const foto = modusRef.current === "foto";
    const bw = (foto ? fotoRef.current?.naturalWidth : videoRef.current?.videoWidth) ?? 0;
    const bh = (foto ? fotoRef.current?.naturalHeight : videoRef.current?.videoHeight) ?? 0;
    if (!bw || !bh) return null;
    const cw = c.clientWidth;
    const ch = c.clientHeight;
    const s = foto ? Math.min(cw / bw, ch / bh) : Math.max(cw / bw, ch / bh);
    return { s, dx: (cw - bw * s) / 2, dy: (ch - bh * s) / 2, cw, ch };
  }, []);

  const teken = useCallback(() => {
    const c = canvasRef.current;
    const m = maat();
    if (!c || !m) return;
    const dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(m.cw * dpr)) c.width = Math.round(m.cw * dpr);
    if (c.height !== Math.round(m.ch * dpr)) c.height = Math.round(m.ch * dpr);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, m.cw, m.ch);
    ctx.font = "600 14px system-ui, -apple-system, Segoe UI, sans-serif";
    for (const g of gezienRef.current) {
      const x = g.kader.originX * m.s + m.dx;
      const y = g.kader.originY * m.s + m.dy;
      const w = g.kader.width * m.s;
      const h = g.kader.height * m.s;
      const prijs = heeftWaarde(g.klasse);
      ctx.lineWidth = 3;
      ctx.strokeStyle = prijs ? "#5EE6B0" : "rgba(255,255,255,0.75)";
      rond(ctx, x, y, w, h, 12);
      ctx.stroke();
      const naam = hoofdletter(g.klasse.naam);
      const regel = prijs ? `${naam} · ${prijsTekst(waardeVan(g.klasse, "gebruikt"))}` : naam;
      const tw = ctx.measureText(regel).width + 16;
      // het label altijd helemaal op het scherm, ook als het voorwerp half buiten beeld staat
      const lx = Math.max(4, Math.min(x, m.cw - tw - 4));
      const ly = Math.max(4, Math.min(y > 30 ? y - 28 : y + 4, m.ch - 28));
      ctx.fillStyle = prijs ? "#0B5D4B" : "rgba(12,14,18,0.8)";
      rond(ctx, lx, ly, tw, 24, 8);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(regel, lx + 8, ly + 17);
    }
  }, [maat]);

  const verwerk = useCallback(
    (detecties: Detectie[]) => {
      // alleen wat echt op het scherm staat: de camera vult het scherm en snijdt links en rechts een stuk weg
      const m = maat();
      const zicht = m ? { originX: -m.dx / m.s, originY: -m.dy / m.s, width: m.cw / m.s, height: m.ch / m.s } : null;
      const kandidaten: { label: string; klasse: VisionKlasse | null; score: number; kader: Kader }[] = [];
      for (const d of detecties) {
        const cat = d.categories[0];
        if (!cat || !d.boundingBox || cat.score < DREMPEL_HOUDEN) continue;
        if (zicht && zichtbaarDeel(d.boundingBox, zicht) < MIN_ZICHTBAAR) continue;
        kandidaten.push({ label: cat.categoryName, klasse: klasseVan(cat.categoryName), score: cat.score, kader: d.boundingBox });
      }
      const gezien: Gezien[] = [];
      if (modusRef.current === "foto") {
        // een foto wordt één keer gelezen: alleen wat het model zeker ziet
        for (const k of kandidaten) {
          const klasse = k.klasse;
          if (k.score >= DREMPEL_NIEUW && tonen(klasse)) gezien.push({ label: k.label, klasse, score: k.score, kader: k.kader });
        }
      } else {
        // De camera volgt voorwerpen: een kader op dezelfde plek houdt zijn naam, ook als het model het in dit beeld
        // minder zeker of anders noemt. Zonder dit knippert een kader en is het net weg als je op scannen tikt.
        const nu = performance.now();
        const sporen = sporenRef.current;
        for (const k of kandidaten) {
          if (k.klasse?.soort === "persoon") continue; // een persoon houdt nooit een voorwerp vast
          // de soort alleen als het model zeker is (en het geen persoon is)
          const zeker: VisionKlasse | null = k.score >= DREMPEL_NIEUW && tonen(k.klasse) ? k.klasse : null;
          const spoor = sporen.find((s) => overlap(s.g.kader, k.kader) >= ZELFDE_PLEK);
          if (spoor) {
            spoor.g = zeker ? { label: k.label, klasse: zeker, score: k.score, kader: k.kader } : { ...spoor.g, kader: k.kader };
            spoor.op = nu;
          } else if (zeker) {
            sporen.push({ g: { label: k.label, klasse: zeker, score: k.score, kader: k.kader }, op: nu });
          }
        }
        sporenRef.current = sporen.filter((s) => nu - s.op < VASTHOUDEN_MS);
        gezien.push(...sporenRef.current.map((s) => s.g));
      }
      gezienRef.current = gezien;
      setAantalGezien(gezien.filter((g) => heeftWaarde(g.klasse)).length);
      teken();
    },
    [maat, teken],
  );

  // telefoon gedraaid of venster groter: de kaders opnieuw op hun plek
  useEffect(() => {
    window.addEventListener("resize", teken);
    return () => window.removeEventListener("resize", teken);
  }, [teken]);
  useEffect(() => {
    pauzeRef.current = lijstOpen;
  }, [lijstOpen]);

  const stopCamera = useCallback(() => {
    if (lusRef.current !== null) cancelAnimationFrame(lusRef.current);
    lusRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(
    () => () => {
      stopCamera();
      detectorRef.current?.close();
      detectorRef.current = null;
      if (fotoUrlRef.current) URL.revokeObjectURL(fotoUrlRef.current);
    },
    [stopCamera],
  );

  /** Het herkenningsmodel één keer laden (±20 MB, daarna uit de cache van de browser). */
  const laadDetector = useCallback(async (): Promise<Detector> => {
    if (detectorRef.current) return detectorRef.current;
    setLaadTekst("Herkenning laden… (de eerste keer ±20 MB, daarna gaat het meteen)");
    const vision = (await import(/* webpackIgnore: true */ `${ML}/vision_bundle.mjs`)) as VisionModule;
    const fileset = await vision.FilesetResolver.forVisionTasks(`${ML}/wasm`);
    // Altijd op de processor: met de grafische chip geeft dit (int8-)model stil géén enkele herkenning terug (27 dec
    // gemeten in Edge: 0 voorwerpen op foto's waar de processor personen, een laptop en een kopje vindt). ±0,1 s per beeld.
    const d = await vision.ObjectDetector.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
      runningMode: "VIDEO",
      // laag, want een voorwerp dat al in beeld staat mag minder zeker zijn; een nieuw voorwerp moet DREMPEL_NIEUW halen
      scoreThreshold: DREMPEL_HOUDEN,
      maxResults: 12,
    });
    detectorRef.current = d;
    return d;
  }, []);

  const lus = useCallback(() => {
    let vorige = 0;
    let vorigeTijd = -1;
    const stap = (nu: number) => {
      lusRef.current = requestAnimationFrame(stap);
      const v = videoRef.current;
      const d = detectorRef.current;
      if (!v || !d || pauzeRef.current || document.hidden || v.readyState < 2 || nu - vorige < ELKE_MS || v.currentTime === vorigeTijd) return;
      vorige = nu;
      vorigeTijd = v.currentTime;
      try {
        verwerk(d.detectForVideo(v, nu).detections);
      } catch {
        // één mislukt beeld: het volgende gewoon weer proberen
      }
    };
    lusRef.current = requestAnimationFrame(stap);
  }, [verwerk]);

  const startCamera = useCallback(
    async (achterkant = achter) => {
      setFout("");
      setFase("laden");
      modusRef.current = "camera";
      gezienRef.current = [];
      sporenRef.current = [];
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("geen-camera");
        const [d] = await Promise.all([
          laadDetector(),
          (async () => {
            stopCamera();
            setLaadTekst((t) => t || "Camera openen…");
            const stream = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: { facingMode: { ideal: achterkant ? "environment" : "user" }, width: { ideal: 1280 }, height: { ideal: 720 } },
            });
            streamRef.current = stream;
            const track = stream.getVideoTracks()[0];
            const kan = track && typeof track.getCapabilities === "function" ? (track.getCapabilities() as unknown as { torch?: boolean }).torch === true : false;
            setLampKan(kan);
            setLampAan(false);
            const v = videoRef.current;
            if (v) {
              v.srcObject = stream;
              await v.play().catch(() => undefined);
            }
          })(),
        ]);
        await d.setOptions({ runningMode: "VIDEO" });
        setFase("camera");
        lus();
      } catch (e) {
        stopCamera();
        const naam = (e as Error).name;
        setFout(
          naam === "NotAllowedError" || naam === "SecurityError"
            ? "Je browser geeft de camera niet vrij. Sta de camera toe (het slotje of de instellingen van je browser) en probeer het opnieuw. Of kies hieronder een foto."
            : (e as Error).message === "geen-camera" || naam === "NotFoundError" || naam === "OverconstrainedError"
              ? "Er is geen camera gevonden op dit apparaat. Kies hieronder een foto, dan herkennen we de voorwerpen daarop."
              : "De herkenning kon niet starten in deze browser. Probeer het in een recente Chrome, Safari of Edge, of kies een foto.",
        );
        setFase("fout");
      } finally {
        setLaadTekst("");
      }
    },
    [achter, laadDetector, lus, stopCamera],
  );

  /** Zonder camera: een foto kiezen en daarop herkennen. */
  const kiesFoto = useCallback(
    async (bestand: File | undefined) => {
      if (!bestand || !bestand.type.startsWith("image/")) return;
      setFout("");
      setFase("laden");
      try {
        stopCamera();
        const d = await laadDetector();
        await d.setOptions({ runningMode: "IMAGE" });
        const url = URL.createObjectURL(bestand);
        if (fotoUrlRef.current) URL.revokeObjectURL(fotoUrlRef.current);
        fotoUrlRef.current = url;
        const img = fotoRef.current;
        if (!img) throw new Error("geen-beeld");
        await new Promise<void>((klaar, mis) => {
          img.onload = () => klaar();
          img.onerror = () => mis(new Error("foto-onleesbaar"));
          img.src = url;
        });
        modusRef.current = "foto";
        setFase("foto");
        verwerk(d.detect(img).detections);
        if (!gezienRef.current.some((g) => heeftWaarde(g.klasse))) zeg("Op deze foto herkennen we geen voorwerp met een prijs.");
      } catch {
        setFout("Deze foto kunnen we niet lezen. Probeer een andere (JPEG of PNG).");
        setFase("fout");
      } finally {
        setLaadTekst("");
      }
    },
    [laadDetector, stopCamera, verwerk, zeg],
  );

  /** Wat er nu in beeld is (video of foto), met de maten van dat beeld. */
  const bron = useCallback((): { beeld: CanvasImageSource; bw: number; bh: number } | null => {
    if (fase === "foto" && fotoRef.current?.naturalWidth) return { beeld: fotoRef.current, bw: fotoRef.current.naturalWidth, bh: fotoRef.current.naturalHeight };
    const v = videoRef.current;
    return v?.videoWidth ? { beeld: v, bw: v.videoWidth, bh: v.videoHeight } : null;
  }, [fase]);

  const pas = useCallback((id: string, wijziging: (i: ScanItem) => ScanItem) => {
    setLijst((l) => l.map((i) => (i.id === id ? wijziging(i) : i)));
  }, []);

  /**
   * Het precieze bedrag: de AI kijkt naar de uitsnede (merk, model, staat). Gebeurt vanzelf voor alles wat op de lijst
   * komt (`stil`: dan geen melding als het niet lukt, het bedrag uit de tabel blijft staan) of met de knop.
   */
  const schatPrecies = useCallback(
    async (id: string, hint: string, stil: boolean, reserve?: string) => {
      // de grotere uitsnede staat alleen in het geheugen; na herladen is er nog het kleine fotootje van de lijst
      const foto = groteFotoRef.current.get(id) ?? reserve;
      if (!foto) {
        if (!stil) zeg("Van dit voorwerp is geen foto meer. Scan het opnieuw.");
        return;
      }
      setBezig((b) => ({ ...b, [id]: true }));
      try {
        const res = await fetch("/api/vision/schat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ foto, hint }),
        });
        const data = (await res.json().catch(() => null)) as { ok?: boolean; schatting?: AiSchatting; reden?: string; error?: { message?: string } } | null;
        if (!res.ok || !data?.ok || !data.schatting) {
          // vanzelf geschat en mislukt: stil, behalve als de limiet op is (dan weet je waarom de rest niet komt)
          if (!stil || res.status === 429) zeg(data?.reden ?? data?.error?.message ?? "Het precieze bedrag lukt nu niet. Je ziet de schatting voor dit soort voorwerp.");
          return;
        }
        const s = data.schatting;
        const basis = aiBasis(s);
        pas(id, (i) => {
          const { uitleg: _oud, merkModel: _oudMerk, ...rest } = i;
          return {
            ...rest,
            naam: s.naam,
            ...(s.merkModel ? { merkModel: s.merkModel } : {}),
            ...(s.uitleg ? { uitleg: s.uitleg } : {}),
            basis,
            bedrag: waardeVan(basis, i.staat),
            bron: "ai",
          };
        });
        zeg(`${hoofdletter(s.naam)}${s.merkModel ? ` (${s.merkModel})` : ""}: ${euro(s.prijs)}`);
      } catch {
        if (!stil) zeg("Geen verbinding. Probeer het zo opnieuw.");
      } finally {
        setBezig((b) => {
          const { [id]: _weg, ...rest } = b;
          return rest;
        });
      }
    },
    [pas, zeg],
  );

  // één schatting tegelijk (bij "Alles in beeld scannen" komen er meer tegelijk op de lijst)
  const rijRef = useRef<Promise<void>>(Promise.resolve());

  const voegToe = useCallback(
    (g: Gezien) => {
      if (!heeftWaarde(g.klasse)) {
        zeg(`${hoofdletter(g.klasse.naam)}: daar hoort geen prijs bij.`);
        return;
      }
      const b = bron();
      const id = nieuwId();
      const foto = b ? uitsnede(b.beeld, b.bw, b.bh, g.kader, 112, 0.7) : undefined;
      if (b) groteFotoRef.current.set(id, uitsnede(b.beeld, b.bw, b.bh, g.kader, 640, 0.82));
      const basis: Basis = { soort: g.klasse.soort, tweedehands: g.klasse.tweedehands, nieuw: g.klasse.nieuw };
      const item: ScanItem = {
        id,
        naam: g.klasse.naam,
        label: g.label,
        aantal: 1,
        staat: "gebruikt",
        bedrag: waardeVan(basis, "gebruikt"),
        basis,
        bron: "tabel",
        ...(foto ? { foto } : {}),
        op: new Date().toISOString(),
      };
      setLijst((l) => [item, ...l].slice(0, 300));
      if (navigator.vibrate) navigator.vibrate(30);
      zeg(`${hoofdletter(g.klasse.naam)} op de lijst · ${prijsTekst(item.bedrag)}`);
      // eten heeft een winkelprijs: daar valt met merk en model niets preciezer aan te maken
      if (b && g.klasse.soort !== "eten") rijRef.current = rijRef.current.then(() => schatPrecies(id, g.klasse.naam, true));
    },
    [bron, schatPrecies, zeg],
  );

  /** Tik op een kader: dat voorwerp op de lijst. */
  const tik = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const c = canvasRef.current;
      if (!c) return;
      const r = c.getBoundingClientRect();
      const m = maat();
      if (!m) return;
      const x = (e.clientX - r.left - m.dx) / m.s;
      const y = (e.clientY - r.top - m.dy) / m.s;
      // het kleinste kader onder je vinger (een kopje op een tafel: het kopje)
      const raak = gezienRef.current
        .filter((g) => x >= g.kader.originX && x <= g.kader.originX + g.kader.width && y >= g.kader.originY && y <= g.kader.originY + g.kader.height)
        .sort((a, b) => a.kader.width * a.kader.height - b.kader.width * b.kader.height)[0];
      if (raak) voegToe(raak);
      else zeg("Tik op een kader om dat voorwerp te scannen.");
    },
    [maat, voegToe, zeg],
  );

  const scanAlles = useCallback(() => {
    const metPrijs = gezienRef.current.filter((g) => heeftWaarde(g.klasse));
    if (!metPrijs.length) {
      zeg("Er is nu geen voorwerp met een prijs in beeld.");
      return;
    }
    metPrijs.forEach((g) => voegToe(g));
    zeg(`${metPrijs.length} ${metPrijs.length === 1 ? "voorwerp" : "voorwerpen"} op de lijst`);
  }, [voegToe, zeg]);

  const wissel = useCallback(() => {
    const nieuw = !achter;
    setAchter(nieuw);
    void startCamera(nieuw);
  }, [achter, startCamera]);

  const lamp = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !lampAan } as unknown as MediaTrackConstraintSet] });
      setLampAan(!lampAan);
    } catch {
      setLampKan(false);
    }
  }, [lampAan]);

  const download = useCallback(() => {
    const blob = new Blob([`\ufeff${naarCsv(lijst)}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `xr-vision-scanlijst-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, [lijst]);

  const deel = useCallback(async () => {
    const tekst = [
      "Mijn scanlijst (ZekerFlex XR Vision):",
      ...lijst.map(
        (i) =>
          `- ${i.aantal > 1 ? `${i.aantal}× ` : ""}${hoofdletter(i.naam)}${i.merkModel ? ` (${i.merkModel})` : ""}: ${prijsTekst(i.bedrag)}${i.aantal > 1 && i.bedrag ? " per stuk" : ""}`,
      ),
      `Totaal: ${euro(totaal(lijst))}`,
    ].join("\n");
    try {
      if (navigator.share) await navigator.share({ title: "Scanlijst", text: tekst });
      else {
        await navigator.clipboard.writeText(tekst);
        zeg("De lijst staat op je klembord.");
      }
    } catch {
      // delen geannuleerd: niets aan de hand
    }
  }, [lijst, zeg]);

  const totaalTekst = euro(totaal(lijst));
  const actief = fase === "camera" || fase === "foto";

  return (
    <div className="fixed inset-0 z-0 flex flex-col overflow-hidden bg-[#0C0E12] text-white">
      {/* beeld: de camera of de gekozen foto, met de kaders erover */}
      <div className="absolute inset-0">
        <video ref={videoRef} playsInline muted autoPlay className={`h-full w-full object-cover ${fase === "camera" ? "" : "hidden"}`} aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element -- een eigen foto uit het toestel, geen afbeelding van de site */}
        <img ref={fotoRef} alt="" className={`h-full w-full object-contain ${fase === "foto" ? "" : "hidden"}`} />
        <canvas
          ref={canvasRef}
          onPointerUp={tik}
          className={`absolute inset-0 h-full w-full ${actief ? "cursor-crosshair" : "pointer-events-none"}`}
          aria-label="Camerabeeld met herkende voorwerpen. Tik op een kader om het voorwerp te scannen."
          role="img"
        />
      </div>

      {/* bovenbalk */}
      <div className="relative z-10 flex items-center gap-2 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[max(12px,env(safe-area-inset-top))]">
        <Link href="/" className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold backdrop-blur hover:bg-white/20">
          ← ZekerFlex
        </Link>
        <p className="ml-1 font-display text-lg font-bold tracking-tight">
          XR Vision
        </p>
        <span className="flex-1" />
        {fase === "camera" && lampKan ? (
          <button type="button" onClick={() => void lamp()} aria-pressed={lampAan} className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold backdrop-blur hover:bg-white/20">
            {lampAan ? "Lamp uit" : "Lamp aan"}
          </button>
        ) : null}
        {fase === "camera" ? (
          <button type="button" onClick={wissel} className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold backdrop-blur hover:bg-white/20">
            Andere camera
          </button>
        ) : null}
      </div>

      {/* startscherm, laden en fouten */}
      {!actief ? (
        <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 pb-10">
          {fase === "laden" ? (
            <div className="text-center" role="status">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-[#5EE6B0]" />
              <p className="mt-4 text-sm text-white/80">{laadTekst || "Even geduld…"}</p>
            </div>
          ) : (
            <>
              <h1 className="font-display text-3xl font-bold leading-tight">Richt je camera op je spullen en zie wat ze waard zijn</h1>
              <p className="mt-3 text-white/75">
                XR Vision herkent voorwerpen live in beeld, zet er een kader met de naam en de waarde omheen, en telt alles op in je scanlijst. Handig voor je inboedelverzekering, een verhuizing of als je iets wilt verkopen.
              </p>
              {fout ? (
                <p role="alert" className="mt-4 rounded-xl bg-red-500/15 p-3 text-sm text-red-100">
                  {fout}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => void startCamera()}
                className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-[#5EE6B0] px-6 font-semibold text-[#0C0E12] hover:bg-[#7ff0c4]"
              >
                Camera starten
              </button>
              <label className="mt-3 inline-flex h-12 cursor-pointer items-center justify-center rounded-full border border-white/25 px-6 font-semibold hover:bg-white/10">
                Of kies een foto
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => void kiesFoto(e.target.files?.[0])} />
              </label>
              <ul className="mt-6 space-y-1.5 text-sm text-white/65">
                <li>• Het herkennen gebeurt op je eigen telefoon: het camerabeeld gaat nergens heen.</li>
                <li>• Zet je iets op je lijst, dan bekijkt onze AI die ene uitsnede om merk, model en het precieze bedrag te bepalen. We bewaren hem niet.</li>
                <li>• Mensen worden niet herkend of getoond, alleen spullen.</li>
                <li>• Het bedrag is onze schatting van wat het in Nederland tweedehands opbrengt (zoals op Marktplaats), geen officiële taxatie.</li>
              </ul>
              {lijst.length ? (
                <button type="button" onClick={() => setLijstOpen(true)} className="mt-6 text-left text-sm font-semibold text-[#5EE6B0] underline underline-offset-4">
                  Je scanlijst: {lijst.length} {lijst.length === 1 ? "voorwerp" : "voorwerpen"}, {totaalTekst}
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : (
        <>
          <h1 className="sr-only">XR Vision: scan je spullen met de camera</h1>
          <span className="flex-1" />
        </>
      )}

      {/* onderbalk tijdens het scannen */}
      {actief ? (
        <div className="relative z-10 bg-gradient-to-t from-black/80 to-transparent px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-10">
          <p className="mb-3 text-center text-sm text-white/85" aria-live="polite">
            {melding || (aantalGezien ? `${aantalGezien} ${aantalGezien === 1 ? "voorwerp" : "voorwerpen"} met een prijs in beeld · tik op een kader` : "Richt je camera op een voorwerp")}
          </p>
          <div className="mx-auto flex max-w-md items-center gap-2">
            <button type="button" onClick={scanAlles} className="h-12 flex-1 rounded-full bg-[#5EE6B0] px-4 font-semibold text-[#0C0E12] hover:bg-[#7ff0c4]">
              Alles in beeld scannen
            </button>
            <button type="button" onClick={() => setLijstOpen(true)} className="h-12 rounded-full bg-white/15 px-4 text-sm font-semibold backdrop-blur hover:bg-white/25">
              Lijst ({lijst.length}) · {totaalTekst}
            </button>
          </div>
          {fase === "foto" ? (
            <div className="mx-auto mt-2 flex max-w-md justify-center gap-4 text-sm">
              <button type="button" onClick={() => void startCamera()} className="font-semibold text-white/80 underline underline-offset-4">
                Camera gebruiken
              </button>
              <label className="cursor-pointer font-semibold text-white/80 underline underline-offset-4">
                Andere foto
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => void kiesFoto(e.target.files?.[0])} />
              </label>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* de scanlijst */}
      {lijstOpen ? (
        <div className="absolute inset-0 z-20 flex flex-col bg-[#0C0E12]/95 backdrop-blur" role="dialog" aria-modal="true" aria-label="Scanlijst">
          <div className="flex items-center gap-3 border-b border-white/10 px-4 pb-3 pt-[max(14px,env(safe-area-inset-top))]">
            <h2 className="flex-1 font-display text-xl font-bold">Scanlijst</h2>
            <button type="button" onClick={() => setLijstOpen(false)} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
              Terug naar de camera
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3">
            {lijst.length === 0 ? (
              <p className="mt-10 text-center text-white/65">Nog niets gescand. Tik in het camerabeeld op een kader.</p>
            ) : (
              <ul className="mx-auto max-w-xl space-y-3">
                {lijst.map((i) => (
                  <li key={i.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <div className="flex gap-3">
                      {i.foto ? (
                        // eslint-disable-next-line @next/next/no-img-element -- een uitsnede uit de eigen camera
                        <img src={i.foto} alt="" className="h-16 w-16 flex-shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="h-16 w-16 flex-shrink-0 rounded-xl bg-white/10" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold first-letter:uppercase">
                          {i.naam}
                          {i.merkModel ? <span className="font-normal text-white/65"> · {i.merkModel}</span> : null}
                        </p>
                        <p className="text-lg font-bold text-[#5EE6B0]">
                          {prijsTekst(i.bedrag)}
                          {i.aantal > 1 && i.bedrag ? <span className="text-sm font-semibold text-white/65"> per stuk · samen {euro(totaal([i]))}</span> : null}
                        </p>
                        <p className="text-xs text-white/55" aria-live="polite">
                          {i.bron === "ai" ? "Bepaald door onze AI op je foto (merk, model en staat)" : bezig[i.id] ? "Onze AI bepaalt het precieze bedrag…" : "Schatting voor dit soort voorwerp"}
                        </p>
                        {i.uitleg ? <p className="mt-1 text-xs text-white/70">{i.uitleg}</p> : null}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label className="sr-only" htmlFor={`staat-${i.id}`}>
                        Staat van {i.naam}
                      </label>
                      <select
                        id={`staat-${i.id}`}
                        value={i.staat}
                        onChange={(e) => {
                          const staat = e.target.value as Staat;
                          if (isStaat(staat)) pas(i.id, (x) => ({ ...x, staat, bedrag: waardeVan(x.basis, staat) }));
                        }}
                        className="h-9 rounded-lg border border-white/20 bg-[#16191f] px-2 text-sm"
                      >
                        {STATEN.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center rounded-lg border border-white/20">
                        <button type="button" aria-label={`Eén ${i.naam} minder`} onClick={() => pas(i.id, (x) => ({ ...x, aantal: Math.max(1, x.aantal - 1) }))} className="h-9 w-9 text-lg">
                          −
                        </button>
                        <span className="w-8 text-center text-sm" aria-label="Aantal">
                          {i.aantal}
                        </span>
                        <button type="button" aria-label={`Eén ${i.naam} meer`} onClick={() => pas(i.id, (x) => ({ ...x, aantal: Math.min(999, x.aantal + 1) }))} className="h-9 w-9 text-lg">
                          +
                        </button>
                      </div>
                      {i.bron !== "ai" && i.basis.soort !== "eten" && !bezig[i.id] ? (
                        <button
                          type="button"
                          onClick={() => void schatPrecies(i.id, i.naam, false, i.foto)}
                          className="h-9 rounded-lg bg-white/10 px-3 text-sm font-semibold hover:bg-white/20"
                        >
                          Precies bedrag (AI)
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          groteFotoRef.current.delete(i.id);
                          setLijst((l) => l.filter((x) => x.id !== i.id));
                        }}
                        className="ml-auto h-9 rounded-lg px-3 text-sm text-white/70 hover:bg-white/10"
                      >
                        Weghalen
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border-t border-white/10 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
            <div className="mx-auto max-w-xl">
              {/* de weg naar een klus: wie zijn spullen scant, gaat vaak verhuizen of opruimen (via=vision telt mee in
                  Beheer → kanalen). Een <Link> van /vision af mag: alleen de weg naar /vision toe heeft een volledige lading nodig. */}
              {lijst.length ? (
                <div className="mb-3 rounded-2xl border border-[#5EE6B0]/30 bg-[#5EE6B0]/10 p-3">
                  <p className="text-sm font-semibold">Verhuizen, opruimen of een huis leeghalen?</p>
                  <p className="mt-0.5 text-xs text-white/70">Huur via ZekerFlex mensen in die het sjouwwerk doen. Een klus plaatsen is gratis en je betaalt pas na het werk.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Link
                      href="/klus-plaatsen?functie=verhuizer&via=vision"
                      prefetch={false}
                      className="inline-flex h-9 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#0C0E12] hover:bg-white/90"
                    >
                      Verhuizers inhuren
                    </Link>
                    <Link
                      href="/klus-plaatsen?functie=allround&via=vision"
                      prefetch={false}
                      className="inline-flex h-9 items-center rounded-full border border-white/30 px-4 text-sm font-semibold hover:bg-white/10"
                    >
                      Hulp bij opruimen
                    </Link>
                  </div>
                </div>
              ) : null}
              <p className="flex items-baseline justify-between">
                <span className="text-white/70">Totaal ({lijst.reduce((n, i) => n + i.aantal, 0)} stuks)</span>
                <span className="text-2xl font-bold text-[#5EE6B0]">{totaalTekst}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={!lijst.length} onClick={download} className="h-11 flex-1 whitespace-nowrap rounded-full bg-[#5EE6B0] px-4 font-semibold text-[#0C0E12] disabled:opacity-50">
                  Excel-bestand
                </button>
                <button type="button" disabled={!lijst.length} onClick={() => void deel()} className="h-11 flex-1 rounded-full bg-white/15 px-4 font-semibold disabled:opacity-50">
                  Delen
                </button>
                {lijst.length ? (
                  wissenVraag ? (
                    <button
                      type="button"
                      onClick={() => {
                        groteFotoRef.current.clear();
                        setLijst([]);
                        setWissenVraag(false);
                      }}
                      className="h-11 rounded-full bg-red-500/80 px-4 font-semibold"
                    >
                      Ja, alles wissen
                    </button>
                  ) : (
                    <button type="button" onClick={() => setWissenVraag(true)} className="h-11 rounded-full px-4 text-sm text-white/70 hover:bg-white/10">
                      Lijst wissen
                    </button>
                  )
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
