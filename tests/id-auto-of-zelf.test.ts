import { readFileSync } from "node:fs";
import { BASIS_LOCALES, LOCALES } from "@/lib/i18n/config";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SCAN_EXTRA } from "@/lib/i18n/scan-extra";
import { AUTH_DICTS } from "@/lib/i18n/auth";
import { WIE_TEKSTEN } from "@/lib/i18n/wie-ben-jij";

// 13 nov 2026, eigenaar: "of je kiest handmatig, of je laat het automatisch doen" (geen knop vooraf in de automatische stand)
// en "die handmatige upload moet je helemaal weghalen". Bewaakt de bron, de teksten in vijf talen.
// 17 dec 2026, eigenaar: toen de knop hélemaal weg was liepen mensen vast ("de camera scant niet"). De knop vooraf en de
// bestandskeuze blijven weg, maar als de camera het niet binnen een paar tellen vanzelf redt, komt de knop alsnog terug.
const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");
const scan = lees("components/app/IdScan.tsx");
const kaarten = lees("components/app/WieBenJijIdKaarten.tsx");
const form = lees("components/app/OnboardingForm.tsx");

describe("ID-scan: automatisch of zelf, zonder bestandskeuze", () => {
  // 15 dec 2026, eigenaar: "het zelf uploaden haal dat weg": alleen nog automatisch, geen keuze "Zelf de foto maken"
  it("er is alleen de automatische keuze; zelf de foto maken is weg", () => {
    for (const r of ["nl", "eu"]) {
      expect(kaarten).toContain(`onStart("${r}", "auto")`);
      expect(kaarten).not.toContain(`onStart("${r}", "zelf")`);
    }
    expect(kaarten).not.toContain("w.zelfTitel");
    expect(kaarten).not.toContain("w.autoEtiket");
    expect(form).toContain("onStart={(r, wz) => void startScan(r, wz)}");
    expect(form).toContain("wijze={wijze}");
  });

  it("in de automatische stand geen knop; in de stand zelf nooit vanzelf een foto", () => {
    expect(scan).toContain("{stand !== \"geen\" && zelf && (");
    expect(scan).toContain("const vanzelfAan = !zelf && kanVanzelfHier;");
    // de drie plekken waar de camera vanzelf afdrukt (selfie, gedraaide selfie, document)
    expect(scan).toContain("if (teller >= SELFIE_LIVE.goedeBeelden && !zelfRef.current) {");
    // de gedraaide selfie: pas na twee goede beelden achter elkaar (lib/kyc/gezicht/draai-meter.ts, 18 nov)
    expect(scan).toContain("if (fotoMag(stabiel) && !zelfRef.current) {");
    expect(scan).toContain('if (a === "goed" && groot && !zelfRef.current) {');
  });

  // 17 dec 2026: mensen liepen vast toen de knop helemaal weg was. De knop komt nu alsnog terug,
  // maar alleen als de camera het niet binnen een paar tellen (±4 s) vanzelf redt — geen knop vooraf.
  it("na een korte mislukte poging verschijnt alsnog de knop 'zelf de foto maken'", () => {
    expect(scan).toContain("setTraag(true)");
    expect(scan).toContain("id-zelf-wissel-traag");
    expect(scan).toContain("{stand === \"aan\" && vanzelfAan && traag && (");
    // en de noodweg blijft voor een toestel dat het helemaal niet vanzelf kan
    expect(scan).toContain("{stand === \"aan\" && !zelf && !kanVanzelfHier && (");
    expect(scan).toContain("onZelf={() => setWijzeNu(\"zelf\")}");
  });

  it("geen bestandskeuze en geen camera-app meer; zonder camera verder op de telefoon", () => {
    expect(scan).not.toContain('type="file"');
    expect(form).not.toContain('type="file"');
    expect(scan).not.toContain("cameraApp");
    expect(scan).not.toContain("toestemmingZonder");
    expect(scan).toContain("onTelefoon={kanTelefoon ? naarTelefoon : undefined}");
    expect(scan).toContain("onClick={() => setStap(terugNa)}");
  });

  it("de teksten staan in alle vijf de talen en beloven geen knop in de automatische stand", () => {
    // de vijf handgemaakte talen zijn er; een machinetaal heeft een ingang met het Engels (metMachineTalen)
    for (const l of BASIS_LOCALES) expect(Object.hasOwn(SCAN_EXTRA, l), l).toBe(true);
    expect(Object.keys(SCAN_EXTRA).sort()).toEqual([...LOCALES].sort());
    for (const [taal, x] of Object.entries(SCAN_EXTRA)) {
      for (const k of ["zelfWissel", "zelfWisselKnop", "autoKanNiet", "zelfModus"] as const) expect(x[k].length, `${taal} ${k}`).toBeGreaterThan(5);
    }
    expect(SCAN_EXTRA.nl.vanzelf).not.toMatch(/knop/);
    for (const [taal, d] of Object.entries(AUTH_DICTS)) expect(d.onb.scan.geenCamera, taal).not.toMatch(/camera-app|camera app|aplikacj|aplicați|застосунк/i);
    for (const [taal, w] of Object.entries(WIE_TEKSTEN)) {
      expect(w.id.zelfUitleg.length, taal).toBeGreaterThan(20);
      expect(w.id.zelfUitleg, taal).not.toMatch(/medewerker|staff member|pracownik|angajat|працівник/);
    }
  });
});
