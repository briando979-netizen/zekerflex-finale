import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isPublicApiRoute } from "@/lib/auth/public-routes";
import { buildContentSecurityPolicy } from "@/lib/security/csp";
import { leesKanaal } from "@/lib/klusconcept/kanaal";
import { SHIFT_TEMPLATES } from "@/lib/shifts/catalogus";
import {
  KLASSEN,
  MAX_FOTO_TEKENS,
  aiBasis,
  bedragAf,
  geldigeFoto,
  heeftWaarde,
  klasseVan,
  leesAiSchatting,
  leesBedrag,
  leesItem,
  naarCsv,
  prijsTekst,
  tonen,
  totaal,
  waardeVan,
  zichtbaarDeel,
  MIN_ZICHTBAAR,
  overlap,
  ZELFDE_PLEK,
  type ScanItem,
} from "@/lib/vision/waarde";

// XR Vision (/vision, 27 dec 2026): spullen herkennen met de camera en de waarde zien. Deze test bewaakt de rekenkern,
// de privacyregels (nooit personen, foto alleen als kleine JPEG/PNG/WebP), de CSP (WebAssembly alleen op /vision) en
// dat niemand er met een <Link> naartoe gaat (dan houdt de pagina de CSP van de vorige en start de herkenning niet).

const ROOT = join(__dirname, "..");
const lees = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("XR Vision: herkennen en waarde", () => {
  it("kent alle 80 soorten van het model, elk met een Nederlandse naam", () => {
    expect(Object.keys(KLASSEN)).toHaveLength(80);
    for (const k of Object.values(KLASSEN)) {
      expect(k.naam.length).toBeGreaterThan(1);
      if (k.tweedehands) expect(k.tweedehands[0]).toBeLessThanOrEqual(k.tweedehands[1]);
      if (k.nieuw) expect(k.nieuw[0]).toBeLessThanOrEqual(k.nieuw[1]);
    }
  });

  it("toont nooit een persoon, en dieren en openbare dingen krijgen geen prijs", () => {
    expect(tonen(klasseVan("person"))).toBe(false);
    expect(heeftWaarde(klasseVan("person"))).toBe(false);
    expect(tonen(klasseVan("dog"))).toBe(true);
    expect(heeftWaarde(klasseVan("dog"))).toBe(false);
    expect(heeftWaarde(klasseVan("traffic light"))).toBe(false);
    expect(heeftWaarde(klasseVan("laptop"))).toBe(true);
    expect(heeftWaarde(klasseVan("banana"))).toBe(true);
  });

  it("leest namen soepel (hoofdletters, andere namen) en geeft niets voor onbekend", () => {
    expect(klasseVan("Laptop")?.naam).toBe("laptop");
    expect(klasseVan("tvmonitor")).toBe(klasseVan("tv"));
    expect(klasseVan("sofa")).toBe(klasseVan("couch"));
    expect(klasseVan("constructor")).toBeNull();
    expect(klasseVan("")).toBeNull();
    expect(klasseVan(undefined)).toBeNull();
  });

  it("noemt één bedrag: hele euro's, onder € 10 op 50 cent (28 dec: geen van–tot meer)", () => {
    expect(bedragAf(0.42)).toBe(0.4);
    expect(bedragAf(3.3)).toBe(3.5);
    expect(bedragAf(47.4)).toBe(47);
    expect(bedragAf(1234.6)).toBe(1235);
    expect(bedragAf(0)).toBe(0);
    expect(bedragAf(Number.NaN)).toBe(0);
    expect(prijsTekst(425)).toBe("€ 425");
    expect(prijsTekst(1250)).toBe("€ 1.250");
    expect(prijsTekst(null)).toBe("geen prijs");
    expect(prijsTekst(0)).toBe("geen doorverkoopwaarde");
    // de laptop in beeld: één bedrag (het midden van wat hij tweedehands opbrengt), geen "€ 150 – € 700"
    const laptop = klasseVan("laptop");
    if (!laptop?.tweedehands) throw new Error("laptop ontbreekt");
    expect(waardeVan(laptop, "gebruikt")).toBe(bedragAf((laptop.tweedehands[0] + laptop.tweedehands[1]) / 2));
  });

  it("een betere staat is meer waard, beschadigd het minst (ook met het bedrag van de AI)", () => {
    const basissen = [
      klasseVan("laptop"),
      klasseVan("bicycle"),
      klasseVan("cup"),
      { soort: "spul" as const, tweedehands: [51.2, 76.8] as const, nieuw: [100, 100] as const, punt: 64 },
      { soort: "spul" as const, tweedehands: null, nieuw: null, punt: 300 },
    ];
    for (const b of basissen) {
      if (!b) throw new Error("soort ontbreekt");
      const [nieuw, alsNieuw, gebruikt, kapot] = (["nieuw", "als-nieuw", "gebruikt", "beschadigd"] as const).map((s) => waardeVan(b, s) ?? -1);
      expect(nieuw).toBeGreaterThanOrEqual(alsNieuw ?? 0);
      expect(alsNieuw).toBeGreaterThanOrEqual(gebruikt ?? 0);
      expect(gebruikt).toBeGreaterThan(kapot ?? 0);
      expect(kapot).toBeGreaterThan(0);
    }
    // het bedrag van de AI gaat boven het midden van de tabel
    expect(waardeVan({ soort: "spul", tweedehands: [100, 900], nieuw: null, punt: 540 }, "gebruikt")).toBe(540);
  });

  it("eten heeft alleen een winkelprijs, in elke staat dezelfde; een dier geen prijs", () => {
    const banaan = klasseVan("banana");
    if (!banaan) throw new Error("banaan ontbreekt");
    expect(waardeVan(banaan, "gebruikt")).toBe(waardeVan(banaan, "nieuw"));
    expect(prijsTekst(waardeVan(banaan, "gebruikt"))).toMatch(/^€ 0,\d{2}$/);
    const hond = klasseVan("dog");
    if (!hond) throw new Error("hond ontbreekt");
    expect(waardeVan(hond, "gebruikt")).toBeNull();
  });

  it("telt de lijst op met de aantallen, als één bedrag", () => {
    expect(
      totaal([
        { aantal: 2, bedrag: 15 },
        { aantal: 1, bedrag: 5 },
        { aantal: 3, bedrag: null },
      ]),
    ).toBe(35);
    expect(totaal([])).toBe(0);
  });

  it("een lijst van vóór 28 dec (met een van–tot) krijgt bij het openen één bedrag", () => {
    const oud = {
      id: "o1",
      naam: "laptop",
      label: "laptop",
      aantal: 2,
      staat: "gebruikt",
      waarde: [150, 700],
      basis: { soort: "spul", tweedehands: [150, 700], nieuw: [400, 1500] },
      bron: "tabel",
      op: "2026-12-27T12:00:00.000Z",
    };
    const item = leesItem(oud);
    expect(item?.bedrag).toBe(425);
    expect(item && "waarde" in item).toBe(false);
    expect(leesItem({ ...oud, staat: "kapot" })).toBeNull();
    expect(leesItem({ ...oud, basis: null })).toBeNull();
    expect(leesItem("laptop")).toBeNull();
    expect(leesItem({ ...oud, bedrag: 380 })?.bedrag).toBe(380);
  });

  it("de CSV voor Excel heeft puntkomma's, één bedrag per stuk en samen, en laat geen formule toe", () => {
    const item: ScanItem = {
      id: "a",
      naam: "=HYPERLINK(\"x\")",
      label: "laptop",
      aantal: 2,
      staat: "gebruikt",
      bedrag: 150,
      basis: { soort: "spul", tweedehands: [100, 200], nieuw: [400, 600] },
      bron: "tabel",
      op: "2026-12-27T12:00:00.000Z",
    };
    const csv = naarCsv([item]);
    const regels = csv.split("\r\n");
    expect(regels[0]).toBe("Voorwerp;Merk en model;Aantal;Staat;Waarde per stuk (EUR);Waarde totaal (EUR);Bron;Gescand op");
    expect(regels[1]?.startsWith("\"'=HYPERLINK")).toBe(true);
    expect(regels[1]).toContain(";2;Gebruikt;150;300;");
    expect(regels[2]).toBe("Totaal;;;;;300;;");
    // een bedrag met een komma en een hoofdletter aan de naam (Excel in het Nederlands)
    const beker = naarCsv([{ ...item, naam: "kopje of beker", aantal: 1, bedrag: 2.5, bron: "ai" }]).split("\r\n");
    expect(beker[1]).toMatch(/^Kopje of beker;;1;Gebruikt;2,5;2,5;AI op je foto;/);
  });
});

describe("XR Vision: alleen wat op het scherm staat", () => {
  // een camerabeeld van 1280x720 op een telefoon van 390x844 ("cover"): alleen het midden (±333 px breed) is zichtbaar
  const zicht = { originX: 473, originY: 0, width: 333, height: 720 };
  it("telt een voorwerp buiten het scherm niet mee", () => {
    expect(zichtbaarDeel({ originX: 314, originY: 378, width: 107, height: 92 }, zicht)).toBe(0);
  });
  it("telt een voorwerp dat er half op staat mee, en een randje niet", () => {
    expect(zichtbaarDeel({ originX: 573, originY: 100, width: 200, height: 100 }, zicht)).toBe(1);
    expect(zichtbaarDeel({ originX: 373, originY: 100, width: 200, height: 100 }, zicht)).toBeCloseTo(0.5);
    expect(zichtbaarDeel({ originX: 300, originY: 100, width: 200, height: 100 }, zicht)).toBeLessThan(MIN_ZICHTBAAR);
    expect(zichtbaarDeel({ originX: 600, originY: 100, width: 0, height: 100 }, zicht)).toBe(0);
  });
});

describe("XR Vision: hetzelfde voorwerp volgen", () => {
  it("herkent hetzelfde kader over twee beelden (laptop en 'bank' op dezelfde plek, 27 dec gemeten)", () => {
    const laptop = { originX: 449, originY: 556, width: 349, height: 164 };
    const bank = { originX: 452, originY: 553, width: 355, height: 161 };
    expect(overlap(laptop, bank)).toBeGreaterThan(0.9);
    expect(overlap(laptop, bank)).toBeGreaterThanOrEqual(ZELFDE_PLEK);
  });
  it("een kopje ernaast is een ander voorwerp", () => {
    expect(overlap({ originX: 449, originY: 556, width: 349, height: 164 }, { originX: 306, originY: 380, width: 109, height: 90 })).toBe(0);
    expect(overlap({ originX: 0, originY: 0, width: 100, height: 100 }, { originX: 50, originY: 0, width: 100, height: 100 })).toBeCloseTo(1 / 3);
  });
});

describe("XR Vision: het antwoord van de AI soepel lezen", () => {
  it("leest Nederlandse bedragen", () => {
    expect(leesBedrag("€ 1.250,50")).toBe(1250.5);
    expect(leesBedrag("45 euro")).toBe(45);
    expect(leesBedrag("12,5")).toBe(12.5);
    expect(leesBedrag(80)).toBe(80);
    expect(leesBedrag("veel")).toBeNull();
    expect(leesBedrag(-3)).toBeNull();
  });

  it("neemt één bedrag van de AI over, ook als tekst, en geeft een basis voor andere staten", () => {
    const s = leesAiSchatting({ naam: "Laptop", merkModel: "MacBook Air M1", prijs: "€ 540", nieuwprijs: "1.129", uitleg: "Model 2020, lichte gebruikssporen." });
    expect(s).toMatchObject({ naam: "Laptop", merkModel: "MacBook Air M1", prijs: 540, nieuwprijs: 1129 });
    if (!s) return;
    const basis = aiBasis(s);
    expect(waardeVan(basis, "gebruikt")).toBe(540);
    expect(waardeVan(basis, "nieuw")).toBeGreaterThan(540);
    // een ouder antwoord met een van–tot (laag en hoog omgedraaid): het midden
    expect(leesAiSchatting({ naam: "Racefiets", tweedehandsLaag: "400", tweedehandsHoog: 250 })?.prijs).toBe(325);
    expect(leesAiSchatting({ naam: "Stoel", tweedehandsHoog: 30 })?.prijs).toBe(30);
  });

  it("zonder voorwerp, zonder bedrag of bij een persoon: niets", () => {
    expect(leesAiSchatting({ naam: "onbekend", prijs: 5 })).toBeNull();
    expect(leesAiSchatting({ naam: "persoon", prijs: 5 })).toBeNull();
    expect(leesAiSchatting({ naam: "Stoel" })).toBeNull();
    expect(leesAiSchatting({ naam: "Stoel", prijs: 0 })).toBeNull();
    expect(leesAiSchatting("Stoel, € 20")).toBeNull();
    expect(leesAiSchatting(null)).toBeNull();
    expect(leesAiSchatting({ naam: "Jacht", prijs: 5_000_000 })).toBeNull();
  });

  it("neemt alleen een kleine JPEG, PNG of WebP aan", () => {
    expect(geldigeFoto("data:image/jpeg;base64,/9j/4AAQSkZJRg==")).toBe(true);
    expect(geldigeFoto("data:image/webp;base64,UklGRg==")).toBe(true);
    expect(geldigeFoto("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(geldigeFoto("https://example.test/foto.jpg")).toBe(false);
    expect(geldigeFoto(`data:image/jpeg;base64,${"A".repeat(MAX_FOTO_TEKENS)}`)).toBe(false);
    expect(geldigeFoto(42)).toBe(false);
  });
});

describe("XR Vision: pagina, route en CSP", () => {
  it("staat WebAssembly alleen op /vision toe, en nooit eval van JavaScript", () => {
    const script = (pathname?: string) =>
      buildContentSecurityPolicy({ dev: false, nonce: "N", ...(pathname ? { pathname } : {}) })
        .split("; ")
        .find((d) => d.startsWith("script-src")) ?? "";
    expect(script("/vision")).toContain("'wasm-unsafe-eval'");
    expect(script("/vision")).not.toContain("'unsafe-eval'");
    expect(script("/vision")).toContain("'strict-dynamic'");
    expect(script("/")).not.toContain("wasm-unsafe-eval");
    expect(script("/visionair")).not.toContain("wasm-unsafe-eval");
    expect(script()).not.toContain("wasm-unsafe-eval");
  });

  it("de schatting is een openbare route met een grens, en exporteert alleen wat Next toestaat", () => {
    expect(isPublicApiRoute("/api/vision/schat")).toBe(true);
    const route = lees("app/api/vision/schat/route.ts");
    const exports = [...route.matchAll(/^export\s+(?:async\s+)?(?:const|function)\s+(\w+)/gm)].map((m) => m[1]);
    expect(exports.sort()).toEqual(["POST", "dynamic", "runtime"]);
    expect(route).toContain("enforceRateLimit");
    expect(route).toContain("content-length");
    // de foto komt nooit in een log
    expect(route).not.toMatch(/console\.\w+\([^)]*foto/);
    expect(lees("lib/vision/schat-ai.ts")).not.toMatch(/console\.\w+\([^)]*foto/);
  });

  it("het model en de MediaPipe-bestanden staan er, en het scherm laadt ze van de eigen site", () => {
    for (const f of [
      "public/vision/efficientdet_lite0.tflite",
      "public/vision/LICENTIE.txt",
      "public/paskamer/ml/vision_bundle.mjs",
      "public/paskamer/ml/wasm/vision_wasm_internal.js",
      "public/paskamer/ml/wasm/vision_wasm_internal.wasm",
    ]) {
      expect(existsSync(join(ROOT, f)), f).toBe(true);
    }
    expect(statSync(join(ROOT, "public/vision/efficientdet_lite0.tflite")).size).toBeGreaterThan(4_000_000);
    const scherm = lees("components/vision/XrVision.tsx");
    expect(scherm).toContain('"/vision/efficientdet_lite0.tflite"');
    expect(scherm).toContain('"/paskamer/ml"');
    expect(scherm).not.toMatch(/https?:\/\/(cdn|storage\.googleapis|unpkg|jsdelivr)/);
    // met de grafische chip geeft het int8-model stil niets terug (27 dec gemeten): altijd de processor
    expect(scherm).toContain('delegate: "CPU"');
    expect(scherm).not.toContain('"GPU"');
  });

  it("onder de scanlijst staat de weg naar een klus, met een bestaande functie en het kanaal vision", () => {
    const scherm = lees("components/vision/XrVision.tsx");
    const links = [...scherm.matchAll(/href="\/klus-plaatsen\?functie=([a-z-]+)&via=([a-z]+)"/g)];
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const [, functie, via] of links) {
      expect(SHIFT_TEMPLATES.some((t) => t.key === functie), functie).toBe(true);
      expect(leesKanaal(via)).toBe("vision");
    }
    // elk voorwerp op de lijst krijgt vanzelf het precieze bedrag van de AI
    expect(scherm).toMatch(/schatPrecies\(id, g\.klasse\.naam, true\)/);
  });

  it("niemand linkt met <Link> naar /vision (dan start de herkenning niet)", () => {
    const fout: string[] = [];
    const loop = (dir: string) => {
      for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) {
          if (e.name !== "node_modules" && !e.name.startsWith(".")) loop(p);
        } else if (/\.tsx$/.test(e.name)) {
          const t = readFileSync(join(ROOT, p), "utf8");
          if (/<Link[^>]*href=\{?["'`]\/vision["'`/?#]/.test(t)) fout.push(p);
        }
      }
    };
    loop("app");
    loop("components");
    expect(fout).toEqual([]);
  });
});
