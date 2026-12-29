import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formulierLabel, leesFormulierLabel } from "@/lib/analytics/formulier-meting";
import { aanvraagOntbreekt } from "@/lib/klusconcept/aanvraag";
import { KLUS_AANVRAAG_TEKSTEN } from "@/lib/marketing/klus-concept-teksten";
import { SNEL_AANVRAAG_TEKSTEN, SNEL_AANVRAAG_ZINNEN } from "@/lib/marketing/snel-aanvraag-teksten";
import { SITE } from "@/lib/seo";

// De snelle aanvraag (22 dec 2026): "Personeel nodig? Laat je nummer achter" hoog op /bedrijven, /klus-plaatsen en de inhuurpagina's.
// De route en de controle staan in tests/klus-aanvraag.test.ts; hier de zinnen (vertaling), de meting en dat elke plek het blok heeft.

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").split("\r\n").join("\n");

describe("snelle aanvraag: de zinnen", () => {
  it("elke zin van het blok gaat mee naar <SiteZinnen>, ook de foutmeldingen van aanvraagOntbreekt (die het onderdeel via tx(mist.tekst) toont)", () => {
    const zinnen = new Set(SNEL_AANVRAAG_ZINNEN);
    for (const z of Object.values(SNEL_AANVRAAG_TEKSTEN)) expect(zinnen.has(z), z).toBe(true);
    const gevallen = [
      { naam: "", bedrijf: "", telefoon: "", email: "" },
      { naam: "Sanne", bedrijf: "", telefoon: "", email: "" },
      { naam: "Sanne", bedrijf: "Bakkerij", telefoon: "", email: "" },
      { naam: "Sanne", bedrijf: "Bakkerij", telefoon: "12", email: "" },
      { naam: "Sanne", bedrijf: "Bakkerij", telefoon: "", email: "geen-mail" },
    ];
    for (const g of gevallen) expect(zinnen.has(aanvraagOntbreekt(g)?.tekst ?? ""), JSON.stringify(g)).toBe(true);
    // de velden hergebruiken de vertaalde zinnen van "Liever zonder account?"
    for (const z of [KLUS_AANVRAAG_TEKSTEN.naam, KLUS_AANVRAAG_TEKSTEN.bedrijf, KLUS_AANVRAAG_TEKSTEN.telefoon, KLUS_AANVRAAG_TEKSTEN.email, KLUS_AANVRAAG_TEKSTEN.versturenMislukt]) {
      expect(zinnen.has(z), z).toBe(true);
    }
  });

  it("de belofte is die van de site: binnen één werkdag contact, en niets anders (geen uren, geen minuten)", () => {
    expect(SNEL_AANVRAAG_TEKSTEN.belofte).toContain("binnen één werkdag contact met je op");
    expect(SNEL_AANVRAAG_TEKSTEN.dank).toContain("binnen één werkdag contact met je op");
    expect(KLUS_AANVRAAG_TEKSTEN.dank).toContain("binnen één werkdag contact met je op");
    for (const z of Object.values(SNEL_AANVRAAG_TEKSTEN)) expect(z, z).not.toMatch(/binnen (een|\d+|enkele|een paar) (uur|minuten|minuut)|direct|meteen terug/i);
  });

  it("het belblok noemt de AI-assistent eerlijk en neemt het nummer als plaatshouder; de voettekst noemt geen telefoon meer", () => {
    expect(SNEL_AANVRAAG_TEKSTEN.ai).toBe("De AI-assistent neemt dag en nacht op.");
    // 28 dec 2026 (eigenaar: "mag weg"): geen regel met telefoon en e-mail meer onderaan de voettekst
    expect(lees("components/marketing/SiteFooter.tsx")).not.toContain("de AI-assistent neemt dag en nacht op");
    expect(SNEL_AANVRAAG_TEKSTEN.bel).toBe("Bel ons: {nummer}");
  });
});

describe("snelle aanvraag: de meting", () => {
  it("heeft een eigen formuliernaam, met geldige labels voor melding en verstuurd (alleen codes)", () => {
    expect(formulierLabel("snelle-aanvraag", "verstuurd")).toBe("formulier:snelle-aanvraag:verstuurd");
    for (const veld of ["naam", "bedrijf", "contact"]) {
      const label = formulierLabel("snelle-aanvraag", "melding", veld);
      expect(label).toBe(`formulier:snelle-aanvraag:melding:${veld}`);
      expect(leesFormulierLabel(label)).toEqual({ formulier: "snelle-aanvraag", soort: "melding", veld });
    }
    expect(lees("components/analytics/TrafficDashboard.tsx")).toContain('"snelle-aanvraag":');
  });

  it("het onderdeel meldt tonen, ontbrekend veld en verstuurd, en stuurt nooit wat iemand intypte mee", () => {
    const s = lees("components/marketing/SnelAanvraag.tsx");
    expect(s).toContain('trackEvent("INTERACTION", "snelle-aanvraag-getoond")');
    expect(s).toContain('meldOntbreekt("snelle-aanvraag", mist.veld)');
    expect(s).toContain('meldVerstuurd("snelle-aanvraag")');
    // trackEvent krijgt alleen een vaste code
    for (const m of s.matchAll(/trackEvent\(([^)]*)\)/g)) expect(m[1]).toMatch(/^"INTERACTION", "[a-z-]+"$/);
    expect(s).toContain('data-track-ctx="stap=snelle-aanvraag"');
  });
});

describe("snelle aanvraag: het formulier", () => {
  const s = lees("components/marketing/SnelAanvraag.tsx");

  it("toetsenbordsoorten en autocomplete, labels aan velden, foutmelding met role=alert, succes met role=status", () => {
    expect(s).toContain('autoComplete="name"');
    expect(s).toContain('autoComplete="organization"');
    expect(s).toMatch(/type="tel"\s+inputMode="tel"\s+autoComplete="tel"/);
    expect(s).toMatch(/type="email"\s+inputMode="email"\s+autoComplete="email"/);
    for (const veld of ["naam", "bedrijf", "telefoon", "email", "wat"]) {
      expect(s, veld).toContain(`htmlFor="snel-${veld}"`);
      expect(s, veld).toContain(`id="snel-${veld}"`);
    }
    expect(s).toMatch(/<p id="snel-fout" role="alert"/);
    expect(s).toContain('<div role="status"');
    // de knop staat altijd aan zolang er niet verstuurd wordt (een dode knop meet niets)
    expect(s).toContain("disabled={bezig}");
    // het verborgen botveld heet `extra`, zoals in de route
    expect(s).toContain('name="extra"');
    expect(s).toContain("extra,");
    expect(lees("app/api/klus-plaatsen/aanvraag/route.ts")).toContain("extra: z.string().max(200).optional()");
  });

  it("post naar de bestaande route met het pad van de pagina als bron, en voegt geen nieuwe openbare route toe", () => {
    expect(s).toContain('fetch("/api/klus-plaatsen/aanvraag"');
    expect(s).toMatch(/\bbron,\n/);
    expect(lees("lib/auth/public-routes.ts")).not.toMatch(/snel-?aanvraag/i);
  });

  it("het telefoonnummer is nergens overgetypt: het komt uit SITE en gaat als prop naar het onderdeel", () => {
    const blok = lees("components/marketing/SnelAanvraagBlok.tsx");
    expect(blok).toContain("nummer={SITE.phone} nummerHref={SITE.phoneHref}");
    const cijfers = SITE.phone.replace(/\D/g, "");
    for (const f of ["components/marketing/SnelAanvraag.tsx", "components/marketing/SnelAanvraagBlok.tsx", "lib/marketing/snel-aanvraag-teksten.ts"]) {
      const bron = lees(f).replace(/\D/g, "");
      expect(bron.includes(cijfers), f).toBe(false);
      expect(lees(f), f).not.toContain(SITE.phoneHref);
    }
  });
});

describe("snelle aanvraag: waar hij staat", () => {
  const PLAATSEN: [string, number, string[]][] = [
    // sinds 29 dec 2026 onderaan, met een knop ernaartoe in de kop (eigenaar: één duidelijke start)
    ["app/(marketing)/klus-plaatsen/page.tsx", 1, ['bron="/klus-plaatsen"', 'id="nummer-achterlaten"', 'href="#nummer-achterlaten"']],
    ["app/(marketing)/bedrijven/page.tsx", 1, ['bron="/bedrijven"']],
    ["app/(marketing)/personeel-inhuren/page.tsx", 1, ['bron="/personeel-inhuren"']],
    ["app/(marketing)/personeel-inhuren/[stad]/page.tsx", 1, ["bron={`/personeel-inhuren/${c.slug}`}", "plaats={c.name}"]],
    // het gedeelde sjabloon achter alle <branche>-personeel-inhuren-pagina's en hun [stad]-pagina's: één keer per soort pagina
    ["components/marketing/SectorLanding.tsx", 2, ["bron={`/${s.slug}`} functie={s.label}", "bron={`/${s.slug}/${c.slug}`} plaats={c.name} functie={s.label}"]],
  ];

  it.each(PLAATSEN)("%s heeft het blok %i keer, met bron en waar bekend stad en branche", (bestand, aantal, bevat) => {
    const s = lees(bestand);
    expect(s.match(/<SnelAanvraagBlok\b/g)?.length ?? 0).toBe(aantal);
    for (const stuk of bevat) expect(s, stuk).toContain(stuk);
  });

  it("de branchepagina's hebben het blok niet zelf: ze gebruiken het gedeelde sjabloon", () => {
    for (const f of ["app/(marketing)/horeca-personeel-inhuren/page.tsx", "app/(marketing)/horeca-personeel-inhuren/[stad]/page.tsx"]) {
      expect(lees(f), f).not.toContain("SnelAanvraag");
    }
    expect(lees("app/(marketing)/horeca-personeel-inhuren/page.tsx")).toContain("<SectorHub");
    expect(lees("app/(marketing)/horeca-personeel-inhuren/[stad]/page.tsx")).toContain("<SectorCity");
  });
});
