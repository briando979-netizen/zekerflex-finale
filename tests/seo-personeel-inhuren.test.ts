import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { BASE_FEE_PER_HOUR_CENTS } from "@/lib/pricing/tiers";
import { GRATIS_MAAND_ZIN } from "@/lib/seo-sector-hub";
import { bedrag } from "@/lib/seo-freelance";
import { FUNCTIES, WAT_IS, functiePagina, functieTekst } from "@/lib/seo-functies";
import { whitepaperBySlug } from "@/lib/kennis/whitepapers";
import { woorden } from "@/lib/seo-stad";
import { personeelInhuren, personeelInhurenTekst } from "@/lib/seo-personeel-inhuren";

// Zichtbaarheid 12 dec 2026 (Search Console, 28 dagen t/m 9 dec). Drie plekken waar ZekerFlex net niet op de eerste pagina
// stond: "personeel inhuren" (1.023 vertoningen, plek 45; de pagina had 700 woorden), de functiepagina's ("wat is een
// hostess", plek 16 tot 20) en de gids over inkomstenbelasting ("freelance belasting", plek 17 tot 26). Deze bewaker houdt
// de uitleg erin en eerlijk: geen beloftes over snelheid of aantallen, geen verzekering, geen jaarcijfers van de fiscus.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");

describe("/personeel-inhuren: de uitleg", () => {
  const p = personeelInhuren({ gratisMaand: false });
  const tekst = personeelInhurenTekst(p);

  it("legt uit wat het is, zet de vormen naast elkaar en rekent de kosten voor", () => {
    expect(p.watKop).toBe("Wat is personeel inhuren?");
    expect(p.kostenKop).toBe("Wat kost personeel inhuren?");
    expect(woorden(tekst).length).toBeGreaterThan(700);
    expect(p.tabel.kolommen).toEqual(["", "Zzp'er inhuren", "Uitzendkracht inhuren", "Zelf in dienst nemen"]);
    for (const r of p.tabel.rijen) expect(r, r[0]).toHaveLength(4);
    const fee = bedrag(BASE_FEE_PER_HOUR_CENTS);
    expect(tekst).toContain(`plus ${fee} platformkosten per gewerkt uur, exclusief btw`);
    expect(tekst).toContain(`24 × ${fee} = ${bedrag(BASE_FEE_PER_HOUR_CENTS * 24)}`);
    expect(p.staffel[0]?.vanaf).toBe("Vanaf het eerste uur");
    expect(p.staffel[0]?.prijs).toBe(fee);
  });

  it("de gratis eerste maand staat er alleen als de schakelaar aan staat", () => {
    expect(tekst).not.toContain(GRATIS_MAAND_ZIN);
    expect(personeelInhurenTekst(personeelInhuren({ gratisMaand: true }))).toContain(GRATIS_MAAND_ZIN);
  });

  it("eerlijk: geen uitzendbureau, geen verzekering, geen advies en geen belofte over snelheid", () => {
    expect(tekst).toContain("via een aangesloten uitzendbureau");
    expect(tekst).toContain("ZekerFlex sluit geen verzekeringen af.");
    expect(tekst).toContain("Dit is geen juridisch advies.");
    expect(tekst).toContain("We beloven geen aantal reacties.");
    expect(tekst).not.toMatch(/binnen \d+ (minuten|uur|werkdag)|gegarandeerd|garantie|altijd iemand|verzekerd via/i);
    expect(tekst).not.toMatch(/ons uitzendbureau|ZekerFlex[- ]uitzendbureau|in dienst (van|bij) ZekerFlex/i);
  });

  it("de pagina tekent de uitleg, met de vragen ook in de gegevens voor Google", () => {
    const s = lees("app/(marketing)/personeel-inhuren/page.tsx");
    expect(s).toContain("personeelInhuren({ gratisMaand:");
    expect(s).toContain("const vragen = [...FAQ, ...p.faq];");
    expect(s).toContain("mainEntity: vragen.map(");
    expect(s).toContain("<FaqList items={vragen} />");
    for (const stuk of ["p.watKop", "p.vormenKop", "p.andereKop", "p.stappenKop", "p.kostenKop", "p.wanneerKop", "p.letOpKop", "p.links"]) expect(s, stuk).toContain(stuk);
    // de vragen van de uitleg dubbelen niet met de vragen die al op de pagina stonden
    const vast = [...s.matchAll(/q: "([^"]+)"/g)].map((m) => m[1]);
    for (const v of p.faq) expect(vast, v.q).not.toContain(v.q);
    for (const l of p.links) expect(l.href, l.label).toMatch(/^\/[a-z0-9/-]+$/);
  });
});

describe("/werken-als/<functie>: wat is een …", () => {
  it("elke functie heeft één korte omschrijving als eerste vraag, zonder bedragen", () => {
    expect(Object.keys(WAT_IS).sort()).toEqual(FUNCTIES.map((f) => f.slug).sort());
    const vragen = new Set<string>();
    for (const f of FUNCTIES) {
      const v = WAT_IS[f.slug]!;
      expect(v.q, f.slug).toMatch(/^Wat (is|doet) .+\?$/);
      expect(v.a.length, f.slug).toBeGreaterThan(80);
      expect(v.a.length, f.slug).toBeLessThan(260);
      expect(v.a, f.slug).not.toMatch(/€|\d+,\d{2}|ZekerFlex/);
      expect(vragen.has(v.q), v.q).toBe(false);
      vragen.add(v.q);
      for (const eigen of f.faq) expect(eigen.q, f.slug).not.toBe(v.q);
      const pagina = functiePagina(f);
      expect(pagina.faq[0], f.slug).toEqual(v);
      expect(pagina.faq).toHaveLength(f.faq.length + 1);
      // 23 dec 2026: de omschrijving staat als eigen blok direct onder de kop, en één keer in de tekst van de pagina
      expect(pagina.watIs, f.slug).toEqual(v);
      expect(functieTekst(pagina).split(v.a), f.slug).toHaveLength(2);
      expect(functieTekst(pagina), f.slug).toContain(v.a);
    }
    expect(WAT_IS.hostess?.q).toBe("Wat is een hostess?");
    expect(WAT_IS.hostess?.a).toContain("betekent gastvrouw");
    expect(WAT_IS.fietskoerier?.a).toContain("bakfiets");
    expect(WAT_IS.promotiemedewerker?.q).toBe("Wat is promotiewerk?");
  });
});

describe("de gids over inkomstenbelasting", () => {
  it("zegt in de kop voor wie het is en legt de berekening uit, zonder cijfers die elk jaar veranderen", () => {
    const wp = whitepaperBySlug("inkomstenbelasting")!;
    expect(wp.title).toBe("Inkomstenbelasting");
    expect(wp.kop).toBe("Inkomstenbelasting voor freelancers en zzp'ers");
    const koppen = wp.sections.map((s) => s.heading);
    expect(koppen).toContain("Hoeveel belasting betaal je als freelancer?");
    expect(koppen).toContain("Belasting als freelancer: geld opzij zetten");
    const alles = JSON.stringify(wp);
    expect(alles).toContain("voorlopige aanslag");
    expect(alles).toContain("geen belastingadvies");
    expect(alles).toContain("belastingdienst.nl");
    // geen percentages en geen eurobedragen: die veranderen elk jaar
    expect(alles).not.toMatch(/\d+([.,]\d+)?\s?%|€/);
    const pagina = lees("app/(marketing)/kennis/whitepapers/[slug]/page.tsx");
    expect(pagina).toContain("{wp.kop ?? wp.title}");
    expect(pagina).toContain("headline: wp.kop ?? wp.title,");
  });
});
