import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { binnenNederland, maakZoeklocatie } from "@/lib/worker/zoeklocatie-kern";
import { START_SCHERM_SINDS, startSchermTonen } from "@/lib/onboarding/werker-poort";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";
import { FREELANCER_DICTS } from "@/lib/i18n/freelancer";
import { kvkAntwoordVan, nlPostcode, werkvormNaAntwoord, WERKVORMEN_MET_KVK } from "@/lib/onboarding/kvk-vraag";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

// 20 nov 2026: de start van een nieuwe werker als twee volschermstappen, zoals de app van YoungOnes (eigenaar: "precies
// zoals YoungOnes, alleen de chat blijft"): waar wil je klussen doen (plaats of huidige locatie), in welke branches.

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

describe("zoeklocatie (puur)", () => {
  it("neemt een plaats in Nederland met een naam, afgerond op vijf decimalen", () => {
    expect(maakZoeklocatie({ lat: 52.3702157, lng: 4.8951679, label: "  Amsterdam " })).toEqual({ lat: 52.37022, lng: 4.89517, label: "Amsterdam" });
    expect(binnenNederland(53.2194, 6.5665)).toBe(true);
  });
  it("neemt elke plaats ter wereld (7 dec 2026, eigenaar: aanmelden kan overal)", () => {
    expect(maakZoeklocatie({ lat: 48.8566, lng: 2.3522, label: "Parijs" })).toEqual({ lat: 48.8566, lng: 2.3522, label: "Parijs" });
    expect(maakZoeklocatie({ lat: 5.852, lng: -55.2038, label: "Paramaribo" })?.label).toBe("Paramaribo");
    expect(maakZoeklocatie({ lat: -33.8688, lng: 151.2093, label: "Sydney" })?.label).toBe("Sydney");
  });
  it("weigert wat geen plaats is: een punt dat niet bestaat, zonder naam, geen getallen, geen object", () => {
    expect(maakZoeklocatie({ lat: 95, lng: 2.3522, label: "Nergens" })).toBeNull();
    expect(maakZoeklocatie({ lat: 10, lng: 200, label: "Nergens" })).toBeNull();
    expect(maakZoeklocatie({ lat: 0, lng: 0, label: "Nul" })).toBeNull();
    expect(maakZoeklocatie({ lat: 52.37, lng: 4.9, label: "   " })).toBeNull();
    expect(maakZoeklocatie({ lat: "52.37", lng: 4.9, label: "Amsterdam" })).toBeNull();
    expect(maakZoeklocatie({ lat: Number.NaN, lng: 4.9, label: "Amsterdam" })).toBeNull();
    expect(maakZoeklocatie(null)).toBeNull();
    expect(maakZoeklocatie("Amsterdam")).toBeNull();
  });
  it("kapt een te lange naam af", () => {
    expect(maakZoeklocatie({ lat: 52.37, lng: 4.9, label: "x".repeat(300) })?.label.length).toBe(120);
  });
  it("valt onder het wissen van gegevens (AVG)", () => {
    expect(ERASABLE_KV_PREFIXES).toContain("werker-zoeklocatie:");
  });
});

describe("wie het startscherm ziet", () => {
  const nieuw = new Date(START_SCHERM_SINDS + 3_600_000);
  const oud = new Date(START_SCHERM_SINDS - 3_600_000);
  it("alleen een nieuw account dat nog geen branches koos en nog niet klaar is", () => {
    expect(startSchermTonen({ klaar: false, brancheKeuze: null }, nieuw)).toBe(true);
    expect(startSchermTonen({ klaar: false, brancheKeuze: { alle: true, branches: [] } }, nieuw)).toBe(false);
    expect(startSchermTonen({ klaar: true, brancheKeuze: null }, nieuw)).toBe(false);
    expect(startSchermTonen({ klaar: false, brancheKeuze: null }, oud)).toBe(false);
    expect(startSchermTonen({ klaar: false, brancheKeuze: null }, null)).toBe(false);
  });
  it("Ontdekken stuurt zo'n account door, de shell toont er geen balken, en de pagina bestaat", () => {
    expect(lees("app/dashboard/klussen/page.tsx")).toContain('if (poort && startSchermTonen(poort, poort.aangemeldOp)) redirect("/dashboard/start");');
    expect(lees("components/app/FreelancerShell.tsx")).toContain('pathname === "/dashboard/start"');
    const pagina = lees("app/dashboard/start/page.tsx");
    expect(pagina).toContain("<StartSchermen");
    expect(pagina).toContain('redirect("/dashboard/klussen")');
  });
  it("het scherm vraagt nooit vanzelf om de locatie en bewaart via de eigen routes", () => {
    const s = lees("components/app/StartSchermen.tsx");
    expect(s).toContain("navigator.geolocation.getCurrentPosition");
    expect(s).not.toMatch(/useEffect\([^)]*getCurrentPosition/);
    expect(s).toContain('fetch("/api/me/zoeklocatie"');
    expect(s).toContain('fetch("/api/me/branches"');
    expect(s).toContain('role="progressbar"');
    expect(s.match(/role="alert"/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    // alleen een client-veilig, puur bestand voor de vorm van de plaats
    expect(s).toContain('from "@/lib/worker/zoeklocatie-kern"');
    expect(s).not.toContain('from "@/lib/worker/zoeklocatie"');
  });
  it("de teksten in vijf talen", () => {
    for (const [taal, d] of Object.entries(FREELANCER_DICTS)) {
      for (const k of ["locatieUitleg", "locatieVerder", "locatiePlaceholder", "brancheTitel", "brancheProfielAan", "terugKnop", "kvkVraag", "kvkJa", "kvkJaUitleg", "kvkNee", "kvkNeeUitleg", "kvkSoort"] as const) {
        expect(d.start[k].length, `${taal} ${k}`).toBeGreaterThan(1);
        if (taal !== "nl" && !["terugKnop", "kvkNee"].includes(k)) expect(d.start[k], `${taal} ${k}`).not.toBe(FREELANCER_DICTS.nl.start[k]);
      }
      expect(d.start.locatieVerder).toContain("{plaats}");
      // "Flexwerker" stuurde wie geen KVK heeft nog naar Uitzendkracht: dat doet nu de vraag "Heb je een KVK-nummer?"
      expect(d.start.kinds.flexwerker[1], taal).not.toMatch(/Uitzendkracht|Agency worker|tymczasowy|temporar|Тимчасовий/);
    }
    // 22 nov 2026 (gebruikersonderzoek punt 6): "Verder", niet "Maak een profiel aan"
    expect(FREELANCER_DICTS.nl.start.brancheProfielAan).toBe("Verder");
  });
});

describe("één keer vragen, één voortgang (22 nov 2026, gebruikersonderzoek punt 6 en 7)", () => {
  it("de werkvorm als vraag: Nee = uitzendkracht, Ja = daarna zzp'er of flexwerker; de opgeslagen waarden blijven gelijk", () => {
    expect(werkvormNaAntwoord("nee", null)).toBe("uitzendkracht");
    expect(werkvormNaAntwoord("nee", "zzp")).toBe("uitzendkracht");
    expect(werkvormNaAntwoord("ja", null)).toBeNull();
    expect(werkvormNaAntwoord("ja", "zzp")).toBe("zzp");
    expect(werkvormNaAntwoord("ja", "flexwerker")).toBe("flexwerker");
    expect(werkvormNaAntwoord(null, "zzp")).toBeNull();
    expect(kvkAntwoordVan("uitzendkracht")).toBe("nee");
    expect(kvkAntwoordVan("flexwerker")).toBe("ja");
    expect(kvkAntwoordVan(null)).toBeNull();
    expect(WERKVORMEN_MET_KVK).toEqual(["zzp", "flexwerker"]);
  });

  it("herkent een Nederlandse postcode (die meteen de thuisbasis is)", () => {
    expect(nlPostcode("9712 hn")).toBe("9712HN");
    expect(nlPostcode(" 1011AB ")).toBe("1011AB");
    expect(nlPostcode("Groningen")).toBeNull();
    expect(nlPostcode("0123AB")).toBeNull();
    expect(nlPostcode("1234SS")).toBeNull();
  });

  it("het startscherm vraagt plaats, werkvorm en branches met de voortgang van de hele aanmelding, en 'Verder' gaat naar je gegevens", () => {
    const s = lees("components/app/StartSchermen.tsx");
    expect(s).toContain('fetch("/api/me/richting"');
    expect(s).toContain("POORT_STAPPEN.map((p, i)");
    expect(s).toContain("aria-valuemax={POORT_STAPPEN.length}");
    expect(s).toContain('router.push(doel === "profiel" ? "/dashboard/verificatie" : "/dashboard/klussen")');
    expect(s).not.toContain("#werker-start-titel");
    // een getypte postcode wordt ook de thuisbasis, via dezelfde route als "Bewaar en ga later verder"
    expect(s).toContain('body.set("identityMethod", "bewaren")');
    expect(lees("app/dashboard/start/page.tsx")).toContain("workerKind={fiscal?.workerKind ?? null}");
  });

  it("Je gegevens slaat 'Waar woon je?' over als de postcode al bekend is en er geen KVK-vraag is", () => {
    const f = lees("components/app/OnboardingForm.tsx");
    expect(f).toContain('setStap(woonKlaar && !requireKvk && stappen.includes("id") ? "id" : "woon");');
    expect(lees("app/dashboard/verificatie/page.tsx")).toContain("woonKlaar={woonKlaar}");
  });

  it("de knop Digitale ID-wallet staat alleen bij de ID-check, buiten het formulier (hij heeft een eigen <form>)", () => {
    const pagina = lees("app/dashboard/verificatie/page.tsx");
    expect(pagina).toContain("wallet={walletAan ? <WalletVerifyButton requireKvk={!isUitzend} /> : null}");
    expect(pagina.match(/<WalletVerifyButton/g)).toHaveLength(1);
    const f = lees("components/app/OnboardingForm.tsx");
    const knop = f.indexOf('{stap === "id" && wallet ?');
    expect(knop).toBeGreaterThan(f.indexOf("</form>"));
  });
});

describe("een plaats zoeken in de hele wereld (7 dec 2026)", () => {
  it("leest het antwoord van OpenStreetMap en laat landen onder sancties weg", async () => {
    const { leesWereldPlekken } = await import("@/lib/geo/wereld-zoek");
    const plekken = leesWereldPlekken([
      { lat: "5.8520", lon: "-55.2038", name: "Paramaribo", display_name: "Paramaribo, Suriname", address: { city: "Paramaribo", country: "Suriname", country_code: "sr" } },
      { lat: "5.8520", lon: "-55.2038", name: "Paramaribo", display_name: "Paramaribo, Suriname", address: { city: "Paramaribo", country: "Suriname", country_code: "sr" } },
      { lat: "55.7558", lon: "37.6173", name: "Moskou", address: { city: "Moskou", country: "Rusland", country_code: "ru" } },
      { lat: "x", lon: "1", name: "Kapot" },
    ]);
    expect(plekken).toEqual([{ naam: "Paramaribo, Suriname", lat: 5.852, lon: -55.2038, plaats: "Paramaribo", land: "SR" }]);
    expect(leesWereldPlekken(null)).toEqual([]);
  });
  it("zoekt alleen na een druk op de knop, en de knop staat in alle vijf de talen", () => {
    const bron = lees("components/app/StartSchermen.tsx");
    expect(bron).toContain("/api/geo/search?wereld=1&q=");
    expect(bron).toContain("onClick={() => void zoekWereld()}");
    for (const d of Object.values(FREELANCER_DICTS)) {
      expect(d.loc.wereldKnop.length).toBeGreaterThan(5);
      expect(d.loc.wereldBezig.length).toBeGreaterThan(2);
      expect(d.loc.onbeschikbaarZoek.length).toBeGreaterThan(5);
    }
  });
});

describe("een stap terug en het telefoonnummer één keer (7 dec 2026)", () => {
  it("de eerste stap van Je gegevens gaat terug naar de branches", () => {
    expect(lees("components/app/OnboardingForm.tsx")).toContain('router.push(kanSluiten ? "/dashboard" : "/dashboard/start?opnieuw=1")');
    expect(lees("app/dashboard/start/profiel/page.tsx")).toContain('href="/dashboard/start?opnieuw=1"');
  });
  it("een werker geeft zijn nummer bij Account aanmaken; Je gegevens vraagt het dan niet nog eens", () => {
    expect(lees("app/register/actions.ts")).toContain("const nummer = normaliseerTelefoon(parsed.data.phone);");
    const register = lees("components/auth/RegisterForm.tsx");
    expect(register).toContain('code: "telefoon"');
    expect(register).toContain("<TelefoonVeld");
    expect(register).not.toContain("t.optional");
    // stap 3 vraagt het nummer alleen nog aan wie er geen heeft (Google, Apple, oudere accounts), precies één keer
    const stap3 = lees("components/app/WieBenJijPersoon.tsx");
    expect(stap3).toContain("{!telefoonBekend && (");
    expect(stap3).toContain('if (!telefoonBekend && !g.telefoon.trim()) f.telefoon = "telefoon";');
    expect(lees("lib/onboarding/wie-ben-jij-opslag.ts")).toContain("if (!telefoon && !normaliseerTelefoon(user.phone))");
    expect(lees("components/auth/TelefoonVeld.tsx")).toContain("herkenLandnummer(v)");
  });
});

describe("de taal kiezen in de start (7 dec 2026)", () => {
  it("heeft op het startscherm een taalkeuze die de hele app omzet", () => {
    const bron = lees("components/app/StartSchermen.tsx");
    expect(bron).toContain("onChange={(e) => setLocale(e.target.value as Locale)}");
    expect(bron).toContain("aria-label={ft.lang.label}");
    expect(bron).toContain("LOCALES_OP_ALFABET.map((code) =>");
    for (const d of Object.values(FREELANCER_DICTS)) expect(d.lang.label.length).toBeGreaterThan(1);
  });
});

describe("de huidige locatie buiten Nederland bij Waar woon je (7 dec 2026)", () => {
  it("leest land, postcode en plaats uit het antwoord van OpenStreetMap", async () => {
    const { leesWereldPunt } = await import("@/lib/geo/wereld-zoek");
    expect(leesWereldPunt({ address: { city: "Antwerpen", postcode: "2000", country: "België", country_code: "be" } })).toEqual({ land: "BE", postcode: "2000", plaats: "Antwerpen", naam: "2000 Antwerpen" });
    expect(leesWereldPunt({ address: { town: "Paramaribo", country: "Suriname", country_code: "sr" } })).toEqual({ land: "SR", postcode: null, plaats: "Paramaribo", naam: "Paramaribo" });
    expect(leesWereldPunt({ address: { city: "Moskou", country_code: "ru" } })).toBeNull();
    expect(leesWereldPunt({ error: "Unable to geocode" })).toBeNull();
  });
  it("stuurt het punt afgerond naar buiten en vult het formulier in het andere land in", () => {
    expect(lees("lib/geo/wereld-zoek.ts")).toContain('url.searchParams.set("lat", lat.toFixed(3));');
    const route = lees("app/api/geo/reverse/route.ts");
    expect(route).toContain("plekBijPuntWereld(lat, lon)");
    const bron = lees("components/app/ThuisbasisVelden.tsx");
    expect(bron).toContain("if (isThuisland(anderLand)) onBuitenland(anderLand, plek?.postcode ?? \"\", plek?.plaats ?? \"\");");
    expect(bron).not.toContain("t.nietNL");
    for (const d of Object.values(FREELANCER_DICTS)) expect(d.thuisbasis.locatieLandNiet.length).toBeGreaterThan(10);
  });
});

describe("de talen op alfabet (7 dec 2026)", () => {
  it("zet de talen in elke kiezer op alfabet van hun eigen naam", async () => {
    const { LOCALES, LOCALES_OP_ALFABET } = await import("@/lib/i18n/config");
    expect([...LOCALES_OP_ALFABET].sort()).toEqual([...LOCALES].sort());
    const i = (c: string) => LOCALES_OP_ALFABET.indexOf(c as (typeof LOCALES)[number]);
    expect(i("de")).toBeLessThan(i("en"));
    expect(i("en")).toBeLessThan(i("nl"));
    expect(i("nl")).toBeLessThan(i("pl"));
    expect(lees("components/app/AccountLanguageRow.tsx")).toContain("LOCALES_OP_ALFABET.map(");
  });
});
