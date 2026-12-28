import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BEWAAR_DAGEN,
  MELDBARE_VLAGGEN,
  VIDEO,
  VIDEO_VLAGGEN,
  bewaarTot,
  controleKortUitRij,
  dagenOver,
  isVideoKant,
  isVideoSessie,
  kiesOpnameType,
  leesRange,
  leesVlaggen,
  videoSoortUitBytes,
} from "@/lib/kyc/video/regels";

// ---------------------------------------------------------------------------
// De rekenregels van de video-opname van de ID-controle (lib/kyc/video/regels.ts, 17 dec 2026): wat een echte video is,
// hoe lang hij bewaard wordt (goedgekeurd 30, afgewezen 180, niet beoordeeld 60 dagen), de Range van de speler en de
// vlaggen in het dossier. Vaste klok: geen tijdbom.
// ---------------------------------------------------------------------------

const NU = new Date("2026-12-17T12:00:00Z");
const dagen = (d: number, van: Date = NU) => new Date(van.getTime() + d * 86_400_000);

const WEBM = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81, 0x01, 0x42, 0xf2, 0x81]);
const mp4 = (merk: string) => Uint8Array.from([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, ...merk.split("").map((c) => c.charCodeAt(0)), 0, 0, 0, 0, 0, 0, 0, 0]);

describe("een echte video herken je aan de eerste bytes", () => {
  it("WebM en MP4 zijn video", () => {
    expect(videoSoortUitBytes(WEBM)).toBe("video/webm");
    expect(videoSoortUitBytes(mp4("isom"))).toBe("video/mp4");
    expect(videoSoortUitBytes(mp4("mp42"))).toBe("video/mp4");
    expect(videoSoortUitBytes(mp4("qt  "))).toBe("video/mp4");
  });

  it("een foto of ander bestand is nooit video, wat de browser ook beweert", () => {
    expect(videoSoortUitBytes(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(20).fill(0)]))).toBeNull(); // JPEG
    expect(videoSoortUitBytes(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(20).fill(0)]))).toBeNull(); // PNG
    expect(videoSoortUitBytes(new TextEncoder().encode("<html><script>alert(1)</script></html>"))).toBeNull();
    expect(videoSoortUitBytes(new TextEncoder().encode("%PDF-1.7 ......................"))).toBeNull();
    expect(videoSoortUitBytes(new Uint8Array(0))).toBeNull();
    expect(videoSoortUitBytes(Uint8Array.from([0x1a, 0x45, 0xdf]))).toBeNull(); // te kort
  });

  it("een HEIC- of AVIF-foto begint ook met 'ftyp' maar is geen video", () => {
    for (const merk of ["heic", "heix", "mif1", "avif", "avis"]) expect(videoSoortUitBytes(mp4(merk))).toBeNull();
  });
});

describe("Range: de speler van de iPhone vraagt eerst een stukje", () => {
  it("geen Range = het hele bestand", () => {
    expect(leesRange(undefined, 1000)).toBeNull();
    expect(leesRange(null, 1000)).toBeNull();
    expect(leesRange("", 1000)).toBeNull();
  });

  it("de gewone vormen", () => {
    expect(leesRange("bytes=0-1", 1000)).toEqual({ start: 0, end: 1 });
    expect(leesRange("bytes=100-", 1000)).toEqual({ start: 100, end: 999 });
    expect(leesRange("bytes=-200", 1000)).toEqual({ start: 800, end: 999 });
    expect(leesRange("bytes=900-5000", 1000)).toEqual({ start: 900, end: 999 }); // het einde wordt afgekapt
    expect(leesRange("bytes=0-0", 1000)).toEqual({ start: 0, end: 0 });
  });

  it("onzin of buiten het bestand = ongeldig (416)", () => {
    for (const h of ["bytes=1000-", "bytes=5-2", "bytes=-0", "bytes=-", "kilo=0-1", "bytes=a-b"]) expect(leesRange(h, 1000)).toBe("ongeldig");
    expect(leesRange("bytes=0-1", 0)).toBe("ongeldig");
  });
});

describe("hoe lang de video bewaard wordt", () => {
  const controle = NU;
  const besluit = dagen(2);

  it("goedgekeurd: 30 dagen na het besluit", () => {
    expect(BEWAAR_DAGEN.goedgekeurd).toBe(30);
    expect(bewaarTot({ stand: "VERIFIED", besluitOp: besluit, controleOp: controle, opnameOp: controle })).toEqual(dagen(32));
  });

  it("afgewezen (ook bij fraude): 180 dagen na het besluit", () => {
    expect(BEWAAR_DAGEN.afgewezen).toBe(180);
    expect(bewaarTot({ stand: "REJECTED", besluitOp: besluit, controleOp: controle, opnameOp: controle })).toEqual(dagen(182));
  });

  it("nog niet beoordeeld: 60 dagen na de controle", () => {
    expect(BEWAAR_DAGEN.nietBeoordeeld).toBe(60);
    expect(bewaarTot({ stand: "PENDING", besluitOp: null, controleOp: controle, opnameOp: dagen(-1) })).toEqual(dagen(60));
  });

  it("nooit ingediend: 7 dagen na de opname", () => {
    expect(BEWAAR_DAGEN.zonderControle).toBe(7);
    expect(bewaarTot({ stand: null, besluitOp: null, controleOp: null, opnameOp: NU })).toEqual(dagen(7));
  });

  it("zonder besluitmoment valt het terug op de controle, en daarna op de opname (nooit een ongeldige datum)", () => {
    expect(bewaarTot({ stand: "VERIFIED", besluitOp: null, controleOp: controle, opnameOp: dagen(-5) })).toEqual(dagen(30));
    expect(bewaarTot({ stand: "REJECTED", besluitOp: null, controleOp: null, opnameOp: NU })).toEqual(dagen(180));
  });

  it("de stand van een controle: alleen VERIFIED en REJECTED zijn een besluit, de rest wacht", () => {
    const rij = { verifiedAt: dagen(1), updatedAt: dagen(3), createdAt: NU };
    expect(controleKortUitRij({ ...rij, status: "VERIFIED" })).toEqual({ status: "VERIFIED", besluitOp: dagen(1), controleOp: NU });
    // geen verifiedAt: de laatste wijziging
    expect(controleKortUitRij({ ...rij, verifiedAt: null, status: "VERIFIED" }).besluitOp).toEqual(dagen(3));
    expect(controleKortUitRij({ ...rij, status: "REJECTED" })).toEqual({ status: "REJECTED", besluitOp: dagen(3), controleOp: NU });
    for (const status of ["PENDING", "IN_REVIEW", "ONBEKEND"]) expect(controleKortUitRij({ ...rij, status })).toEqual({ status: "PENDING", besluitOp: null, controleOp: NU });
  });

  it("hele dagen over, nooit negatief", () => {
    expect(dagenOver(dagen(30), NU)).toBe(30);
    expect(dagenOver(new Date(NU.getTime() + 3_600_000), NU)).toBe(1);
    expect(dagenOver(dagen(-3), NU)).toBe(0);
    expect(dagenOver(NU, NU)).toBe(0);
  });
});

describe("de grenzen van de opname", () => {
  it("ongeveer 6 minuten en 40 MB samen, ruim onder het verzoek van 25 MB per deel", () => {
    expect(VIDEO.maxMs).toBe(6 * 60_000);
    expect(VIDEO.maxBytes).toBe(40_000_000);
    expect(VIDEO.maxBytesSegment).toBeLessThan(25_000_000);
    expect(VIDEO.segmentWisselBytes).toBeLessThan(VIDEO.maxBytesSegment);
    // een deel van 10 MB past ruim in het maximum per deel; het totaal past in de delen die we aannemen
    expect(VIDEO.maxSegmenten * VIDEO.segmentWisselBytes).toBeGreaterThanOrEqual(VIDEO.maxBytes);
  });

  it("lage bitrate: ongeveer 5 MB per minuut, zodat de foto's er niet onder lijden", () => {
    const perMinuut = ((VIDEO.videoBitsPerSecond + VIDEO.audioBitsPerSecond) * 60) / 8;
    expect(VIDEO.videoBitsPerSecond).toBeGreaterThanOrEqual(600_000);
    expect(VIDEO.videoBitsPerSecond).toBeLessThanOrEqual(900_000);
    expect(VIDEO.audioBitsPerSecond).toBeGreaterThanOrEqual(32_000);
    expect(VIDEO.audioBitsPerSecond).toBeLessThanOrEqual(64_000);
    expect(perMinuut).toBeGreaterThan(4_000_000);
    expect(perMinuut).toBeLessThan(7_000_000);
    // het beeld van de opname is klein; de foto's komen apart, van de camerastroom op volle resolutie
    expect(VIDEO.beeldBreedte).toBeLessThanOrEqual(854);
    expect(VIDEO.beeldFps).toBeLessThanOrEqual(30);
  });

  it("de opname wordt door de browser afgekapt vóór de server dat doet", () => {
    expect(VIDEO.maxMsServer).toBeGreaterThan(VIDEO.maxMs);
  });
});

describe("vlaggen in het dossier", () => {
  it("de browser mag melden: geen video, geen geluid, afgekapt, upload mislukt; 'niet aangekomen' stelt alleen de server vast", () => {
    expect([...MELDBARE_VLAGGEN].sort()).toEqual(["afgekapt", "geen-geluid", "geen-video", "upload-mislukt"]);
    expect(VIDEO_VLAGGEN["niet-aangekomen"].server).toBe(true);
    for (const v of MELDBARE_VLAGGEN) expect(VIDEO_VLAGGEN[v].server).toBe(false);
  });

  it("de teksten zeggen gewoon wat er aan de hand is", () => {
    expect(VIDEO_VLAGGEN["geen-geluid"].tekst).toMatch(/geen geluid/i);
    expect(VIDEO_VLAGGEN["geen-geluid"].tekst).toMatch(/microfoon/i);
    expect(VIDEO_VLAGGEN["geen-video"].tekst).toMatch(/geen video/i);
    expect(VIDEO_VLAGGEN.afgekapt.tekst).toMatch(/afgekapt/i);
  });

  it("leesVlaggen laat alleen bekende woorden door, zonder dubbelen, hooguit acht stuks gelezen", () => {
    expect(leesVlaggen("geen-geluid,afgekapt")).toEqual(["geen-geluid", "afgekapt"]);
    expect(leesVlaggen(" geen-video , geen-video ,niet-aangekomen,<script>")).toEqual(["geen-video"]);
    expect(leesVlaggen("")).toEqual([]);
    expect(leesVlaggen(null)).toEqual([]);
    expect(leesVlaggen(42)).toEqual([]);
  });

  it("het opnamenummer is een UUID versie 4, de camerakant achter of voor", () => {
    expect(isVideoSessie("3f2b8c1e-5d4a-4b7e-9a1c-0e6f7d8a9b10")).toBe(true);
    for (const x of ["", "abc", "../../etc/passwd", "3f2b8c1e-5d4a-1b7e-9a1c-0e6f7d8a9b10", 5, null, "3f2b8c1e-5d4a-4b7e-9a1c-0e6f7d8a9b10/x"]) expect(isVideoSessie(x)).toBe(false);
    expect(isVideoKant("achter")).toBe(true);
    expect(isVideoKant("voor")).toBe(true);
    expect(isVideoKant("zij")).toBe(false);
  });
});

describe("welk bestandstype de browser kiest", () => {
  const alles = () => true;
  const niets = () => false;
  const alleenMp4 = (t: string) => t.startsWith("video/mp4");
  const alleenWebm = (t: string) => t.startsWith("video/webm");
  const UA = {
    iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    safariMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
    chromeAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
    chromeWin: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    iosChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.0.0 Mobile/15E148 Safari/604.1",
  };

  it("op een iPhone, iPad en in Safari: mp4 (H.264) als dat kan", () => {
    expect(kiesOpnameType(alles, UA.iphone)).toMatch(/^video\/mp4/);
    expect(kiesOpnameType(alles, UA.safariMac)).toMatch(/^video\/mp4/);
    expect(kiesOpnameType(alles, UA.iosChrome)).toMatch(/^video\/mp4/);
  });

  it("op Android en in Chrome: webm", () => {
    expect(kiesOpnameType(alles, UA.chromeAndroid)).toMatch(/^video\/webm/);
    expect(kiesOpnameType(alles, UA.chromeWin)).toMatch(/^video\/webm/);
  });

  it("kan een toestel maar één van de twee, dan die", () => {
    expect(kiesOpnameType(alleenMp4, UA.chromeAndroid)).toMatch(/^video\/mp4/);
    expect(kiesOpnameType(alleenWebm, UA.iphone)).toMatch(/^video\/webm/);
  });

  it("kan een toestel niets (of begrijpt het de vraag niet), dan null: de controle gaat gewoon door zonder video", () => {
    expect(kiesOpnameType(niets, UA.iphone)).toBeNull();
    expect(
      kiesOpnameType(() => {
        throw new Error("niet ondersteund");
      }, UA.chromeWin),
    ).toBeNull();
  });

  it("de opname bevat altijd beeld én geluid (opus of aac), nooit alleen beeld", () => {
    const gevraagd: string[] = [];
    kiesOpnameType((t) => (gevraagd.push(t), false), UA.chromeWin);
    expect(gevraagd.some((t) => /codecs=vp8,opus/.test(t))).toBe(true);
    expect(gevraagd.some((t) => /avc1.*mp4a/.test(t))).toBe(true);
  });
});

describe("de bron zelf", () => {
  it("regels.ts is puur: geen database, geen DOM, geen server", () => {
    const src = readFileSync("lib/kyc/video/regels.ts", "utf8");
    expect(src).not.toMatch(/from "@\/lib\/(prisma|storage|auth)/);
    expect(src).not.toMatch(/\b(document|window|navigator)\./);
  });
});
