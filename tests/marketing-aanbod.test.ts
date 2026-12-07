import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AANBOD, aanbodHref, aanbodVan, eigenPaginas, PIJLERS, prijsTekst, WERK_ZOEKEN } from "@/lib/marketing/aanbod";
import { doorgestuurdePaden, padVan } from "./hulp/doorgestuurd";

const ROOT = join(__dirname, "..");
// een openbare pagina in app/(marketing) of app/<map>
const paginaBestaat = (href: string) => {
  const pad = href.split(/[?#]/)[0]!.replace(/^\//, "");
  return [join(ROOT, "app", "(marketing)", pad, "page.tsx"), join(ROOT, "app", pad, "page.tsx")].some((f) => existsSync(f));
};

describe("aanbod (lib/marketing/aanbod.ts)", () => {
  it("elke pijler heeft aanbod en elk item hoort bij een bestaande pijler", () => {
    for (const p of PIJLERS) expect(AANBOD.some((a) => a.pijler === p.sleutel), p.naam).toBe(true);
    for (const a of AANBOD) expect(PIJLERS.map((p) => p.sleutel)).toContain(a.pijler);
  });

  it("slugs zijn uniek en netjes", () => {
    const slugs = AANBOD.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it("elke link wijst naar een bestaande pagina, of naar een weggehaalde pagina die doorstuurt", async () => {
    // de pijler online linkt naar pagina's die op 22 nov 2026 weg zijn; die sturen door (next.config.mjs)
    const doorgestuurd = await doorgestuurdePaden();
    const ok = (href: string) => paginaBestaat(href) || doorgestuurd.has(padVan(href));
    for (const a of AANBOD) {
      if (a.pagina) expect(ok(a.pagina), `${a.naam} → ${a.pagina}`).toBe(true);
      expect(ok(a.start.href), `${a.naam} start → ${a.start.href}`).toBe(true);
      if (a.voorbeelden) expect(ok(a.voorbeelden.href), `${a.naam} voorbeelden → ${a.voorbeelden.href}`).toBe(true);
    }
    // website en webshop: naar de sites die we echt maakten en het wensenformulier (19 nov 2026: geen oude voorbeeldsites meer)
    for (const slug of ["website", "webshop"]) expect(aanbodVan(slug)?.voorbeelden?.href, slug).toMatch(/^\/website-maken#(voorbeelden|aanvraag)$/);
    for (const w of WERK_ZOEKEN) expect(paginaBestaat(w.href), w.href).toBe(true);
  });

  it("items zonder eigen pagina krijgen /aanbod/<slug>, de rest linkt naar hun pagina", () => {
    for (const a of AANBOD) expect(aanbodHref(a)).toBe(a.pagina ?? `/aanbod/${a.slug}`);
    expect(eigenPaginas().every((a) => !a.pagina)).toBe(true);
    expect(aanbodVan("spoedoproep")?.naam).toBe("Spoedoproep");
    // 7 dec 2026 (eigenaar: horeca en rijschool moeten weg): die producten en de pijler branche staan niet meer in het aanbod
    for (const weg of ["horeca", "rijschool"]) expect(AANBOD.some((a) => a.slug === weg), weg).toBe(false);
    expect(PIJLERS.map((p) => p.sleutel)).toEqual(["personeel", "online", "geld"]);
    // een item met een pagina elders krijgt geen dubbele /aanbod-pagina
    expect(aanbodVan("flexwerkers-inhuren")).toBeUndefined();
    expect(aanbodVan("bestaat-niet")).toBeUndefined();
  });

  it("elke foto staat in public/aanbod en is vermeld in CREDITS.md", () => {
    const credits = readFileSync(join(ROOT, "public", "aanbod", "CREDITS.md"), "utf8");
    for (const a of AANBOD) {
      if (!a.foto) continue;
      expect(existsSync(join(ROOT, "public", "aanbod", a.foto.bestand)), `${a.naam} → ${a.foto.bestand}`).toBe(true);
      expect(credits, `${a.foto.bestand} in CREDITS.md`).toContain(a.foto.bestand);
      expect(a.foto.alt.length, a.naam).toBeGreaterThan(8);
    }
  });

  it("de footer-links naar het aanbod bestaan", () => {
    const footer = readFileSync(join(ROOT, "components", "marketing", "SiteFooter.tsx"), "utf8");
    for (const m of footer.matchAll(/href: "\/aanbod\/([a-z0-9-]+)"/g)) expect(aanbodVan(m[1]!), m[1]).toBeDefined();
  });

  it("geen verzonnen prijzen: zonder prijs staat er 'Op aanvraag'", () => {
    const zonder = AANBOD.find((a) => !a.prijs);
    expect(zonder && prijsTekst(zonder)).toBe("Op aanvraag");
    // de platformfee komt overeen met de staffel in lib/pricing/tiers.ts
    expect(AANBOD.find((a) => a.slug === "flexwerkers-inhuren")?.prijs).toMatch(/€ 3,50 per gewerkt uur/);
  });

  it("teksten zijn Nederlands en kort genoeg voor kaarten", () => {
    for (const a of AANBOD) {
      expect(a.kort.length, a.naam).toBeLessThanOrEqual(110);
      expect(a.punten.length, a.naam).toBeGreaterThanOrEqual(3);
      expect(a.punten.length, a.naam).toBeLessThanOrEqual(6);
    }
  });
});
