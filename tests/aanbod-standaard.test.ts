import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { standaardVragen } from "@/lib/marketing/aanbod-vragen";
import { AANBOD, aanbodDoorsturen, aanbodVan, eigenPaginas } from "@/lib/marketing/aanbod";

// De gewone opmaak van een aanbodpagina, rijker gemaakt (15 nov 2026, eigenaar: "die pagina's moeten indruk wekken; deze
// is karig"): alles uit het item zelf, geen verzonnen klanten, cijfers of reviews. Een /aanbod/<slug> van een item met een
// eigen pagina elders stuurt daarheen door en komt nooit op een 404 uit. (7 dec 2026: horeca en rijschool staan niet meer in
// het aanbod; hun oude adressen sturen via next.config.mjs door naar /bedrijven.)

const lees = (f: string) => readFileSync(join(process.cwd(), f), "utf8").split("\r\n").join("\n");

describe("de standaardopmaak", () => {
  it("de vragen volgen uit het item: prijs, voor wie, hoe je begint, één login", () => {
    const item = AANBOD.find((a) => a.slug === "roosterplanner");
    if (!item) throw new Error("geen roosterplanner");
    const v = standaardVragen(item);
    expect(v.map((x) => x.vraag)).toEqual(["Wat kost automatische roosterplanner?", "Voor wie is het?", "Hoe begin ik?", "Werkt het samen met de rest van ZekerFlex?"]);
    expect(v[0]?.antwoord).toBe("Inbegrepen bij flexwerkers inhuren. Een account aanmaken is gratis.");
    expect(v[2]?.antwoord).toContain(item.start.label);
    const opAanvraag = AANBOD.find((a) => !a.prijs && a.status === "beschikbaar");
    if (opAanvraag) expect(standaardVragen(opAanvraag)[0]?.antwoord).toMatch(/^Dat hangt af van wat je nodig hebt/);
  });

  it("geen verzonnen klanten, cijfers of reviews; één h1 en elke sectie een kopje", () => {
    const opmaak = lees("components/marketing/aanbod/AanbodStandaard.tsx")
      .split("\n")
      .filter((r) => !/^\s*(\/\/|\{\/\*)/.test(r))
      .join("\n");
    expect(opmaak).not.toMatch(/review|sterren|klanten gingen|tevreden klanten|\d+\s?%/i);
    expect(opmaak.match(/<h1/g)).toHaveLength(1);
    for (const m of opmaak.matchAll(/aria-labelledby="([^"]+)"/g)) expect(opmaak).toContain(`id="${m[1]}"`);
  });

  it("de pagina gebruikt de standaardopmaak, en geeft de vragen ook aan Google", () => {
    const route = lees("app/(marketing)/aanbod/[slug]/page.tsx");
    expect(route).toContain("<AanbodStandaard a={a} pijler={pijler} />");
    // de redactionele opmaak (lib/marketing/aanbod-redactioneel.ts) levert zijn eigen vragen
    expect(route).toContain("const faq = eigenOntwerp ? EFACTUUR_FAQ : redactioneel ? redactioneel.vragen.items : uitgebreid ? [] : standaardVragen(a);");
  });
});

describe("doorsturen", () => {
  it("een item met een eigen pagina elders stuurt door; horeca en rijschool staan niet meer in het aanbod (7 dec 2026)", () => {
    expect(lees("lib/ontwerp/menu.ts")).not.toContain('"/rijschool-software"');
    // 15 nov: dit gaf live een 404, want aanbodVan() kent een item met een eigen pagina niet en notFound() kwam eerst
    expect(aanbodDoorsturen("domeinnaam")).toBe("/domeinnaam");
    expect(aanbodVan("domeinnaam")).toBeUndefined();
    // weg uit het aanbod: geen doorverwijzing uit de lijst meer (next.config.mjs vangt de oude adressen op)
    for (const weg of ["horeca", "rijschool"]) {
      expect(aanbodDoorsturen(weg), weg).toBeUndefined();
      expect(aanbodVan(weg), weg).toBeUndefined();
    }
    expect(lees("next.config.mjs")).toContain('"horeca", "rijschool"].map((s) => [`/aanbod/${s}`, "/bedrijven"])');
    expect(aanbodDoorsturen("bestaat-niet")).toBeUndefined();
    const route = lees("app/(marketing)/aanbod/[slug]/page.tsx");
    const doorsturen = route.indexOf("if (naar) permanentRedirect(naar);");
    const nietGevonden = route.indexOf("if (!a) notFound();");
    expect(doorsturen).toBeGreaterThan(0);
    // de doorverwijzing staat vóór notFound(), en in de pagina zelf (niet in generateMetadata)
    expect(doorsturen).toBeLessThan(nietGevonden);
    expect(route.indexOf("export default async function AanbodItemPagina")).toBeLessThan(doorsturen);
    // elk item met een eigen pagina stuurt door
    for (const x of AANBOD.filter((y) => y.pagina)) expect(aanbodDoorsturen(x.slug), x.slug).toBe(x.pagina);
  });

  it("elke /aanbod/<slug> bestaat: eigen pagina's sturen door, de rest krijgt een pagina", () => {
    expect(lees("app/(marketing)/aanbod/[slug]/page.tsx")).toContain("return [...eigenPaginas(), ...AANBOD.filter((a) => a.pagina)].map((a) => ({ slug: a.slug }));");
    const slugs = [...eigenPaginas(), ...AANBOD.filter((a) => a.pagina)].map((a) => a.slug).sort();
    expect(slugs).toEqual(AANBOD.map((a) => a.slug).sort());
    expect(eigenPaginas().some((a) => a.slug === "domeinnaam")).toBe(false);
  });
});
