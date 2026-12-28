import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCAN_EXTRA, type ScanVideoTekst } from "@/lib/i18n/scan-extra";
import { BASIS_LOCALES } from "@/lib/i18n/config";
import { BEWAAR_DAGEN } from "@/lib/kyc/video/regels";

// ---------------------------------------------------------------------------
// De uitleg bij de video-opname van de ID-controle (17 dec 2026) moet in alle vijf de talen van de werker staan: wat (beeld en
// geluid), waarom (fraude), wie (alleen de medewerkers die ID-controles beoordelen) en hoe lang (30/180/60 dagen), en de
// werker moet altijd een rood bolletje "Opname" zien. De getallen komen uit dezelfde regels als de code die opruimt.
// ---------------------------------------------------------------------------

const TALEN = ["nl", "en", "pl", "ro", "uk"] as const;
const VELDEN: (keyof ScanVideoTekst)[] = ["kop", "regel", "waarom", "wie", "hoeLang", "microfoon", "privacy", "label", "nogBezig"];

describe("de vijf talen van de werker", () => {
  it("zijn nog steeds nl, en, pl, ro en uk", () => {
    expect([...BASIS_LOCALES].sort()).toEqual([...TALEN].sort());
  });

  for (const taal of TALEN) {
    describe(taal, () => {
      const v = SCAN_EXTRA[taal].video;

      it("heeft alle velden, niet leeg", () => {
        for (const veld of VELDEN) expect(v[veld].trim().length, `${taal}.${veld}`).toBeGreaterThan(3);
      });

      it("noemt de bewaartermijnen: 30, 180 en 60 dagen", () => {
        for (const dagen of [BEWAAR_DAGEN.goedgekeurd, BEWAAR_DAGEN.afgewezen, BEWAAR_DAGEN.nietBeoordeeld]) expect(v.hoeLang, `${taal} ${dagen}`).toContain(String(dagen));
      });

      it("is echt in de eigen taal: geen kopie van het Nederlands of Engels", () => {
        if (taal !== "nl") for (const veld of VELDEN) expect(v[veld], `${taal}.${veld} gelijk aan nl`).not.toBe(SCAN_EXTRA.nl.video[veld]);
        if (taal !== "en") for (const veld of ["kop", "regel", "waarom", "wie", "hoeLang", "microfoon"] as const) expect(v[veld], `${taal}.${veld} gelijk aan en`).not.toBe(SCAN_EXTRA.en.video[veld]);
      });

      it("de uitleg bij de cameravraag zegt dat er ook een video met geluid wordt opgenomen", () => {
        // de oude tekst zei: 'alleen voor een foto van je document en een selfie'; dat klopt niet meer
        const u = SCAN_EXTRA[taal].toestemmingUitleg;
        expect(u.length).toBeGreaterThan(80);
        expect(u).not.toMatch(/alleen voor een foto|only use the camera for a photo|tylko do zdjęcia|doar pentru o fotografie|лише для фото/i);
        expect(u).toMatch(/video|wideo|відео/i);
      });

      it("de tekst met de uitleg is kort genoeg om te lezen: elke regel onder de 330 tekens", () => {
        for (const veld of VELDEN) expect(v[veld].length, `${taal}.${veld}`).toBeLessThan(330);
      });
    });
  }

  it("de Nederlandse tekst zegt de vier dingen die moeten: beeld en geluid, waarom, wie, hoe lang", () => {
    const v = SCAN_EXTRA.nl.video;
    expect(v.regel).toMatch(/video/i);
    expect(v.regel).toMatch(/geluid/i);
    expect(v.regel).toMatch(/rood bolletje/i);
    expect(v.waarom).toMatch(/fraude/i);
    expect(v.wie).toMatch(/alleen medewerkers/i);
    expect(v.hoeLang).toMatch(/automatisch verwijderd/i);
    expect(v.microfoon).toMatch(/ID-controle gewoon door/i);
  });

  it("de machinevertaalde talen vallen terug op de Engelse tekst (de tabel verwijst naar dezelfde uitleg)", () => {
    expect(SCAN_EXTRA.de.video).toBe(SCAN_EXTRA.en.video);
    expect(SCAN_EXTRA.fr.video).toBe(SCAN_EXTRA.en.video);
  });
});

describe("zichtbaar en eerlijk: de uitleg en het rode bolletje staan echt op het scherm", () => {
  const scan = readFileSync("components/app/IdScan.tsx", "utf8");
  const bolletje = readFileSync("components/app/OpnameBolletje.tsx", "utf8");

  it("de uitleg staat op de stap waar het document gekozen wordt (elke route komt daar langs) en bij de cameravraag", () => {
    expect(scan).toMatch(/stap === "soort"[\s\S]{0,1500}<VideoUitleg tekst=\{s\.extra\.video\} \/>/);
    expect(scan).toMatch(/s\.extra\.toestemmingUitleg\}<\/p>\s*\{videoAan && <VideoUitleg/);
  });

  it("het rode bolletje 'Opname' staat in de kop van de scan, bij elke stap", () => {
    expect(scan).toMatch(/<OpnameBolletje opnemend=\{opnemend\} tekst=\{s\.extra\.video\}/);
    expect(bolletje).toMatch(/if \(!opnemend\) return null/);
    expect(bolletje).toContain("{tekst.label}");
  });

  it("de opname begint pas bij de knop (kiesSoort), niet eerder, en de uitleg zegt wanneer", () => {
    // de definitie, de aanroep in kiesSoort en het hervatten na een nieuwe selfie of terug van de telefoon: verder nergens
    const aanroepen = [...scan.matchAll(/startOpname\(\)/g)].length;
    expect(aanroepen).toBe(3);
    expect(scan).toMatch(/else if \(!o\.loopt && \(stap === "voor" \|\| stap === "achter" \|\| stap === "selfie" \|\| stap === "beweging"\)\) startOpname\(\);/);
    expect(scan).toMatch(/function kiesSoort[\s\S]{0,600}startOpname\(\);/);
  });

  it("annuleren of weggaan gooit de opname weg; indienen stopt haar en verstuurt apart", () => {
    expect(scan).toMatch(/return \(\) => \{\s*gemount\.current = false;\s*opnemer\.current\?\.weggooien\(\);/);
    expect(scan).toMatch(/const videoInfo = beeindigOpname\(\);\s*const r = await onAfronden\(/);
  });
});
