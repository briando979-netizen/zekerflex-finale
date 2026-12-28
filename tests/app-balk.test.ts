import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APPBALK_COOKIE, apparaatVan, balkOpPad } from "@/lib/marketing/app-balk";

// De balk "Download de ZekerFlex-app" bovenaan de site (27 dec 2026, eigenaar).
const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";

describe("app-balk: welk apparaat", () => {
  it("iPhone en iPad krijgen de App Store, Android de uitnodiging, de rest beide knoppen", () => {
    expect(apparaatVan(IPHONE)).toBe("iphone");
    expect(apparaatVan(IPHONE.replace("iPhone; CPU iPhone OS", "iPad; CPU OS"))).toBe("iphone");
    expect(apparaatVan(ANDROID)).toBe("android");
    expect(apparaatVan(WINDOWS)).toBe("computer");
    // iPadOS doet zich voor als Mac: dan beide knoppen, nooit alleen de verkeerde
    expect(apparaatVan(MAC)).toBe("computer");
    expect(apparaatVan("")).toBe("computer");
    expect(apparaatVan(null)).toBe("computer");
  });

  it("niet op /app zelf, wel op elke andere pagina", () => {
    expect(balkOpPad("/app")).toBe(false);
    expect(balkOpPad("/app/")).toBe(false);
    expect(balkOpPad("/")).toBe(true);
    expect(balkOpPad("/apps-en-integraties")).toBe(true);
    expect(balkOpPad("/werken-bij")).toBe(true);
    expect(balkOpPad(null)).toBe(true);
  });
});

describe("app-balk: op de site", () => {
  it("staat in de layout van de site boven de kop", () => {
    const layout = lees("app/(marketing)/layout.tsx");
    const balk = layout.indexOf("<AppBalk />");
    expect(balk).toBeGreaterThan(-1);
    expect(balk).toBeLessThan(layout.indexOf("<SiteHeader"));
  });

  it("niet in de apps zelf, niet na wegklikken, en de iPhone-knop gaat naar de App Store", () => {
    const server = lees("components/marketing/AppBalk.tsx");
    expect(server).toContain("if (await inEigenApp()) return null;");
    expect(server).toContain(`get(APPBALK_COOKIE)?.value === "1") return null;`);
    expect(server).toContain('featureEnabled("iphone-appstore")');
    expect(server).toContain("appStore ? APPSTORE_URL");
    const client = lees("components/marketing/AppBalkKlient.tsx");
    expect(client).toContain("document.cookie = `${APPBALK_COOKIE}=1;");
    expect(APPBALK_COOKIE).toBe("zf_appbalk");
  });

  it("Android gaat naar /app (de app staat nog niet openbaar in Google Play)", () => {
    const client = lees("components/marketing/AppBalkKlient.tsx");
    expect(client).toContain(`href={apparaat === "iphone" ? iphoneHref : "/app"}`);
    expect(client).not.toContain("play.google.com");
  });

  it("een smal scherm dat zich als computer meldt krijgt één knop, geen twee winkelknoppen (28 dec: titel liep erachter door)", () => {
    const client = lees("components/marketing/AppBalkKlient.tsx");
    expect(client).toContain('className="flex flex-shrink-0 items-center gap-2 max-sm:hidden"');
    expect(client).toMatch(/href="\/app"\s+className="[^"]*\bsm:hidden"/);
  });
});
