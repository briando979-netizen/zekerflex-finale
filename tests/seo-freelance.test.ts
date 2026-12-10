import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CITIES } from "@/lib/seo-cities";
import { SECTORS } from "@/lib/seo-sectors";
import { gelijkenis, woorden } from "@/lib/seo-stad";
import { BESCHRIJVING_MAX, TITEL_MAX } from "@/lib/seo-tekst";
import { BASE_FEE_PER_HOUR_CENTS } from "@/lib/pricing/tiers";
import { sectorMinimumCents } from "@/lib/zzp/tariefgrens";
import { sectorCityMetadata, sectorHubMetadata, sectorWorkerCityMetadata, sectorWorkerHubMetadata } from "@/lib/seo-sector-meta";
import { bijbaanHubMetadata, bijbaanStadMetadata } from "@/lib/seo-bijbaan";
import { FUNCTIES, functieMetadata, werkenAlsHubMetadata } from "@/lib/seo-functies";
import { BEDRIJFS_VRAGEN, vraagMetadata, vragenHubMetadata } from "@/lib/seo-vragen";
import { whitepaperBySlug } from "@/lib/kennis/whitepapers";
import { rondgangRoutes } from "@/lib/ops/rondgang";
import {
  FREELANCE_BRANCHES,
  bedrag,
  branchePad,
  freelanceBranche,
  freelanceBrancheMetadata,
  freelanceBrancheTekst,
  freelanceHub,
  freelanceHubMetadata,
  freelanceHubTekst,
  freelanceStad,
  freelanceStadMetadata,
  freelanceStadTekst,
  minimumVoor,
  type FreelanceStand,
  type MinimumStand,
} from "@/lib/seo-freelance";
import { freelancerInhuren, freelancerInhurenMetadata, freelancerInhurenTekst } from "@/lib/seo-freelancer-inhuren";

// Bewaker freelance werk (10 dec 2026, lib/seo-freelance.ts en lib/seo-freelancer-inhuren.ts): de nieuwe pagina's staan in de
// sitemap, elke titel en canonical is uniek op de site, de branche- en stadspagina's lijken niet op elkaar, en nergens staat
// een belofte die niet klopt (geen bank, voorschot, betaalpas of verzekering via ZekerFlex, geen garantie, nooit de
// tariefgrens van 38 euro, geen "nr. 1", geen concurrent). Werkers en bedrijven krijgen elk hun eigen tekst.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");
/** De code zonder commentaar: een toelichting mag zeggen wat er niet mag (zoals tests/verzekering-eerlijk.test.ts). */
const code = (f: string) =>
  lees(f)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((l) => !/^\s*\/\//.test(l))
    .join("\n");
const titelVan = (m: { title?: unknown }) => (m.title as { absolute: string }).absolute;
const canonicalVan = (m: { alternates?: unknown }) => String((m.alternates as { canonical: string }).canonical);

const DAG = "2026-12-10";
const STANDEN: MinimumStand[] = [{ soort: "sector", dag: DAG, basisCents: 1620 }, { soort: "basis", dag: DAG, basisCents: 1620 }, { soort: "onbekend" }];
const WERKER_STANDEN: FreelanceStand[] = STANDEN.flatMap((minimum) => [
  { minimum, bonus: true },
  { minimum, bonus: false },
]);

const BRANCHE_PAGINAS = "app/(marketing)/freelance-werk/[stad]/page.tsx";

/** Alle tekst die een bezoeker van de nieuwe en herschreven pagina's kan lezen, in elke stand van de schakelaars. */
function alleTeksten(): { waar: string; tekst: string }[] {
  const uit: { waar: string; tekst: string }[] = [];
  for (const stand of WERKER_STANDEN) {
    uit.push({ waar: `overzicht ${stand.minimum.soort}`, tekst: freelanceHubTekst(freelanceHub(stand)) });
    for (const b of FREELANCE_BRANCHES) uit.push({ waar: `${b.slug} ${stand.minimum.soort}`, tekst: freelanceBrancheTekst(freelanceBranche(b, stand)) });
  }
  for (const c of CITIES) uit.push({ waar: c.slug, tekst: freelanceStadTekst(freelanceStad(c), c) });
  for (const minimum of STANDEN) {
    for (const gratisMaand of [true, false]) uit.push({ waar: `inhuren ${minimum.soort}`, tekst: freelancerInhurenTekst(freelancerInhuren({ minimum, gratisMaand })) });
  }
  return uit;
}

const zinnen = (t: string): string[] => t.split(/(?<=[.!?])\s+|\n/).filter(Boolean);

describe("freelance: adressen en sitemap", () => {
  it("de branches botsen niet met een stad en horen bij een branche uit lib/seo-sectors.ts", () => {
    const steden = new Set(CITIES.map((c) => c.slug));
    const slugs = FREELANCE_BRANCHES.map((b) => b.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const b of FREELANCE_BRANCHES) {
      expect(steden.has(b.slug), b.slug).toBe(false);
      expect(SECTORS.some((s) => s.key === b.sector), b.slug).toBe(true);
    }
    // de grens: kantoor, auto en kinderopvang bewust zonder freelancepagina (zie het commentaar bij FREELANCE_BRANCHES)
    expect(FREELANCE_BRANCHES.map((b) => b.sector)).not.toContain("kinderopvang");
  });

  it("de sitemap, de statische paden en de nachtelijke rondgang kennen de nieuwe pagina's", () => {
    const sitemap = lees("app/sitemap.ts");
    expect(sitemap).toContain('entry("/freelancer-inhuren"');
    expect(sitemap).toContain("...FREELANCE_BRANCHES.map((b) => entry(branchePad(b)");
    expect(lees(BRANCHE_PAGINAS)).toContain("...FREELANCE_BRANCHES.map((b) => ({ stad: b.slug }))");
    const ronde = rondgangRoutes(new Date("2026-12-10T12:00:00Z"));
    for (const b of FREELANCE_BRANCHES) expect(ronde, b.slug).toContain(branchePad(b));
  });

  it("interne links: overzicht → branche → stad, de werkerpagina's en de bedrijvenkant", () => {
    expect(lees("app/(marketing)/freelance-werk/page.tsx")).toContain("href={branchePad(b)}");
    expect(lees(BRANCHE_PAGINAS)).toContain("href={branchePad(b)}");
    expect(lees("components/marketing/PerBrancheEnStad.tsx")).toContain('{ href: "/freelancer-inhuren", label: "Freelancer of zzp\'er inhuren" }');
    expect(lees("components/marketing/SectorLanding.tsx")).toContain("href={branchePad(freelance)}");
    expect(lees("app/(marketing)/personeel-inhuren/page.tsx")).toContain('href="/freelancer-inhuren"');
    expect(lees("lib/ontwerp/menu.ts")).toContain('{ href: "/freelancer-inhuren", label: vt("Freelancer of zzp\'er inhuren") }');
    for (const b of FREELANCE_BRANCHES) {
      const p = freelanceBranche(b, WERKER_STANDEN[0]!);
      const steden = p.rijen[0]?.links ?? [];
      expect(steden.length, b.slug).toBeGreaterThan(5);
      for (const l of steden.slice(0, -1)) expect(l.href, b.slug).toMatch(/^\/[a-z-]+-vacatures\/[a-z-]+$/);
    }
    // het overzicht linkt niet naar de verborgen lijst /klussen (vlag publiek-alleen-flexwerk)
    expect(lees("app/(marketing)/freelance-werk/page.tsx")).not.toMatch(/href="\/klussen"/);
    expect(lees(BRANCHE_PAGINAS)).not.toMatch(/"\/klussen"/);
  });
});

describe("freelance: titels en beschrijvingen", () => {
  const freelance = [
    freelanceHubMetadata(),
    freelancerInhurenMetadata(),
    ...CITIES.map(freelanceStadMetadata),
    ...FREELANCE_BRANCHES.map(freelanceBrancheMetadata),
  ];

  it("op Google-lengte, zonder dat er iets wordt afgekapt", () => {
    for (const m of freelance) {
      expect(titelVan(m).length, titelVan(m)).toBeLessThanOrEqual(TITEL_MAX);
      expect(String(m.description).length, titelVan(m)).toBeLessThanOrEqual(BESCHRIJVING_MAX);
      expect(String(m.description), titelVan(m)).not.toMatch(/…$/);
      expect(titelVan(m), titelVan(m)).not.toMatch(/…$/);
    }
    for (const b of FREELANCE_BRANCHES) expect(String(freelanceBrancheMetadata(b).description)).toBe(b.beschrijving);
    // inkorten mag "zonder KVK" bij de steden niet wegsnijden (ook niet bij de langste naam)
    for (const c of CITIES) expect(String(freelanceStadMetadata(c).description), c.slug).toContain("zonder KVK");
  });

  it("geen dubbele titel of canonical met de andere SEO-pagina's", () => {
    const anders = [
      ...SECTORS.flatMap((s) => [sectorHubMetadata(s), sectorWorkerHubMetadata(s), ...CITIES.flatMap((c) => [sectorCityMetadata(s, c), sectorWorkerCityMetadata(s, c)])]),
      bijbaanHubMetadata(),
      ...CITIES.map(bijbaanStadMetadata),
      werkenAlsHubMetadata(),
      ...FUNCTIES.map(functieMetadata),
      vragenHubMetadata(),
      ...BEDRIJFS_VRAGEN.map(vraagMetadata),
    ];
    const alle = [...freelance, ...anders];
    const titels = alle.map(titelVan).map((t) => t.toLowerCase());
    const dubbel = titels.filter((t, i) => titels.indexOf(t) !== i);
    expect(dubbel).toEqual([]);
    const canon = alle.map(canonicalVan);
    expect(canon.filter((c, i) => canon.indexOf(c) !== i)).toEqual([]);
    for (const m of freelance) expect(canonicalVan(m)).toMatch(/^\/(freelance-werk|freelancer-inhuren)/);
  });
});

describe("freelance: elke pagina heeft eigen tekst", () => {
  const stand = WERKER_STANDEN[0]!;

  it("elke branchepagina heeft genoeg eigen tekst en lijkt niet op een andere (onder de 40%)", () => {
    const teksten = FREELANCE_BRANCHES.map((b) => ({ b, t: freelanceBrancheTekst(freelanceBranche(b, stand)) }));
    for (const { b, t } of teksten) expect(woorden(t).length, b.slug).toBeGreaterThan(400);
    for (let i = 0; i < teksten.length; i++) {
      for (let j = i + 1; j < teksten.length; j++) {
        const a = teksten[i]!;
        const z = teksten[j]!;
        expect(gelijkenis(a.t, z.t), `${a.b.slug} ~ ${z.b.slug}`).toBeLessThan(0.4);
      }
    }
  });

  it("/freelance-werk/<stad>: elk paar steden onder de 40%", () => {
    const teksten = CITIES.map((c) => ({ c, t: freelanceStadTekst(freelanceStad(c), c) }));
    for (const { c, t } of teksten) expect(woorden(t).length, c.slug).toBeGreaterThan(400);
    for (let i = 0; i < teksten.length; i++) {
      for (let j = i + 1; j < teksten.length; j++) {
        const a = teksten[i]!;
        const z = teksten[j]!;
        expect(gelijkenis(a.t, z.t), `${a.c.slug} ~ ${z.c.slug}`).toBeLessThan(0.4);
      }
    }
  });
});

describe("freelance: alleen beloven wat klopt", () => {
  const teksten = alleTeksten();
  const BRONNEN = [
    "lib/seo-freelance.ts",
    "lib/seo-freelancer-inhuren.ts",
    "components/marketing/FreelanceLanding.tsx",
    "app/(marketing)/freelance-werk/page.tsx",
    BRANCHE_PAGINAS,
    "app/(marketing)/freelancer-inhuren/page.tsx",
  ];

  it("geen bank, voorschot, betaalpas, 'nr. 1', concurrent, belknop of WhatsApp", () => {
    const VERBODEN =
      /\bbank|betaalpas|voorschot|nr\.? ?1\b|nummer 1|marktleider|beste platform|reageer direct|extra informatie|whatsapp|\btel:|temper|youngones|randstad|adecco|tempo-team|olympia|start people/i;
    for (const { waar, tekst } of teksten) expect(tekst, waar).not.toMatch(VERBODEN);
    for (const f of BRONNEN) expect(code(f), f).not.toMatch(/\bbank|betaalpas|voorschot|whatsapp|\btel:|temper|youngones|randstad/i);
  });

  it("nooit de tariefgrens: geen 38 in de tekst, en met de tariefgrens aan geen enkel minimum", () => {
    // een afstand of een CBS-cijfer mag 38 zijn ("Leiden (38 km)"); een bedrag van 38 euro nooit
    for (const { waar, tekst } of teksten) expect(tekst, waar).not.toMatch(/€\s?38\b|\b38(,00)? euro|\b38,00\b/i);
    for (const f of BRONNEN) expect(code(f), f).not.toMatch(/\b38\b|3800|tariefgrensCents|GRENZEN|tariefgrensTekst/);
    const onbekend: FreelanceStand = { minimum: { soort: "onbekend" }, bonus: false };
    expect(freelanceHubTekst(freelanceHub(onbekend))).not.toMatch(/minimum van €|niet lager|lager uurtarief/);
    for (const b of FREELANCE_BRANCHES) {
      expect(minimumVoor(onbekend.minimum, b.categorie)).toBeNull();
      expect(freelanceBrancheTekst(freelanceBranche(b, onbekend)), b.slug).not.toMatch(/lager uurtarief|minimum van €|× €/);
    }
    expect(freelancerInhurenTekst(freelancerInhuren({ minimum: onbekend.minimum, gratisMaand: false }))).not.toMatch(/lager uurtarief|minimum uurtarief per branche/);
  });

  it("verzekering en garantie alleen in een zin die zegt dat het er niet is of dat je het zelf regelt", () => {
    for (const { waar, tekst } of teksten) {
      // een vraag belooft niets; de Zorgverzekeringswet is een wet, geen verzekering van ZekerFlex
      for (const z of zinnen(tekst).filter((x) => !x.trim().endsWith("?")).map((x) => x.replace(/zorgverzekeringswet/gi, ""))) {
        if (/verzeker/i.test(z)) expect(z, waar).toMatch(/\b(geen|niet|zelf|eigen)\b/i);
        if (/garant/i.test(z)) expect(z, waar).toMatch(/\b(geen|niet)\b/i);
      }
    }
    // en het overzicht zegt het met zoveel woorden
    expect(freelanceHubTekst(freelanceHub(WERKER_STANDEN[0]!))).toContain("ZekerFlex sluit geen verzekeringen af.");
  });

  it("de bedragen komen uit de code: het minimum per sector, de platformkosten en de aanbrengbonus", () => {
    const stand = WERKER_STANDEN[0]!;
    const horeca = FREELANCE_BRANCHES.find((b) => b.slug === "horeca")!;
    const m = sectorMinimumCents("horeca", DAG);
    const t = freelanceBrancheTekst(freelanceBranche(horeca, stand));
    expect(t).toContain(bedrag(m));
    expect(t).toContain(bedrag(m * horeca.voorbeeld.uren));
    expect(freelancerInhurenTekst(freelancerInhuren({ minimum: stand.minimum, gratisMaand: true }))).toContain(bedrag(BASE_FEE_PER_HOUR_CENTS));
    // de bonus alleen met de schakelaar aan, met € 30 na 8 goedgekeurde uren
    const met = freelanceHubTekst(freelanceHub({ minimum: stand.minimum, bonus: true }));
    const zonder = freelanceHubTekst(freelanceHub({ minimum: stand.minimum, bonus: false }));
    expect(met).toContain("€ 30");
    expect(met).toContain("8 uur");
    expect(met).toContain("in je account op de website");
    expect(zonder).not.toMatch(/aanbreng|€ 30/);
    // geen garantie op werk of inkomen, en geen aantallen
    expect(met).toContain("we noemen hier geen aantal");
  });

  it("werkers en bedrijven krijgen elk hun eigen tekst", () => {
    const fee = bedrag(BASE_FEE_PER_HOUR_CENTS);
    for (const { waar, tekst } of teksten.filter((x) => !x.waar.startsWith("inhuren"))) {
      expect(tekst, waar).not.toContain(fee);
      expect(tekst, waar).not.toMatch(/klus plaatsen|inroostert\? Plaats/i);
    }
    const bedrijf = lees("app/(marketing)/freelancer-inhuren/page.tsx");
    expect(bedrijf).not.toMatch(/register\?type=freelancer|Gratis account maken/);
    expect(lees("components/marketing/FreelanceLanding.tsx")).not.toMatch(/klusUrl|klus-plaatsen/);
    expect(lees("app/(marketing)/freelance-werk/page.tsx")).not.toMatch(/klusUrl|klus-plaatsen/);
  });

  it("de Wet DBA en belasting: voorzichtig, met de Belastingdienst erbij en zonder advies", () => {
    const hub = freelanceHubTekst(freelanceHub(WERKER_STANDEN[0]!));
    expect(hub).toContain("geen belastingadvies");
    expect(hub).toContain("Belastingdienst: startende ondernemer");
    const inhuren = freelancerInhurenTekst(freelancerInhuren({ minimum: STANDEN[0]!, gratisMaand: false }));
    expect(inhuren).toContain("Dit is geen juridisch advies.");
    expect(inhuren).toContain("Belastingdienst: arbeidsrelaties en de Wet DBA");
    // de whitepaper over inkomstenbelasting: het urencriterium bepaalt niet of je ondernemer bent, en geen oude ZVW-cijfers
    const wp = JSON.stringify(whitepaperBySlug("inkomstenbelasting"));
    expect(wp).not.toMatch(/5,32%|71\.628|geldt voor de meeste freelancers/);
    expect(wp).toContain("bepaalt dat niet");
  });

  it("elke pagina heeft FAQ-gegevens voor Google en een kruimelpad", () => {
    for (const f of ["app/(marketing)/freelance-werk/page.tsx", BRANCHE_PAGINAS, "app/(marketing)/freelancer-inhuren/page.tsx", "components/marketing/FreelanceLanding.tsx"]) {
      const s = lees(f);
      expect(s, f).toMatch(/faqJsonLd\(p\.faq\)/);
      expect(s, f).toContain("breadcrumbJsonLd([");
    }
  });
});
