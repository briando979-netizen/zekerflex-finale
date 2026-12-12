import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { CITIES } from "@/lib/seo-cities";
import { SECTORS, personeelNaam } from "@/lib/seo-sectors";
import { directVraag, wervenVraag } from "@/lib/seo-stad";
import { sectorStadPagina, sectorWerkStadPagina } from "@/lib/seo-stad-pagina";

// Zichtbaarheid 12 dec 2026 (Search Console, 28 dagen t/m 9 dec): hele zinnen zoals mensen ze aan Google en aan
// AI-assistenten stellen, staan op plek 3 tot 10 ("welke vacaturesites werken het beste om retailprofessionals te werven
// in nijmegen?", "waar vind ik banen in de detailhandel met directe indiensttreding in rotterdam?"). De stadspagina's
// beantwoorden die twee vormen nu ook, zonder een winnaar te noemen en zonder belofte over snelheid of aantallen.
// Daarnaast: de twee rekentools met de meeste vertoningen (btw-nummer-check 1.026, zzp-uurtarief 449) op plek 66 en 71.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");
const VERBODEN = /binnen \d+ (minuten|uur|werkdag)|gegarandeerd|garantie|altijd iemand|vandaag nog|direct aan de slag/i;

describe("de vraagvormen op de stadspagina's", () => {
  const stad = CITIES.find((c) => c.slug === "nijmegen") ?? CITIES[0]!;

  it("werven: vacaturesite, uitzendbureau en platform naast elkaar, zonder belofte", () => {
    const v = wervenVraag(stad, "retailpersoneel");
    expect(v.q).toBe(`Wat is de beste manier om retailpersoneel te werven in ${stad.name}?`);
    for (const woord of ["vacaturesite", "uitzendbureau", "platform zoals ZekerFlex", stad.name]) expect(v.a, woord).toContain(woord);
    expect(v.a).not.toMatch(VERBODEN);
    expect(wervenVraag(stad).q).toBe(`Wat is de beste manier om personeel te werven in ${stad.name}?`);
  });

  it("snel beginnen: waar de diensten staan, wat er eerst moet, en geen aantal beloofd", () => {
    const v = directVraag(stad, "winkelmedewerker");
    expect(v.q).toBe(`Waar vind ik werk als winkelmedewerker in ${stad.name} waar ik snel kan beginnen?`);
    expect(v.a).toContain("controleren we je identiteit");
    expect(v.a).toContain("een aantal beloven we niet");
    expect(v.a).not.toMatch(VERBODEN);
  });

  it("elke stadspagina per branche heeft de vraag, aan de goede kant", () => {
    for (const s of SECTORS) {
      const bedrijf = sectorStadPagina(s, stad).faq.map((f) => f.q);
      const werker = sectorWerkStadPagina(s, stad).faq.map((f) => f.q);
      expect(bedrijf, s.key).toContain(wervenVraag(stad, personeelNaam(s)).q);
      expect(werker, s.key).toContain(directVraag(stad, s.worker).q);
      expect(bedrijf, s.key).not.toContain(directVraag(stad, s.worker).q);
      expect(werker, s.key).not.toContain(wervenVraag(stad, personeelNaam(s)).q);
      expect(new Set(bedrijf).size, s.key).toBe(bedrijf.length);
      expect(new Set(werker).size, s.key).toBe(werker.length);
    }
    expect(lees("app/(marketing)/personeel-inhuren/[stad]/page.tsx")).toContain("wervenVraag(c),");
  });
});

describe("de rekentools", () => {
  it("btw-nummer-check: opzoeken op naam, btw-id tegenover omzetbelastingnummer, ongeldig nummer en wanneer je controleert", () => {
    const s = lees("app/(marketing)/rekentools/btw-nummer-check/page.tsx");
    for (const stuk of [
      "Kan ik een btw-nummer opzoeken op bedrijfsnaam?",
      "Wat is het verschil tussen een btw-id en een omzetbelastingnummer?",
      "Wat doe ik als een btw-nummer ongeldig is?",
      "Wanneer controleer je een btw-nummer?",
    ])
      expect(s, stuk).toContain(stuk);
  });

  it("zzp-uurtarief: de kop heet zoals mensen zoeken en verwijst naar het tarievenoverzicht, zonder bedragen te noemen", () => {
    const s = lees("app/(marketing)/rekentools/zzp-uurtarief-berekenen/page.tsx");
    expect(s).toMatch(/<h1[^>]*>\s*Zzp uurtarief berekenen\s*<\/h1>/);
    expect(s).toContain('href="/tarieven-overzicht"');
    const nieuw = s.slice(s.indexOf("Wat is een normaal uurtarief"), s.indexOf("Wat kost ZekerFlex mij"));
    expect(nieuw.length).toBeGreaterThan(200);
    expect(nieuw).not.toMatch(/€|\d+ ?%/);
  });
});
