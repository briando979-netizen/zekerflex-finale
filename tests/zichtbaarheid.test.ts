import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AANBOD, aanbodHref, eigenPaginas } from "@/lib/marketing/aanbod";
import { aanbodBeeld, aanbodBeelden } from "@/lib/marketing/aanbod-beeld";
import { pijlerIsFlexwerk } from "@/lib/marketing/flexwerk-only";

// Zichtbaarheid in Google en bij AI-assistenten (16 nov 2026, eigenaar: "boven in de zoekresultaten, met schermafbeeldingen
// en betere foto's"): elk product toont zijn eigen beeld (een echt scherm, anders de eigen foto) bij het delen, in de JSON-LD
// en in de beeld-sitemap; llms.txt noemt het hele aanbod en belooft niets wat nu niet kan.

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

describe("het beeld van een product", () => {
  // 7 dec 2026 (eigenaar: horeca en rijschool moeten weg): de inkijk-schermen van de horecasoftware zijn weg; een product
  // zonder uitgebreide opmaak toont zijn eigen foto
  it("roosterplanner: de eigen foto, met de vaste maat van de foto's in public/aanbod; geen inkijk-schermen meer", () => {
    const item = AANBOD.find((a) => a.slug === "roosterplanner");
    expect(item && aanbodBeeld(item)).toMatchObject({ pad: "/aanbod/campagne-rooster.jpg", breedte: 1600, hoogte: 1200 });
    expect(AANBOD.flatMap((a) => aanbodBeelden(a)).some((b) => b.pad.includes("/inkijk/"))).toBe(false);
  });

  it("elke eigen productpagina heeft een beeld (behalve de bekende uitzondering), en dat bestand bestaat", () => {
    // telefonie: da bouwt die pagina (16 nov); e-facturatie: eigen ontwerp zonder beeld, een echt scherm van de facturen volgt.
    // Zet er een scherm of foto bij en haal hem dan uit deze lijst
    const ZONDER_BEELD = new Set(["telefonie", "e-facturatie"]);
    const zonder = eigenPaginas().filter((a) => !aanbodBeeld(a)).map((a) => a.slug);
    expect(zonder.filter((s) => !ZONDER_BEELD.has(s))).toEqual([]);
    for (const a of eigenPaginas()) {
      for (const x of aanbodBeelden(a)) expect(existsSync(join(process.cwd(), "public", x.pad)), `${a.slug}: ${x.pad}`).toBe(true);
    }
  });

  it("de pagina geeft het beeld mee aan Google, de deelkaart en de JSON-LD; de sitemap ook", () => {
    const pagina = lees("app/(marketing)/aanbod/[slug]/page.tsx");
    expect(pagina).toContain("image: beeldUrl, imageSize: { width: beeld.breedte, height: beeld.hoogte }, imageAlt: beeld.alt");
    expect(pagina).toContain('twitter: { card: "summary_large_image"');
    expect(pagina).toContain('"@type": "ImageObject"');
    expect(lees("app/sitemap.ts")).toContain("images: beelden");
  });
});

describe("llms.txt voor AI-assistenten", () => {
  it("noemt elk beschikbaar product met zijn adres, en belooft geen snelle uitbetaling", async () => {
    const { GET } = await import("@/app/llms.txt/route");
    const tekst = await (await GET()).text();
    expect(tekst).toContain("## Aanbod");
    // 22 nov 2026: alleen flexwerk (eigenaar: "we zijn voor zzp, uitzend en flexwerk gegaan"); online en branche staan er niet meer in
    for (const a of AANBOD.filter((x) => x.status === "beschikbaar" && pijlerIsFlexwerk(x.pijler))) expect(tekst, a.slug).toContain(`${aanbodHref(a)}`);
    for (const a of AANBOD.filter((x) => !pijlerIsFlexwerk(x.pijler))) expect(tekst, a.slug).not.toContain(`- ${a.naam}:`);
    for (const a of AANBOD.filter((x) => x.status !== "beschikbaar")) expect(tekst, a.slug).not.toContain(`- ${a.naam}:`);
    expect(tekst).not.toMatch(/same-day|30-day payout/i);
  });

  // 7 dec 2026 (eigenaar: "in ChatGPT en alle andere AI-diensten zichtbaar"): het overzicht kende de steden, maar niet de
  // branches, de functies, de vergelijkingen en de talen van "Werken in Nederland"
  it("noemt elke branche (bedrijven en werkers), elke functie, de vergelijkingen en elke taal van Werken in Nederland", async () => {
    const { GET } = await import("@/app/llms.txt/route");
    const { SECTORS } = await import("@/lib/seo-sectors");
    const { FUNCTIES, functiePad } = await import("@/lib/seo-functies");
    const { WIN_PADEN, WIN_TALEN } = await import("@/lib/marketing/werken-in-nederland");
    const tekst = await (await GET()).text();
    for (const s of SECTORS) {
      expect(tekst, s.key).toContain(`/${s.slug} `);
      expect(tekst, s.key).toContain(`/${s.workerSlug}\n`);
    }
    for (const f of FUNCTIES) expect(tekst, f.slug).toContain(`${functiePad(f)}\n`);
    for (const t of WIN_TALEN) expect(tekst, t).toContain(`${WIN_PADEN[t]}\n`);
    expect(tekst).toContain("/temper-alternatief\n");
    expect(tekst).toContain("/youngones-alternatief\n");
  });
});
