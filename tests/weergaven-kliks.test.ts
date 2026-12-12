import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ADMIN_HUBS } from "@/lib/admin/nav";
import { isBotUa, isExternDoel, leesCampagne, linkDoel, schoonBron, schoonLinkDoel } from "@/lib/analytics/link-doel";
import { herkomstSite, leesMeta, perBedrijf, perHerkomst, perKnop, perLink, perPagina, teltMee, totaal, type WeergaveRij } from "@/lib/analytics/weergaven-kern";

// Weergaven & kliks (12 dec 2026, eigenaar: "hoeveel kan je traceren kwa bedrijven, pagina's, links, met de weergaven
// en kliks ervan ... en anders bouw het in"): waar een link heen gaat, uit welke campagne een bezoek komt, en de
// tellingen per pagina, link, knop, herkomst en bedrijf.

const BASIS = "https://zekerflex.com/bedrijven?x=1";

describe("linkdoel: wat we van een aangeklikte link bewaren", () => {
  it("een link binnen ZekerFlex wordt alleen het pad, zonder zoekdeel of anker", () => {
    expect(linkDoel("/klus-plaatsen?van=home#top", BASIS)).toBe("/klus-plaatsen");
    expect(linkDoel("https://zekerflex.com/welkom", BASIS)).toBe("/welkom");
    expect(linkDoel("prijzen", "https://zekerflex.com/bedrijven/")).toBe("/bedrijven/prijzen");
  });

  it("een link naar buiten wordt de site plus het pad, zonder www en zonder zoekdeel", () => {
    expect(linkDoel("https://play.google.com/store/apps/details?id=com.zekerflex.app", BASIS)).toBe("play.google.com/store/apps/details");
    expect(linkDoel("https://www.tiktok.com/@zekerflex", BASIS)).toBe("tiktok.com/@zekerflex");
    expect(linkDoel("https://example.org/", BASIS)).toBe("example.org");
  });

  it("mail, telefoon en WhatsApp: alleen het soort of de site, nooit het adres of nummer", () => {
    expect(linkDoel("mailto:jan@voorbeeld.nl?subject=Hoi", BASIS)).toBe("mailto");
    expect(linkDoel("tel:+31612345678", BASIS)).toBe("tel");
    expect(linkDoel("sms:+31612345678", BASIS)).toBe("sms");
    expect(linkDoel("https://wa.me/31612345678?text=hallo", BASIS)).toBe("wa.me");
    expect(linkDoel("https://voorbeeld.nl/bel/0612345678", BASIS)).toBe("voorbeeld.nl");
    expect(linkDoel("https://voorbeeld.nl/u/jan@voorbeeld.nl", BASIS)).toBe("voorbeeld.nl");
  });

  it("een token of id in het pad wordt :id; een intern pad met iets persoonlijks valt weg", () => {
    expect(linkDoel("/review/AbCdEfGhIjKlMnOpQrStUvWx", BASIS)).toBe("/review/:id");
    expect(linkDoel("/dashboard/klussen/cmabcdefghijklmnopqrstuvw", BASIS)).toBe("/dashboard/klussen/:id");
    expect(linkDoel("/zoek/0612345678", BASIS)).toBeNull();
  });

  it("geen doel bij een anker, dezelfde pagina, javascript: of een kapotte link", () => {
    expect(linkDoel("#prijzen", BASIS)).toBeNull();
    expect(linkDoel("/bedrijven?tab=2", BASIS)).toBeNull();
    expect(linkDoel("javascript:void(0)", BASIS)).toBeNull();
    expect(linkDoel("", BASIS)).toBeNull();
    expect(linkDoel(null, BASIS)).toBeNull();
    expect(linkDoel("/x", "geen adres")).toBeNull();
  });

  it("de server neemt alleen de vaste vorm aan", () => {
    for (const goed of ["/klus-plaatsen", "/review/:id", "play.google.com/store/apps/details", "tiktok.com/@zekerflex", "wa.me", "mailto", "tel", "sms"]) {
      expect(schoonLinkDoel(goed), goed).toBe(goed);
    }
    for (const fout of ["/x?token=abc", "/x#y", "jan@voorbeeld.nl", "voorbeeld.nl/u/jan@voorbeeld.nl", "/bel/0612345678", "/review/AbCdEfGhIjKlMnOpQrStUvWx", "met spatie", "", "a".repeat(200), 12, null, { a: 1 }]) {
      expect(schoonLinkDoel(fout), String(fout)).toBeNull();
    }
    expect(isExternDoel("/welkom")).toBe(false);
    expect(isExternDoel("play.google.com/store")).toBe(true);
    expect(isExternDoel("mailto")).toBe(true);
  });
});

describe("campagne: de code van een gedeelde link", () => {
  it("leest utm_source en utm_campaign, alleen in codevorm", () => {
    expect(leesCampagne("?utm_source=TikTok&utm_campaign=kerst-2026&naam=Jan")).toEqual({ bron: "tiktok", campagne: "kerst-2026" });
    expect(leesCampagne("?utm_source=jan@voorbeeld.nl")).toEqual({});
    expect(leesCampagne("?utm_source=een%20zin%20met%20spaties")).toEqual({});
    expect(leesCampagne("")).toEqual({});
    expect(leesCampagne(null)).toEqual({});
  });

  it("schoonBron weigert alles wat geen korte code is", () => {
    expect(schoonBron("instagram")).toBe("instagram");
    expect(schoonBron("QR_folder")).toBe("qr_folder");
    expect(schoonBron("a".repeat(41))).toBeNull();
    expect(schoonBron("06 12345678")).toBeNull();
    expect(schoonBron(5)).toBeNull();
  });
});

describe("scripts en zoekmachines", () => {
  it("herkent headless browsers, zoekmachines en scripts; een gewone browser niet", () => {
    for (const ua of ["Mozilla/5.0 HeadlessChrome/157.0", "Mozilla/5.0 (compatible; Googlebot/2.1)", "Mozilla/5.0 (compatible; bingbot/2.0)", "curl/8.4.0", "python-requests/2.31", "Mozilla/5.0 Chrome-Lighthouse"]) {
      expect(isBotUa(ua), String(ua)).toBe(true);
    }
    expect(isBotUa("")).toBe(false);
    expect(isBotUa(null)).toBe(false);
    for (const ua of ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"]) {
      expect(isBotUa(ua), ua).toBe(false);
    }
  });
});

const T = (min: number) => new Date(Date.UTC(2026, 11, 12, 10, min));
function rij(over: Partial<WeergaveRij>): WeergaveRij {
  return { type: "PAGEVIEW", path: "/", sessionId: "s1", userId: null, label: null, naar: null, bron: null, campagne: null, referrerHost: null, bot: false, at: T(0), ...over };
}

describe("tellingen", () => {
  it("scripts, eigen accounts, beheerschermen en servergebeurtenissen tellen niet mee", () => {
    const eigen = new Set(["admin1"]);
    expect(teltMee(rij({}), eigen)).toBe(true);
    expect(teltMee(rij({ userId: "werker1", path: "/dashboard/klussen" }), eigen)).toBe(true);
    expect(teltMee(rij({ bot: true }), eigen)).toBe(false);
    expect(teltMee(rij({ userId: "admin1" }), eigen)).toBe(false);
    expect(teltMee(rij({ path: "/admin/meetkamer" }), eigen)).toBe(false);
    expect(teltMee(rij({ path: "/administratie" }), eigen)).toBe(true);
    expect(teltMee(rij({ sessionId: "server" }), eigen)).toBe(false);
  });

  it("per pagina: weergaven, bezoeken (sessies), kliks en kliks per 100", () => {
    const uit = perPagina([
      rij({ path: "/bedrijven", sessionId: "a", at: T(1) }),
      rij({ path: "/bedrijven", sessionId: "a", at: T(2) }),
      rij({ path: "/bedrijven", sessionId: "b", at: T(3) }),
      rij({ path: "/bedrijven", sessionId: "b", type: "CLICK", label: "Plaats je klus", at: T(4) }),
      rij({ path: "/", sessionId: "a" }),
      rij({ path: "/", sessionId: "a", type: "INTERACTION", label: "scroll:50" }),
      rij({ path: "/alleen-klik", type: "CLICK", label: "x" }),
    ]);
    expect(uit[0]).toEqual({ path: "/bedrijven", weergaven: 3, bezoeken: 2, kliks: 1, klikPer100: 33, laatst: T(4) });
    expect(uit[1]).toMatchObject({ path: "/", weergaven: 1, bezoeken: 1, kliks: 0, klikPer100: 0 });
    expect(uit[2]).toMatchObject({ path: "/alleen-klik", weergaven: 0, kliks: 1, klikPer100: null });
  });

  it("per link: kliks, bezoeken en de pagina waar het vaakst geklikt is", () => {
    const uit = perLink([
      rij({ type: "CLICK", path: "/", naar: "play.google.com/store/apps/details", sessionId: "a", at: T(1) }),
      rij({ type: "CLICK", path: "/app", naar: "play.google.com/store/apps/details", sessionId: "a", at: T(2) }),
      rij({ type: "CLICK", path: "/app", naar: "play.google.com/store/apps/details", sessionId: "b", at: T(3) }),
      rij({ type: "CLICK", path: "/", naar: "/welkom", sessionId: "c" }),
      rij({ type: "CLICK", path: "/", label: "Menu" }),
      rij({ type: "PAGEVIEW", path: "/", naar: "/telt-niet" }),
    ]);
    expect(uit).toHaveLength(2);
    expect(uit[0]).toEqual({ doel: "play.google.com/store/apps/details", extern: true, kliks: 3, bezoeken: 2, vanaf: "/app", paginas: 2, laatst: T(3) });
    expect(uit[1]).toMatchObject({ doel: "/welkom", extern: false, kliks: 1, bezoeken: 1, vanaf: "/", paginas: 1 });
  });

  it("per knop: de tekst per pagina, meeste kliks eerst, begrensd", () => {
    const uit = perKnop([
      rij({ type: "CLICK", path: "/", label: "Aanmelden", sessionId: "a" }),
      rij({ type: "CLICK", path: "/", label: "Aanmelden", sessionId: "b" }),
      rij({ type: "CLICK", path: "/bedrijven", label: "Aanmelden", sessionId: "a" }),
      rij({ type: "CLICK", path: "/", label: null }),
    ]);
    expect(uit).toEqual([
      { path: "/", label: "Aanmelden", kliks: 2, bezoeken: 2 },
      { path: "/bedrijven", label: "Aanmelden", kliks: 1, bezoeken: 1 },
    ]);
    expect(perKnop(uit.map((k) => rij({ type: "CLICK", path: k.path, label: k.label })), 1)).toHaveLength(1);
  });

  it("per herkomst: campagne en site, één keer per bezoek, de eigen site telt niet", () => {
    const uit = perHerkomst(
      [
        rij({ sessionId: "a", bron: "tiktok", campagne: "kerst", referrerHost: "www.tiktok.com" }),
        rij({ sessionId: "a", bron: "tiktok", campagne: "kerst", referrerHost: "www.tiktok.com" }),
        rij({ sessionId: "b", bron: "tiktok", referrerHost: "zekerflex.com" }),
        rij({ sessionId: "c", referrerHost: "google.com" }),
        rij({ sessionId: "d", referrerHost: "google.com" }),
        rij({ sessionId: "e", type: "CLICK", bron: "telt-niet" }),
      ],
      ["zekerflex.com"],
    );
    expect(uit).toEqual([
      { naam: "google.com", soort: "site", bezoeken: 2 },
      { naam: "tiktok", soort: "campagne", bezoeken: 1 },
      { naam: "tiktok / kerst", soort: "campagne", bezoeken: 1 },
      { naam: "tiktok.com", soort: "site", bezoeken: 1 },
    ]);
  });

  it("herkomst: inloggen, betalen en de eigen app zijn geen herkomst; mobiele varianten horen bij de site", () => {
    const eigen = new Set(["zekerflex.com"]);
    for (const host of ["accounts.google.com", "checkout.stripe.com", "appleid.apple.com", "com.zekerflex.app", "zekerflex.com", "www.zekerflex.com", "", null]) {
      expect(herkomstSite(host, eigen), String(host)).toBeNull();
    }
    expect(herkomstSite("m.facebook.com", eigen)).toBe("facebook.com");
    expect(herkomstSite("lm.facebook.com", eigen)).toBe("facebook.com");
    expect(herkomstSite("l.instagram.com", eigen)).toBe("instagram.com");
    expect(herkomstSite("WWW.Google.com", eigen)).toBe("google.com");
    expect(herkomstSite("com.google.android.gm", eigen)).toBe("com.google.android.gm");
    const uit = perHerkomst(
      [
        rij({ sessionId: "a", referrerHost: "m.facebook.com" }),
        rij({ sessionId: "b", referrerHost: "lm.facebook.com" }),
        rij({ sessionId: "b", referrerHost: "facebook.com" }),
        rij({ sessionId: "c", referrerHost: "accounts.google.com" }),
        rij({ sessionId: "d", referrerHost: "checkout.stripe.com" }),
      ],
      ["zekerflex.com"],
    );
    expect(uit).toEqual([{ naam: "facebook.com", soort: "site", bezoeken: 2 }]);
  });

  it("per bedrijf: het gebruik van de accounts van dat bedrijf", () => {
    const leden = new Map([["u1", ["t1"]], ["u2", ["t1", "t2"]]]);
    const uit = perBedrijf(
      [
        rij({ userId: "u1", sessionId: "a", path: "/werkgever", at: T(1) }),
        rij({ userId: "u1", sessionId: "a", path: "/werkgever", type: "CLICK", label: "Klus plaatsen", at: T(2) }),
        rij({ userId: "u2", sessionId: "b", path: "/werkgever/klussen", at: T(5) }),
        rij({ userId: "werker", sessionId: "c" }),
        rij({ userId: null, sessionId: "d" }),
      ],
      leden,
    );
    expect(uit.get("t1")).toEqual({ tenantId: "t1", weergaven: 2, kliks: 1, bezoeken: 2, accounts: 2, laatst: T(5) });
    expect(uit.get("t2")).toEqual({ tenantId: "t2", weergaven: 1, kliks: 0, bezoeken: 1, accounts: 1, laatst: T(5) });
    expect(uit.size).toBe(2);
  });

  it("totaal en het lezen van de meta", () => {
    expect(
      totaal([
        rij({ sessionId: "a" }),
        rij({ sessionId: "a" }),
        rij({ sessionId: "b" }),
        rij({ type: "CLICK", label: "Menu" }),
        rij({ type: "CLICK", naar: "/welkom" }),
        rij({ type: "CLICK", naar: "mailto" }),
      ]),
    ).toEqual({ weergaven: 3, bezoeken: 2, kliks: 3, linkKliks: 2, externeKliks: 1 });
    expect(leesMeta({ naar: "/welkom", bron: "tiktok", campagne: "kerst", bot: true })).toEqual({ naar: "/welkom", bron: "tiktok", campagne: "kerst", bot: true });
    expect(leesMeta({ naar: 5, bot: "ja" })).toEqual({ naar: null, bron: null, campagne: null, bot: false });
    expect(leesMeta(null)).toEqual({ naar: null, bron: null, campagne: null, bot: false });
  });
});

describe("weergaven & kliks: in het beheer en in de beacon", () => {
  it("staat in het menu onder Mensen & bedrijven en vraagt om een platformbeheerder", () => {
    const hub = ADMIN_HUBS.find((h) => h.pages.some((p) => p.href === "/admin/weergaven"));
    expect(hub?.id).toBe("mensen");
    expect(readFileSync("app/admin/weergaven/page.tsx", "utf8")).toContain('hasRole(principal, "PLATFORM_ADMIN")');
  });

  it("de beacon stuurt het linkdoel niet vanaf beheerschermen of de chat, en de campagne alleen bij de eerste pagina", () => {
    const beacon = readFileSync("components/analytics/AnalyticsBeacon.tsx", "utf8");
    expect(beacon).toContain('const link = isBeheerPad(pad) ? null : el.closest<HTMLAnchorElement>("a[href]");');
    expect(beacon).toContain("const campagne = lastPath.current === null ? leesCampagne(location.search) : {};");
  });

  it("de server schoont naar, bron en campagne en bepaalt zelf wat een script is", () => {
    const track = readFileSync("lib/analytics/track.ts", "utf8");
    expect(track).toContain("schoonLinkDoel(m.naar)");
    expect(track).toContain("schoonBron(m[sleutel])");
    expect(track).toContain("delete m.bot;");
    expect(track).toContain("isBotUa(ctx.userAgent)");
  });
});
