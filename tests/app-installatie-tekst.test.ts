import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { installRegel } from "@/lib/app-vereist";
import { FREELANCER_DICTS } from "@/lib/i18n/freelancer";
import { SITE_LADERS } from "@/lib/i18n/gen/site-index";

// 23 nov 2026 (eigenaar, na het bekijken van de live site): geen woord "test" in kopjes, badges en korte regels rond het
// installeren van de app. Het moet wel waar blijven: de app staat in de EU nog niet in de App Store (iPhone: uitnodiging via
// TestFlight) en Android zit in een besloten groep. In de uitleg-stappen mogen de echte productnamen staan, want de werker
// moet ze kunnen vinden.

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");
const TEST = /test|тест/i;

describe("de korte installatieregel", () => {
  it("zegt: installeer met een uitnodiging, of open ZekerFlex gewoon in je browser", () => {
    expect(installRegel({ appStore: false, alleenApp: false })).toBe("iPhone en Android: installeer met een uitnodiging, of open ZekerFlex gewoon in je browser");
  });

  it("noemt de browser niet als de werker-omgeving alleen in de app mag (vlag werker-alleen-app aan)", () => {
    expect(installRegel({ appStore: false, alleenApp: true })).toBe("iPhone en Android: installeer met een uitnodiging");
  });

  it("gaat alleen over Android als de iPhone-app gewoon in de App Store staat", () => {
    expect(installRegel({ appStore: true, alleenApp: false })).toBe("Android: installeer met een uitnodiging, of open ZekerFlex gewoon in je browser");
    expect(installRegel({ appStore: true, alleenApp: true })).toBe("Android: installeer met een uitnodiging");
  });

  it("heeft het woord test niet, en belooft geen gewone winkelinstallatie of 'binnenkort'", () => {
    for (const appStore of [true, false]) {
      for (const alleenApp of [true, false]) {
        const regel = installRegel({ appStore, alleenApp });
        expect(regel).not.toMatch(TEST);
        expect(regel).not.toMatch(/binnenkort|download in de app store/i);
      }
    }
  });
});

describe("AppDownload (voorpagina, /flexwerk en /app)", () => {
  const bron = lees("components/marketing/AppDownload.tsx");

  // 27 dec 2026 (eigenaar): geen knop "Installeer de app" (de webapp op het beginscherm) meer; werkers installeren de echte apps
  it("heeft geen knop voor de webapp, alleen de App Store en Google Play", () => {
    expect(bron).not.toMatch(/InstallAppButton|beforeinstallprompt|Installeer de app/);
    expect(bron).toContain("<AppleBadge store={appStore} />");
    expect(bron).toContain("<PlayBadge />");
    const kaart = lees("components/app/AppInstallatie.tsx");
    expect(kaart).not.toMatch(/beforeinstallprompt|snelKop|installeerKnop/);
    expect(kaart).toContain("APPSTORE_URL");
    expect(kaart).toContain("PLAY_TEST_URL");
  });

  it("gebruikt de korte regel (ook op /app zelf) en een link naar de uitleg op /app", () => {
    expect(bron.split("installRegel({ appStore, alleenApp })")).toHaveLength(3);
    expect(bron).toMatch(/<Link href="\/app"[^>]*>\s*\{tx\("zo werkt het"\)\}\s*<\/Link>/);
  });

  it("heeft geen woord test in de badges en de kopjes van de uitleg", () => {
    const badges = [...bron.matchAll(/tracking-wide text-brand-mint">([^<]+)<\/span>\s*<span className="block text-sm font-bold">([^<]+)<\/span>/g)];
    expect(badges).toHaveLength(2);
    for (const b of badges) {
      expect(b[1], "bovenregel van de badge").not.toMatch(TEST);
      expect(b[2], "onderregel van de badge").not.toMatch(TEST);
    }
    const kopjes = [...bron.matchAll(/font-semibold text-white">([^<]+)<\/p>/g)].map((m) => (m[1] ?? "").replace(/^\{tx\("(.*)"\)\}$/, "$1"));
    expect(kopjes).toEqual(["iPhone: installeer met een uitnodiging", "Android: installeer met een uitnodiging"]);
  });

  it("noemt de echte productnamen wel in de uitleg-stappen", () => {
    expect(bron).toContain("Installeer de gratis app TestFlight uit de App Store.");
    expect(bron).toContain('<em>{tx("Word tester")}</em>');
  });

  // de site in elke taal (28 nov): ook de vertaling van een badge of kopje zegt nergens "test"
  it("ook vertaald staat het woord test niet in de badges, de kopjes en de korte link", async () => {
    const zinnen = ["Installeren met uitnodiging", "iPhone: installeer met een uitnodiging", "Android: installeer met een uitnodiging", "zo werkt het"];
    expect(Object.keys(SITE_LADERS).length).toBeGreaterThan(0);
    for (const [taal, laad] of Object.entries(SITE_LADERS)) {
      const { vertaling } = await laad();
      for (const zin of zinnen) {
        const v = vertaling[zin];
        expect(v, `${taal}: ${zin}`).toBeDefined();
        expect(v, `${taal}: ${zin}`).not.toMatch(/test|тест|τεστ/i);
      }
    }
  });

  it("zegt dat de browser kan, alleen via de vlag (niet vast), en belooft niets over bedrijven die klussen plaatsen", () => {
    expect(bron).toContain("alleenApp");
    expect(bron).not.toMatch(/Je kunt ook gewoon in de browser beginnen/);
    expect(bron).not.toMatch(/bedrijven plaatsen|eerste bedrijven|plaatsen nu klussen/i);
  });
});

describe("het installatiescherm en de kaart in de werker-app (vijf talen)", () => {
  it("kopjes, knoppen en kaart hebben het woord test niet; de iPhone gaat naar de App Store, Android naar Google Play", () => {
    for (const [taal, d] of Object.entries(FREELANCER_DICTS)) {
      const t = d.appVereist;
      for (const k of ["kop", "winkelKop", "winkelKopIphone", "groepStap", "android", "iphoneWinkel", "kaartKop", "kaartHoe", "kaartTekst"] as const) {
        expect(t[k], `${taal} ${k}`).not.toMatch(TEST);
      }
      expect(t.androidUitleg, `${taal} androidUitleg`).not.toMatch(TEST);
      // 26 dec 2026: de iPhone-app staat in de App Store; geen TestFlight-uitnodiging meer op het scherm
      for (const k of ["winkelKopIphone", "iphoneWinkel", "iphoneWinkelUitleg"] as const) {
        expect(t[k], `${taal} ${k}`).toContain("App Store");
        expect(t[k], `${taal} ${k}`).not.toContain("TestFlight");
      }
      expect(t.android, `${taal} android`).toContain("Google Play");
    }
  });

  it("de koppen verschillen per taal (geen Nederlands in de andere talen)", () => {
    const nl = FREELANCER_DICTS.nl.appVereist;
    for (const [taal, d] of Object.entries(FREELANCER_DICTS)) {
      if (taal === "nl") continue;
      for (const k of ["winkelKop", "winkelKopIphone", "groepStap", "iphoneWinkel", "androidUitleg", "iphoneWinkelUitleg"] as const) {
        expect(d.appVereist[k], `${taal} ${k}`).not.toBe(nl[k]);
      }
    }
  });

  it("de Nederlandse tekst zegt wat er waar is: uitnodiging, Google-groep, geen winkelbelofte", () => {
    const nl = FREELANCER_DICTS.nl.appVereist;
    expect(nl.winkelKop).toBe("Installeer met een uitnodiging");
    expect(nl.groepStap).toBe("Android stap 1: word lid van de Google-groep");
    expect(nl.winkelKopIphone).toBe("Download de app in de App Store");
    expect(nl.iphoneWinkel).toBe("iPhone: download in de App Store");
    for (const tekst of [nl.winkelKop, nl.groepStap, nl.android, nl.androidUitleg, nl.winkelKopIphone, nl.iphoneWinkel, nl.iphoneWinkelUitleg]) {
      expect(tekst).not.toMatch(/binnenkort/i);
    }
  });
});

describe("andere plekken waar de werker de installatieregel ziet", () => {
  it("de menutegel en de linkpagina noemen geen testversie", () => {
    for (const f of ["lib/marketing/site-nav.ts", "lib/marketing/aanbod.ts", "app/links/page.tsx"]) {
      const regels = lees(f).split("\n").filter((r) => /Download de app/.test(r));
      expect(regels.length, f).toBeGreaterThan(0);
      for (const r of regels) expect(r, f).not.toMatch(/test|tester|testgroep/i);
    }
  });
});
