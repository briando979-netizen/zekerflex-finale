import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APPSTORE_URL } from "@/lib/marketing/app-links";

// 25 dec 2026 (eigenaar: "zelfde als Temper", en "echt wel, de iPhone staat live"): de App Store-knop staat in de voettekst,
// onder het logo. Alleen de iPhone, want de Android-app staat nog niet openbaar in Google Play.

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

describe("de App Store-knop in de voettekst", () => {
  const voet = lees("components/marketing/SiteFooter.tsx");
  const knop = lees("components/marketing/AppStoreKnop.tsx");

  it("gaat naar de Nederlandse App Store-pagina van ZekerFlex, in een nieuw tabblad", () => {
    expect(APPSTORE_URL).toBe("https://apps.apple.com/nl/app/zekerflex/id6832775836");
    expect(knop).toContain("href={APPSTORE_URL}");
    expect(knop).toContain('rel="noopener noreferrer"');
  });

  it("staat alleen met de vlag iphone-appstore aan, en niet in de apps zelf", () => {
    expect(voet).toContain('featureEnabled("iphone-appstore").catch(() => false)');
    expect(voet).toContain("!(await inAndroidApp()) && !(await inIosApp())");
    expect(voet).toContain("{appKnop ? <AppStoreKnop");
  });

  it("linkt niet naar Google Play (de Android-app is daar nog niet openbaar)", () => {
    expect(voet).not.toMatch(/play\.google\.com/);
    expect(knop).not.toMatch(/play\.google\.com/);
  });

  it("de knop op /app en de voorpagina gebruikt hetzelfde adres", () => {
    const download = lees("components/marketing/AppDownload.tsx");
    expect(download).toContain('import { APPSTORE_URL } from "@/lib/marketing/app-links";');
    expect(download).not.toContain("apps.apple.com");
  });
});
