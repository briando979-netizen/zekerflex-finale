import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { APP_PAGES } from "@/lib/dev/app-pages.generated";
import {
  BRON_KOP,
  GRATIS_MAAND_ZIN,
  NOWJOBS,
  NOWJOBS_STAND,
  STAND,
  TEMPER,
  YOUNGONES,
  alternatiefPagina,
  euro,
  paginaTekst,
  rekenvoorbeeld,
  staffelZin,
  type AlternatiefSleutel,
} from "@/lib/marketing/alternatief";
import { kantVanPad } from "@/lib/marketing/site-nav";
import { STANDAARD_KOLOMMEN } from "@/lib/ontwerp/menu";
import { BASE_FEE_PER_HOUR_CENTS, VOLUME_TIERS, tierRateCents } from "@/lib/pricing/tiers";

// De vergelijkingspagina's /temper-alternatief en /youngones-alternatief (30 nov 2026). Vergelijkende reclame mag alleen als ze
// objectief, controleerbaar, niet misleidend en niet kleinerend is: deze test bewaakt dat het bedrag van ZekerFlex uit
// lib/pricing/tiers.ts komt, dat de bronregel "Stand …, bron:" er is, dat er geen claims staan als "meer werkers" of "beste",
// en dat de pagina's overal zijn aangesloten (sitemap, voettekst, kant van de kopbalk, routelijst van de rondgang).

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");
const SLEUTELS: AlternatiefSleutel[] = ["temper", "youngones", "nowjobs"];
const PADEN: Record<AlternatiefSleutel, string> = { temper: "/temper-alternatief", youngones: "/youngones-alternatief", nowjobs: "/nowjobs-alternatief" };
const woorden = (t: string) => t.split(/\s+/).filter(Boolean).length;

// Geen claim dat ZekerFlex groter, beter of goedkoper is, en geen kleinerende woorden over de ander.
const CLAIMS = /meer (werkers|klanten|bedrijven|reviews|beoordelingen|opdrachtgevers|kandidaten)|goedkoopste|goedkoper|\bbeste\b|\bbeter dan\b|nummer 1|marktleider|grootste|populairste/i;
const KLEINEREND = /slecht|duurder|oneerlijk|misleid|\bnep\b|oplicht|schijnzelfstandig|boete|rechtszaak|uitspraak|probleem|gedoe|gevaarlijk/i;

describe("de pagina's bestaan en zijn dun", () => {
  it.each(SLEUTELS)("%s: een route met alleen de pagina en de metadata", (s) => {
    const bron = lees(`app/(marketing)/${PADEN[s].slice(1)}/page.tsx`);
    const exports = [...bron.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(?:const|function)\s+(\w+)/gm)].map((m) => m[1] ?? "");
    expect(exports.filter((e) => !/Page$/.test(e)).sort()).toEqual(["dynamic", "metadata"]);
    expect(exports).toHaveLength(3);
    expect(exports.some((e) => /Page$/.test(e))).toBe(true);
    expect(bron).toContain(`canonical(inhoud.pad`);
    expect(bron).toContain(`alternatiefPagina("${s}"`);
    expect(bron).toContain("EERSTE_MAAND_GRATIS_VLAG");
    expect(APP_PAGES.map((p) => p.route)).toContain(PADEN[s]);
  });

  it("sitemap en de kant van de kopbalk kennen beide pagina's (niet meer in de voettekst: de homepage-links zijn weg)", () => {
    const sitemap = lees("app/sitemap.ts");
    for (const s of SLEUTELS) {
      expect(sitemap).toContain(`entry("${PADEN[s]}"`);
      expect(kantVanPad(PADEN[s])).toBe("bedrijven");
    }
    // 25 dec 2026: geen kolom Platform meer (vier kolommen zoals bij Temper); geen enkele kolom over het maximum
    for (const k of STANDAARD_KOLOMMEN) expect(k.links.length, k.titel).toBeLessThanOrEqual(25);
  });

  it("de hosts van de bronnen staan op de basislijn van de gratis-bewaker, met een reden", () => {
    const basis = lees("tests/gratis-dekking.test.ts");
    for (const h of ["go.temper.works", "help.temper.works", "youngones.com", "faq.nl.opdrachtgever.youngones.com", "www.nowjobs.nl", "www.nowjobs.be"]) expect(basis, h).toContain(`"${h}"`);
  });

  it("de onderdelen: een h1, de tabel, het ldJson-blok en de bronregel", () => {
    const c = lees("components/marketing/AlternatiefPagina.tsx");
    expect(c.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(c).toContain("<table");
    expect(c).toContain('scope="col"');
    expect(c).toContain('scope="row"');
    expect(c).toContain("{p.bronKop}");
    expect(c).toContain("ldJson(");
    expect(c).not.toContain("JSON.stringify");
    expect(c).toContain('"@type": "FAQPage"');
    expect(c).toContain("breadcrumbJsonLd(");
    // geen logo's of merkbeelden van de ander
    expect(c).not.toMatch(/<Image|<img|next\/image/);
    // externe bronlinks met noopener
    expect(c).toContain('rel="noopener noreferrer"');
  });
});

describe("het bedrag van ZekerFlex komt uit lib/pricing/tiers.ts", () => {
  it("de lijst met teksten importeert de staffel en schrijft het bedrag niet zelf", () => {
    const bron = lees("lib/marketing/alternatief.ts");
    expect(bron).toContain('from "@/lib/pricing/tiers"');
    expect(bron).not.toMatch(/3[,.]50/);
    expect(bron).not.toMatch(/3[,.]25|3[,.]00|2[,.]75|2[,.]50/);
  });

  it.each(SLEUTELS)("%s: de tekst noemt het basisbedrag en elke trede van de staffel", (s) => {
    const t = paginaTekst(alternatiefPagina(s, { gratisMaand: false }));
    expect(t).toContain(`${euro(BASE_FEE_PER_HOUR_CENTS)} per gewerkt uur`);
    for (const tier of VOLUME_TIERS.slice(1)) expect(t).toContain(euro(tierRateCents(tier)));
    expect(staffelZin()).toContain("vanaf 2.000 uur");
  });

  it("het rekenvoorbeeld klopt: zelfde dienst, zelfde uurtarief, alleen de platformkosten verschillen", () => {
    const t = rekenvoorbeeld(TEMPER.platformCents);
    expect(t.uren * (t.uurtariefCents + BASE_FEE_PER_HOUR_CENTS)).toBe(t.zekerflexTotaalCents);
    expect(t.uren * (t.uurtariefCents + TEMPER.platformCents)).toBe(t.concurrentTotaalCents);
    expect(t.verschilCents).toBe(t.uren * (TEMPER.platformCents - BASE_FEE_PER_HOUR_CENTS));
    expect(t.verschilPerUurCents).toBe(TEMPER.platformCents - BASE_FEE_PER_HOUR_CENTS);
    const y = rekenvoorbeeld(YOUNGONES.platformCents);
    expect(y.verschilCents).toBe(y.uren * (YOUNGONES.platformCents - BASE_FEE_PER_HOUR_CENTS));
  });
});

describe("de gegevens van de concurrenten, met de bron en de stand", () => {
  it("de bedragen zijn minimumtarief plus platformkosten, zoals de pagina's van de concurrenten zelf optellen", () => {
    expect(TEMPER).toMatchObject({ platformCents: 490, minUurCents: 1600, vanafCents: 2090 });
    expect(YOUNGONES).toMatchObject({ platformCents: 475, minUurCents: 1620, vanafCents: 2095 });
    expect(TEMPER.minUurCents + TEMPER.platformCents).toBe(TEMPER.vanafCents);
    expect(YOUNGONES.minUurCents + YOUNGONES.platformCents).toBe(YOUNGONES.vanafCents);
  });

  it("onder de tabel staat 'Stand …, bron:' met de links naar hun eigen pagina's", () => {
    expect(STAND).toBe("30 november 2026");
    expect(BRON_KOP).toBe(`Stand ${STAND}, bron:`);
    const toegestaan: Record<AlternatiefSleutel, RegExp> = {
      temper: /^https:\/\/(go|help)\.temper\.works\//,
      youngones: /^https:\/\/(youngones\.com|faq\.nl\.opdrachtgever\.youngones\.com)\//,
      nowjobs: /^https:\/\/www\.nowjobs\.(nl|be)\//,
    };
    for (const s of SLEUTELS) {
      const p = alternatiefPagina(s, { gratisMaand: false });
      // Temper en YoungOnes zijn op STAND nagelopen, Nowjobs later: elke pagina noemt haar eigen dag
      expect(p.stand).toBe(s === "nowjobs" ? NOWJOBS_STAND : STAND);
      expect(p.bronKop).toBe(s === "nowjobs" ? `Stand ${NOWJOBS_STAND}, bron:` : BRON_KOP);
      expect(p.bronnen.length).toBeGreaterThanOrEqual(4);
      for (const b of p.bronnen) {
        expect(b.href, b.label).toMatch(toegestaan[s]);
        expect(b.label.length).toBeGreaterThan(5);
      }
      expect(new Set(p.bronnen.map((b) => b.href)).size).toBe(p.bronnen.length);
      // wat niet openbaar is, staat er niet verzonnen: de tabel noemt de bronnen als geheel, en de FAQ zegt waar de gegevens vandaan komen
      expect(p.faq.some((f) => f.a.includes(`bekeken op ${p.stand}`))).toBe(true);
    }
  });

  it("het uurtarief voor uitzendklussen van YoungOnes staat er als niet openbaar, niet als bedrag", () => {
    const p = alternatiefPagina("youngones", { gratisMaand: false });
    const rij = p.tabel.find((r) => r.kop === "Freelance en uitzend");
    expect(rij?.concurrent).toContain("staat niet openbaar");
    expect(p.faq.map((f) => f.a).join(" ")).toContain("Wat niet openbaar is");
  });

  it("de ID-controle van YoungOnes en de app-talen van beide staan als 'niet vermeld', niet geraden", () => {
    const y = alternatiefPagina("youngones", { gratisMaand: false });
    expect(y.tabel.find((r) => r.kop === "ID-controle")?.concurrent).toContain("niet openbaar");
    for (const s of SLEUTELS) {
      expect(alternatiefPagina(s, { gratisMaand: false }).tabel.find((r) => r.kop === "Talen")?.concurrent).toContain("staat niet op de pagina's die we bekeken");
    }
  });
});

describe("eerlijk en neutraal", () => {
  it.each(SLEUTELS)("%s: geen claims als 'meer werkers', 'goedkoopste' of 'beste', en geen kleinerende woorden", (s) => {
    for (const gratisMaand of [false, true]) {
      const t = paginaTekst(alternatiefPagina(s, { gratisMaand }));
      expect(t.match(CLAIMS)?.[0] ?? null, "claim").toBeNull();
      expect(t.match(KLEINEREND)?.[0] ?? null, "kleinerend").toBeNull();
    }
    // en ook niet in de componenten en de routes zelf
    for (const f of ["components/marketing/AlternatiefPagina.tsx", `app/(marketing)/${PADEN[s].slice(1)}/page.tsx`]) {
      expect(lees(f).match(CLAIMS)?.[0] ?? null, f).toBeNull();
    }
  });

  it.each(SLEUTELS)("%s: ZekerFlex zegt dat het nieuw is, dat er geen verzekering is en waar de ander beter bij past", (s) => {
    const p = alternatiefPagina(s, { gratisMaand: false });
    const t = paginaTekst(p);
    expect(t).toContain("nog geen reviews");
    expect(t).toMatch(/ZekerFlex is (een )?nieuw/);
    expect(t).toContain("kleiner netwerk");
    expect(p.tabel.find((r) => r.kop === "Verzekering van de werker")?.zekerflex).toContain("Niet inbegrepen");
    expect(p.concurrentKop).toBe(`Voor wie past ${p.naam} beter`);
    expect(p.concurrentPast.length).toBeGreaterThanOrEqual(3);
    expect(p.concurrentPast.join(" ")).toContain("verzekering");
  });

  it("geen logo's of merkopmaak: de namen staan alleen als gewone tekst", () => {
    for (const f of ["components/marketing/AlternatiefPagina.tsx", "lib/marketing/alternatief.ts"]) {
      expect(lees(f), f).not.toMatch(/\.(svg|png|jpe?g|webp)["'`]/);
    }
  });

  it("de gratis eerste maand staat er alleen met de vlag aan, in de woorden van /klus-plaatsen", () => {
    for (const s of SLEUTELS) {
      expect(paginaTekst(alternatiefPagina(s, { gratisMaand: false }))).not.toMatch(/eerste maand/i);
      const met = paginaTekst(alternatiefPagina(s, { gratisMaand: true }));
      expect(met).toContain(GRATIS_MAAND_ZIN);
    }
    expect(lees("app/(marketing)/klus-plaatsen/page.tsx")).toContain(GRATIS_MAAND_ZIN);
  });

  it("ZekerFlex noemt het uitzendbureau als werkgever en zichzelf geen uitzendbureau", () => {
    for (const s of SLEUTELS) {
      const t = paginaTekst(alternatiefPagina(s, { gratisMaand: false }));
      expect(t).toContain("ZekerFlex is zelf geen uitzendbureau");
      expect(t).toContain("zelf de werkgever");
    }
  });
});

describe("de inhoud van de pagina's", () => {
  it.each(SLEUTELS)("%s: titel, beschrijving, kop, tabel, vragen en lengte", (s) => {
    const p = alternatiefPagina(s, { gratisMaand: true });
    // de layout zet " · ZekerFlex" erachter: samen hooguit 60 tekens
    expect(p.titel.length + " · ZekerFlex".length).toBeLessThanOrEqual(60);
    expect(p.titel.toLowerCase()).toContain(`${p.naam.toLowerCase()} alternatief`);
    expect(p.beschrijving.length).toBeGreaterThanOrEqual(120);
    expect(p.beschrijving.length).toBeLessThanOrEqual(160);
    expect(p.h1).toBe(`Een alternatief voor ${p.naam}`);
    expect(p.pad).toBe(PADEN[s]);
    // de tabel: de zes dingen die de zoeker wil weten, plus de verzekering en de beoordelingen
    const koppen = p.tabel.map((r) => r.kop);
    for (const k of ["Platformkosten per gewerkt uur", "Wie kiest de werker?", "Verzekering van de werker", "ID-controle", "Talen", "Betaling aan werkers"]) expect(koppen, k).toContain(k);
    expect(koppen.some((k) => /freelance|werkwijze/i.test(k))).toBe(true);
    for (const r of p.tabel) {
      expect(r.zekerflex.length, r.kop).toBeGreaterThan(10);
      expect(r.concurrent.length, r.kop).toBeGreaterThan(10);
    }
    expect(p.faq.length).toBeGreaterThanOrEqual(6);
    expect(p.faq.length).toBeLessThanOrEqual(8);
    expect(p.stappen.length).toBeGreaterThanOrEqual(4);
    expect(p.zekerflexPast.length).toBeGreaterThanOrEqual(5);
    // ± 1200 tot 1600 woorden
    const n = woorden(paginaTekst(p));
    expect(n).toBeGreaterThanOrEqual(1200);
    expect(n).toBeLessThanOrEqual(1700);
  });

  it("de twee pagina's zijn geen kopie van elkaar: kop, intro en vragen verschillen", () => {
    const a = alternatiefPagina("temper", { gratisMaand: false });
    const b = alternatiefPagina("youngones", { gratisMaand: false });
    expect(a.intro).not.toBe(b.intro);
    expect(a.faq.map((f) => f.q)).not.toEqual(b.faq.map((f) => f.q));
    expect(a.andere.pad).toBe(b.pad);
    expect(b.andere.pad).toBe(a.pad);
  });
});

describe("de vergelijking met Nowjobs (29 dec 2026)", () => {
  const p = alternatiefPagina("nowjobs", { gratisMaand: false });
  const t = paginaTekst(p);

  it("geen verzonnen bedrag per uur: de omrekenfactor is niet openbaar, dus geen rekenvoorbeeld", () => {
    expect(p.voorbeeld).toBeUndefined();
    expect(p.voorbeeldTekst).toContain("niet eerlijk maken");
    expect(p.tabel.find((r) => r.kop === "Platformkosten per gewerkt uur")?.concurrent).toContain("staat niet op de pagina's die we bekeken");
    // over Nowjobs staat geen enkel eurobedrag: alleen bedragen van ZekerFlex
    for (const r of p.tabel) expect(r.concurrent, r.kop).not.toMatch(/€/);
  });

  it("afzeggen en zelf in dienst nemen staan er aan beide kanten, met de getallen uit hun voorwaarden", () => {
    expect(NOWJOBS).toMatchObject({ annuleerDagen: 4, overnameProcent: 20, overnameUren: 1040 });
    const afzeggen = p.tabel.find((r) => r.kop === "Afzeggen");
    expect(afzeggen?.concurrent).toContain("minder dan 4 dagen");
    expect(afzeggen?.zekerflex).toContain("Bij uitzendwerk rekent ZekerFlex geen afzegvergoeding");
    const indienst = p.tabel.find((r) => r.kop === "Werker zelf in dienst nemen");
    expect(indienst?.concurrent).toContain("20% van het tarief van die uitzendkracht maal 1.040 uur");
    // en eerlijk over de eigen vergoeding buiten het platform om (zelfde bedrag als /voorwaarden)
    expect(indienst?.zekerflex).toContain("€ 3.000");
    expect(lees("app/(marketing)/voorwaarden/page.tsx")).toContain("vergoeding van € 3.000");
  });

  it("België: ZekerFlex alleen in Vlaanderen, met het bedrijf als werkgever", () => {
    const be = p.tabel.find((r) => r.kop === "België");
    expect(be?.zekerflex).toContain("Brussel en Wallonië nog niet");
    expect(be?.zekerflex).toContain("zelf de werkgever");
    expect(t).not.toMatch(/Google Play/);
  });

  it("de route, de sitemap, de kopbalk en llms.txt kennen de pagina", () => {
    expect(lees("app/llms.txt/route.ts")).toContain("/nowjobs-alternatief");
    expect(kantVanPad("/nowjobs-alternatief")).toBe("bedrijven");
  });
});
