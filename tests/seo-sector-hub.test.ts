import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SECTORS, inhurenHubKop, type Sector } from "@/lib/seo-sectors";
import { sectorHubBeschrijving, sectorHubMetadata } from "@/lib/seo-sector-meta";
import {
  FEE,
  GRATIS_MAAND_ZIN,
  HUB_PRIJS,
  VERGELIJKING,
  VERGELIJK_PAD,
  aantalWoorden,
  hubFaq,
  hubKoppen,
  hubKosten,
  hubStappen,
  hubTeksten,
  hubWaarom,
} from "@/lib/seo-sector-hub";
import { BASE_FEE_PER_HOUR_CENTS, VOLUME_TIERS, monthlyPlatformFeeCents, tierRateCents } from "@/lib/pricing/tiers";
import { SHIFT_TEMPLATES } from "@/lib/shifts/catalogus";
import { vraagBySlug } from "@/lib/seo-vragen";
import { BESCHRIJVING_MAX, TITEL_MAX } from "@/lib/seo-tekst";

// Het overzicht voor bedrijven per branche (30 nov 2026): per functie uitleg, zo werkt het, wat het kost, een vergelijking, waarom
// ZekerFlex en veelgestelde vragen. Eerlijk (geen uitzendopslag, geen aantallen, geen belofte over snelheid) en met de
// platformkosten uit lib/pricing/tiers.ts, nooit overgetypt. De pagina's zelf: components/marketing/SectorLanding.tsx (SectorHub).

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").split("\r\n").join("\n");
const sector = (k: string): Sector => SECTORS.find((s) => s.key === k)!;
const euroTekst = (cents: number) => `€ ${(cents / 100).toFixed(2).replace(".", ",")}`;
const titelVan = (s: Sector) => (sectorHubMetadata(s).title as { absolute: string }).absolute;

describe("elke branche heeft functies met uitleg", () => {
  it.each(SECTORS.map((s) => [s.key, s] as const))("%s: 4 tot 7 functies, elk met 2 tot 4 zinnen", (_k, s) => {
    const rollen = s.rollen ?? [];
    expect(rollen.length).toBeGreaterThanOrEqual(4);
    expect(rollen.length).toBeLessThanOrEqual(7);
    expect(new Set(rollen.map((r) => r.titel)).size).toBe(rollen.length);
    for (const r of rollen) {
      expect(r.titel.length, r.titel).toBeGreaterThan(3);
      const zinnen = r.tekst.split(/(?<=[.!?])\s+(?=[A-Z0-9(])/).filter(Boolean);
      expect(zinnen.length, r.titel).toBeGreaterThanOrEqual(2);
      expect(zinnen.length, r.titel).toBeLessThanOrEqual(4);
      expect(aantalWoorden(r.tekst), r.titel).toBeGreaterThanOrEqual(40);
    }
    // de kop boven de functies is een vraag zoals bedrijven zoeken
    expect(hubKoppen(s).rollen.titel).toMatch(/^Welke .+ kun je inhuren\?$/);
  });

  it("de functies staan als h2 met een h3 per functie in SectorHub", () => {
    const bron = lees("components/marketing/SectorLanding.tsx");
    const hub = bron.slice(bron.indexOf("// ---- hub page"), bron.indexOf("// ---- city page"));
    expect(hub).toContain("k.rollen.titel");
    expect(hub).toMatch(/s\.rollen\.map\(\(r\) => \([\s\S]*<h3[^>]*>\{r\.titel\}<\/h3>/);
    // alle blokken staan op de pagina
    for (const wat of ["hubKosten(s)", "<HubVergelijking />", "hubStappen()", "hubWaarom()", "hubFaq(s)", "<BedrijfsVragen branche={s.key} />", "CITIES.map", "Andere sectoren", "<CtaBand"]) {
      expect(hub, wat).toContain(wat);
    }
  });
});

describe("de veelgestelde vragen", () => {
  it.each(SECTORS.map((s) => [s.key, s] as const))("%s: minstens 9 vragen, elk met een eigen vraag en een antwoord", (_k, s) => {
    const faq = hubFaq(s);
    expect(faq.length).toBeGreaterThanOrEqual(9);
    expect(new Set(faq.map((f) => f.q)).size).toBe(faq.length);
    for (const f of faq) {
      expect(f.q.endsWith("?"), f.q).toBe(true);
      expect(f.a.length, f.q).toBeGreaterThan(40);
    }
  });

  it("dekt de onderwerpen die een bedrijf wil weten", () => {
    const vragen = hubFaq(sector("horeca")).map((f) => f.q.toLowerCase()).join(" | ");
    for (const wat of ["snel", "kost", "last minute", "uitzendbureau", "schijnzelfstandigheid", "annuleren", "controleert", "oud", "opnieuw vragen", "betaal", "studenten"]) {
      expect(vragen, wat).toContain(wat);
    }
  });

  it("de antwoorden volgen het product: annuleertermijnen, 50%, 18 jaar, favorieten, betaaltermijnen", () => {
    const a = (s: string) => hubFaq(sector("horeca")).find((f) => f.q.includes(s))!.a;
    expect(a("annuleren")).toContain("24 uur, 2 dagen, 3 dagen of 1 week");
    expect(a("annuleren")).toContain("50%");
    expect(a("Hoe oud")).toContain("18 jaar");
    expect(a("opnieuw vragen")).toContain("favorieten");
    expect(a("Hoe betaal")).toContain("30 dagen");
    expect(a("Hoe betaal")).toContain("14 dagen");
    expect(a("zzp'er inhuren")).toContain("Wet DBA");
    expect(a("zzp'er inhuren")).toContain("geen juridisch advies");
  });
});

describe("de prijs komt uit lib/pricing/tiers.ts", () => {
  it("de platformkosten staan nergens overgetypt", () => {
    expect(FEE).toBe(euroTekst(BASE_FEE_PER_HOUR_CENTS));
    for (const f of ["lib/seo-sector-hub.ts", "lib/seo-sector-meta.ts"]) expect(lees(f), f).not.toMatch(/3,50|3\.50/);
    const bron = lees("components/marketing/SectorLanding.tsx");
    const hub = bron.slice(bron.indexOf("// ---- hub page"), bron.indexOf("// ---- city page"));
    expect(hub).not.toMatch(/3,50|3\.50/);
    expect(lees("lib/seo-sectors.ts")).not.toMatch(/3,50|3\.50/);
  });

  it("de intro, de vraag over de kosten en de beschrijving noemen het bedrag uit de staffel", () => {
    expect(HUB_PRIJS).toContain(`${FEE} per gewerkt uur`);
    for (const s of SECTORS) {
      const kosten = hubFaq(s).find((f) => f.q === "Wat kost het?")!.a;
      expect(kosten, s.key).toContain(`${FEE} platformkosten per gewerkt uur`);
      expect(kosten, s.key).toContain("exclusief btw");
      expect(sectorHubBeschrijving(s), s.key).toContain(`${FEE} per gewerkt uur`);
    }
    // de korting bij veel uren komt uit de staffel
    const [, eerste] = VOLUME_TIERS;
    expect(hubFaq(sector("horeca")).find((f) => f.q === "Wat kost het?")!.a).toContain(`${eerste!.fromHours.toLocaleString("nl-NL")} uur per maand ${euroTekst(tierRateCents(eerste!))}`);
  });

  it("het rekenvoorbeeld rekent met het richttarief uit de catalogus en de platformkosten uit de staffel", () => {
    for (const s of SECTORS) {
      const v = s.voorbeeld!;
      const sjabloon = SHIFT_TEMPLATES.find((t) => t.key === v.sjabloon);
      expect(sjabloon, s.key).toBeDefined();
      expect(v.krachten, s.key).toBeGreaterThanOrEqual(1);
      expect(v.uren, s.key).toBeGreaterThanOrEqual(1);
      const uren = v.krachten * v.uren;
      const loon = uren * sjabloon!.hourlyRateCents;
      const fee = monthlyPlatformFeeCents(uren);
      const kosten = hubKosten(s)!;
      const bedragen = kosten.regels.map((r) => r.bedrag);
      expect(bedragen, s.key).toContain(euroTekst(sjabloon!.hourlyRateCents));
      expect(bedragen, s.key).toContain(euroTekst(loon));
      expect(bedragen, s.key).toContain(euroTekst(fee));
      expect(kosten.regels[kosten.regels.length - 1], s.key).toEqual({ label: "Totaal, exclusief btw", bedrag: euroTekst(loon + fee), totaal: true });
      // de gratis eerste maand: zelfde zin als op /klus-plaatsen, met het totaal zonder platformkosten
      expect(kosten.noten.join(" "), s.key).toContain(GRATIS_MAAND_ZIN);
      expect(kosten.noten.join(" "), s.key).toContain(`totaal in dit voorbeeld ${euroTekst(loon)}`);
    }
    // een bekend geval: 2 krachten × 6 uur bediening
    const horeca = hubKosten(sector("horeca"))!;
    const uur = SHIFT_TEMPLATES.find((t) => t.key === "horeca")!.hourlyRateCents;
    expect(horeca.regels.map((r) => r.bedrag)).toContain(euroTekst(12 * (uur + BASE_FEE_PER_HOUR_CENTS)));
  });

  it("de gratis eerste maand staat er in dezelfde woorden als op /klus-plaatsen", () => {
    expect(GRATIS_MAAND_ZIN).toBe("Je eerste maand betaal je geen platformkosten, vanaf je eerste dienst.");
    expect(lees("app/(marketing)/klus-plaatsen/page.tsx")).toContain(GRATIS_MAAND_ZIN);
  });
});

describe("eerlijk", () => {
  const alles = (s: Sector) => hubTeksten(s).join("\n");

  it.each(SECTORS.map((s) => [s.key, s] as const))("%s: geen uitzendopslag, geen aantallen of klanten, geen belofte over snelheid", (_k, s) => {
    const tekst = alles(s);
    // de uitzendopslag is niet openbaar en over de prijzen van anderen zeggen we niets
    expect(tekst).not.toMatch(/uitzendopslag|opslag van|30.{1,3}50 ?%|marge van \d|marge: \d/i);
    expect(tekst).not.toMatch(/Temper|YoungOnes|YoungCapital|Randstad|Tempo-Team/i);
    // geen aantallen werkers of klanten, geen getuigenissen
    expect(tekst).not.toMatch(/duizend|honderden|\d+ (werkers|bedrijven|klanten)|tevreden klanten|testimonial|sterren/i);
    // geen belofte over snelheid (tests/seo-tekst.test.ts)
    expect(tekst).not.toMatch(/dezelfde dag|binnen uren|binnen een uur|binnen 24 uur|snel uitbetaald|word snel|direct iemand/i);
    // ZekerFlex is zelf geen uitzendbureau en geen werkgever (tests/uitzend-openbaar-eerlijk.test.ts)
    expect(tekst).not.toMatch(/ZekerFlex[- ]uitzendbureau|ons uitzendbureau|ZekerFlex (is|wordt) (dan )?(je|de|hun|jouw) (formele )?werkgever/i);
  });

  it("de vergelijking is neutraal: zes onderwerpen, drie kolommen, geen tarieven van anderen", () => {
    expect(VERGELIJKING.kolommen).toHaveLength(4);
    for (const r of VERGELIJKING.rijen) expect(r, r[0]).toHaveLength(4);
    const onderwerpen = VERGELIJKING.rijen.map((r) => r[0]);
    for (const wat of ["Hoe snel?", "Wie kiest de kracht?", "Kosten", "Administratie", "Flexibiliteit"]) expect(onderwerpen).toContain(wat);
    expect(VERGELIJKING.noot).toContain("ZekerFlex is zelf geen uitzendbureau");
    expect(vraagBySlug(VERGELIJK_PAD.split("/").pop() ?? "")).toBeDefined();
  });

  it("zo werkt het: vier stappen, en waarom ZekerFlex: alleen wat de app doet", () => {
    expect(hubStappen().map((s) => s.titel)).toEqual(["Plaats je klus", "Werkers in de buurt reageren", "Jij kiest wie je inroostert", "Inchecken, uren goedkeuren, factuur"]);
    const waarom = hubWaarom().map(([t]) => t);
    for (const wat of ["gecontroleerd ID", "QR-code", "één omgeving", "20 talen"]) expect(waarom.join(" | "), wat).toContain(wat);
  });
});

describe("de teksten voor Google", () => {
  it.each(SECTORS.map((s) => [s.key, s] as const))("%s: titel hooguit 60 tekens, beschrijving 120 tot 155 tekens met de zoekterm", (_k, s) => {
    const m = sectorHubMetadata(s);
    const titel = titelVan(s);
    expect(titel.length, titel).toBeLessThanOrEqual(TITEL_MAX);
    expect(titel, titel).toContain(inhurenHubKop(s));
    const beschrijving = String(m.description);
    expect(beschrijving.length, beschrijving).toBeGreaterThanOrEqual(120);
    expect(beschrijving.length, beschrijving).toBeLessThanOrEqual(BESCHRIJVING_MAX);
    expect(beschrijving.toLowerCase(), beschrijving).toContain(inhurenHubKop(s).toLowerCase());
    expect(beschrijving, beschrijving).toContain("last minute");
    expect(beschrijving, beschrijving).toContain("flexkrachten");
    expect(beschrijving.endsWith("."), beschrijving).toBe(true);
  });

  it("horeca: de titel noemt flexkrachten, de zoekwoorden de zinnen die bedrijven intikken", () => {
    expect(titelVan(sector("horeca"))).toBe("Horeca personeel inhuren — flexkrachten | ZekerFlex");
    // een lange kop (schoonmaak) blijft zoals hij was: alleen de kop met het merk
    expect(titelVan(sector("schoonmaak"))).toBe("Schoonmakers en schoonmaakpersoneel inhuren | ZekerFlex");
    const sleutels = (sectorHubMetadata(sector("horeca")).keywords ?? []) as string[];
    for (const w of ["horeca personeel inhuren", "zzp'er inhuren horeca", "horeca flexkrachten inhuren", "horeca personeel last minute"]) expect(sleutels).toContain(w);
  });
});

describe("de pagina is rijk genoeg", () => {
  it("de horecapagina heeft minstens 1800 woorden echte tekst, zonder de lijst met steden", () => {
    // de lijst met 21 steden (± 250 woorden), de links onder de vragen en de knoppen komen daar nog bovenop
    expect(aantalWoorden(hubTeksten(sector("horeca")).join(" "))).toBeGreaterThanOrEqual(1800);
  });

  it.each(SECTORS.map((s) => [s.key, s] as const))("%s: minstens 1500 woorden eigen tekst", (_k, s) => {
    expect(aantalWoorden(hubTeksten(s).join(" "))).toBeGreaterThanOrEqual(1500);
  });
});
