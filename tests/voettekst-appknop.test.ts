import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APPSTORE_URL } from "@/lib/marketing/app-links";

// 25 dec 2026 (eigenaar: "precies zo als Temper ... die talen ... en die apps ... en de socials"): onderaan de voettekst een
// balk met links het logo en de taalkeuze, rechts de sociale media en de app-knoppen.

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

describe("de onderste balk van de voettekst", () => {
  const voet = lees("components/marketing/SiteFooter.tsx");
  const knoppen = lees("components/marketing/AppKnoppen.tsx");

  it("heeft het logo, de taalkeuze met het land, de sociale media en de app-knoppen", () => {
    expect(voet).toContain("<LogoGlyph");
    expect(voet).toContain('<SiteTaalKiezer land={tx("Nederland")} />');
    expect(voet).toContain("<SocialLinks los />");
    expect(voet).toContain("{appStore ? <AppStoreKnop /> : null}");
    expect(voet).toContain("<GooglePlayKnop />");
    // het logo en de sociale media staan alleen nog onderaan, niet meer boven de kolommen
    expect(voet.match(/<LogoGlyph/g)).toHaveLength(1);
    expect(voet.match(/<SocialLinks/g)).toHaveLength(1);
  });

  it("toont de app-knoppen niet in de apps zelf, en de App Store-knop alleen met de vlag iphone-appstore", () => {
    expect(voet).toContain("const inApp = (await inAndroidApp()) || (await inIosApp());");
    expect(voet).toContain('const appStore = !inApp && (await featureEnabled("iphone-appstore").catch(() => false));');
    expect(voet).toContain("{inApp ? null : (");
  });

  it("de App Store-knop gaat naar de Nederlandse App Store-pagina, in een nieuw tabblad", () => {
    expect(APPSTORE_URL).toBe("https://apps.apple.com/nl/app/zekerflex/id6832775836");
    expect(knoppen).toContain("href={APPSTORE_URL}");
    expect(knoppen).toContain('rel="noopener noreferrer"');
  });

  it("de Google Play-knop is eerlijk: de app staat daar nog niet openbaar, dus 'met uitnodiging' en naar /app", () => {
    expect(knoppen).toContain('<Link href="/app" className={KNOP}>');
    expect(knoppen).toContain('tx("Installeren met uitnodiging")');
    expect(knoppen).not.toMatch(/play\.google\.com/);
    expect(knoppen).not.toMatch(/ontdek het op|get it on/i);
  });

  it("de knop op /app en de voorpagina gebruikt hetzelfde App Store-adres", () => {
    const download = lees("components/marketing/AppDownload.tsx");
    expect(download).toContain('import { APPSTORE_URL } from "@/lib/marketing/app-links";');
    expect(download).not.toContain("apps.apple.com");
  });
});
