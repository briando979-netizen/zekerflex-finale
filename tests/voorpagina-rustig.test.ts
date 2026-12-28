import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// De voorpagina rustiger (28 dec 2026, eigenaar): vier hoofdbranches met een voorbeeld en een voordeel, de rest achter
// "Bekijk alle branches"; de voettekst op de telefoon als uitklappers; de nieuwsbrief één smalle rij onder de links.

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").split("\r\n").join("\n");

describe("de voorpagina rustiger", () => {
  const branches = lees("components/marketing/BranchShowcase.tsx");

  it("de vier uitgelichte branches hebben elk een voorbeeld van een klus en een voordeel, zonder bedragen", () => {
    const regels = branches.split("\n").filter((r) => /^\s*\{ key: "/.test(r));
    const eerste = regels.slice(0, 4);
    expect(eerste.map((r) => /key: "([a-z]+)"/.exec(r)?.[1])).toEqual(["logistiek", "retail", "horeca", "evenement"]);
    for (const r of eerste) {
      expect(r).toMatch(/voorbeeld: vt\("[^"]+"\)/);
      expect(r).toMatch(/voordeel: vt\("[^"]+"\)/);
      expect(r).not.toMatch(/€|\d+ ?(euro|uur|%)/);
    }
    // alleen voor werkers: /bedrijven houdt de korte omschrijving
    expect(branches).toContain('voor === "werkers" && b.voorbeeld && b.voordeel');
  });

  it("de andere branches staan achter 'Bekijk alle branches' (details: toetsenbord en zoekmachines)", () => {
    expect(branches).not.toContain('tx("Meer branches")');
    expect(branches).toContain('<details className="group mt-6 sm:mt-8">');
    expect(branches).toContain('tx("Bekijk alle branches")');
    expect(branches).toContain("overige.map((b) =>");
  });

  it("de voettekst: uitklappers onder lg, kolommen open vanaf lg, de nieuwsbrief onder de links", () => {
    const voet = lees("components/marketing/SiteFooter.tsx");
    expect(voet).toContain('<div className="divide-y divide-white/10 border-y border-white/10 lg:hidden">');
    expect(voet).toContain("<details key={`${col.titel}-${i}`} className=\"group\">");
    expect(voet).toContain("hidden gap-12 lg:grid");
    expect(voet.indexOf("kolommen.map(")).toBeLessThan(voet.indexOf('<NewsletterSignup source="footer" />'));
    expect(voet).toContain("min-h-12");
    expect(voet).toContain('<div className="flex flex-wrap gap-x-5 gap-y-2">');
  });

  it("de app op de voorpagina zonder de dubbele regel 'Nog geen account?' (op /app blijft hij)", () => {
    const app = lees("components/marketing/AppDownload.tsx");
    const regel = app.indexOf('tx("Nog geen account? {aanmaken}. Een bedrijf? {inloggen}.")');
    expect(app.lastIndexOf("{(standalone || alleenApp) && (", regel)).toBeGreaterThan(0);
  });

  it("de veegrij 'Zo werkt het' is met het toetsenbord te schuiven", () => {
    const uitleg = lees("components/marketing/WerkUitleg.tsx");
    const ol = uitleg.slice(uitleg.indexOf("<ol"), uitleg.indexOf(">", uitleg.indexOf("className=", uitleg.indexOf("<ol"))));
    expect(ol).toContain("tabIndex={0}");
    expect(ol).toContain('aria-label={tx("Zo werkt het")}');
  });

  it("het nieuwsbriefformulier koppelt de foutmelding aan het veld en heeft een vinkje van 20 px", () => {
    const form = lees("components/marketing/NewsletterSignup.tsx");
    expect(form).toContain('aria-describedby={foutBij === "vinkje" ? foutId : undefined}');
    expect(form).toContain('<p id={foutId} role="alert"');
    expect(form).toContain("h-5 w-5");
  });
});
