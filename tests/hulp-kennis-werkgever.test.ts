import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ARTIKELEN_VOOR_BEDRIJVEN, KENNIS_WET_DBA, ZOEK_MAX, kennisVoorBedrijven, kortOp } from "@/lib/hulp/kennis-werkgever";
import { KENNIS_WERKGEVERS, zoekKennis, type HulpKennis } from "@/lib/hulp/hulpjes";
import { HULP_TEKSTEN_WERKGEVER } from "@/lib/hulp/werkgever-teksten";
import { HULP_TEKSTEN } from "@/lib/hulp/teksten";
import { WERKGEVER_HELP_GROUPS } from "@/lib/kennis/werkgevers-help";
import { DBA_GROUPS } from "@/lib/kennis/dba";
import { guideBySlug, postBySlug } from "@/lib/kennis/content";

// Zoeken in het hulpcentrum van bedrijven (het vraagteken in de kopbalk van de werkgeversapp) vindt ook de kennisbank op de website
// (9 dec 2026): het Helpcentrum voor opdrachtgevers, het Wet DBA-kenniscentrum en de artikelen voor bedrijven. De kennisbank blijft
// op de server; de browser krijgt een compacte lijst. De werker-versie verandert niet.

const ROOT = process.cwd();
const bron = (f: string) => readFileSync(path.join(ROOT, f), "utf8").split("\r\n").join("\n");
const lijst = kennisVoorBedrijven();
const ids = (l: readonly HulpKennis[]) => l.map((k) => k.id);

describe("de kennisbank, compact voor het hulpcentrum van bedrijven", () => {
  it("bevat elke vraag van het Helpcentrum voor opdrachtgevers en van het Wet DBA-kenniscentrum, met een link naar die pagina", () => {
    const wg = WERKGEVER_HELP_GROUPS.flatMap((g) => g.items.map((it) => it.q));
    const dba = DBA_GROUPS.flatMap((g) => g.items.map((it) => it.q));
    expect(lijst.filter((k) => k.href === KENNIS_WERKGEVERS).map((k) => k.titel)).toEqual(wg);
    expect(lijst.filter((k) => k.href === KENNIS_WET_DBA).map((k) => k.titel)).toEqual(dba);
  });

  it("neemt alleen de artikelen voor bedrijven mee, en die bestaan", () => {
    for (const slug of ARTIKELEN_VOOR_BEDRIJVEN.gidsen) {
      expect(guideBySlug(slug), slug).toBeDefined();
      expect(lijst.some((k) => k.href === `/kennis/${slug}`), slug).toBe(true);
    }
    for (const slug of ARTIKELEN_VOOR_BEDRIJVEN.blogs) {
      expect(postBySlug(slug), slug).toBeDefined();
      expect(lijst.some((k) => k.href === `/kennis/blog/${slug}`), slug).toBe(true);
    }
    // niets wat over werken als kracht gaat (pensioen, fasen, uitbetaling, kilometers)
    expect(lijst.filter((k) => /stipp|abu-|uitbetal|kilometers|reistijd/.test(k.href))).toEqual([]);
  });

  it("linkt alleen naar pagina's die bestaan", () => {
    expect(existsSync(path.join(ROOT, "app/(marketing)/kennis/[slug]/page.tsx"))).toBe(true);
    expect(existsSync(path.join(ROOT, "app/(marketing)/kennis/blog/[slug]/page.tsx"))).toBe(true);
    for (const href of new Set(lijst.map((k) => k.href))) {
      const vast = existsSync(path.join(ROOT, `app/(marketing)${href}/page.tsx`));
      const artikel = href.startsWith("/kennis/blog/") ? postBySlug(href.slice("/kennis/blog/".length)) : guideBySlug(href.slice("/kennis/".length));
      expect(vast || artikel !== undefined, href).toBe(true);
    }
  });

  it("is compact: unieke id's, geen lege teksten, een korte zoektekst, alleen gewone gegevens", () => {
    expect(new Set(ids(lijst)).size).toBe(lijst.length);
    for (const k of lijst) {
      for (const v of [k.id, k.titel, k.bron, k.href, k.zoek]) expect(v.trim(), k.id).not.toBe("");
      expect(k.zoek.length, k.id).toBeLessThanOrEqual(ZOEK_MAX);
      expect(Object.keys(k).sort(), k.id).toEqual(["bron", "href", "id", "titel", "zoek"]);
    }
    // de lijst gaat met elke volle pagina van de werkgeversapp mee naar de browser: klein houden
    expect(JSON.stringify(lijst).length).toBeLessThan(20_000);
    // vaste gegevens: één keer gemaakt
    expect(kennisVoorBedrijven()).toBe(lijst);
  });

  it("kapt de zoektekst af op een heel woord", () => {
    expect(kortOp("een  twee\n drie", 100)).toBe("een twee drie");
    expect(kortOp("aaaa bbbb cccc dddd", 12)).toBe("aaaa bbbb");
    expect(kortOp("x".repeat(30), 10)).toBe("x".repeat(10));
  });
});

describe("zoeken in de kennisbank (zoekKennis)", () => {
  const proef: HulpKennis[] = [
    { id: "b", titel: "Facturen", bron: "Geld", href: "/b", zoek: "uren goedkeuren en betalen" },
    { id: "a", titel: "Uren goedkeuren", bron: "Tijdens de dienst", href: "/a", zoek: "controleren" },
    { id: "c", titel: "Geïnteresseerde krachten", bron: "Wet DBA · De basisbegrippen", href: "/c", zoek: "reageren" },
  ];

  it("vindt niets zonder zoekterm: dan staan er alleen de eigen vragen", () => {
    expect(zoekKennis(proef, "")).toEqual([]);
    expect(zoekKennis(proef, "  a ")).toEqual([]);
    expect(zoekKennis(proef, "uren", 0)).toEqual([]);
  });

  it("vindt op elk woord in titel, rubriek of zoektekst, zonder op hoofdletters of accenten te letten; de titel eerst", () => {
    expect(ids(zoekKennis(proef, "goedkeuren UREN"))).toEqual(["a", "b"]);
    expect(ids(zoekKennis(proef, "geinteresseerde"))).toEqual(["c"]);
    expect(ids(zoekKennis(proef, "wet dba"))).toEqual(["c"]);
    expect(ids(zoekKennis(proef, "uren zwembad"))).toEqual([]);
    expect(zoekKennis(lijst, "kracht", 3).length).toBeLessThanOrEqual(3);
  });

  it("vindt de vragen van de website", () => {
    expect(zoekKennis(lijst, "VOG").map((k) => k.titel).join(" ")).toContain("VOG");
    expect(zoekKennis(lijst, "po-nummers").some((k) => k.href === KENNIS_WERKGEVERS)).toBe(true);
    expect(zoekKennis(lijst, "schijnzelfstandigheid").some((k) => k.href === KENNIS_WET_DBA)).toBe(true);
    expect(zoekKennis(lijst, "zwembad")).toEqual([]);
  });
});

describe("in het hulpcentrum", () => {
  it("de labels staan alleen in de versie voor bedrijven; het Engels zegt dat de kennisbank Nederlands is", () => {
    expect(HULP_TEKSTEN_WERKGEVER.nl.kennis?.titel).toBeTruthy();
    expect(HULP_TEKSTEN_WERKGEVER.nl.kennis?.taal).toBeUndefined();
    expect(HULP_TEKSTEN_WERKGEVER.en.kennis?.taal).toBe("In Dutch");
    expect(HULP_TEKSTEN_WERKGEVER.en.kennis?.alles).toContain("Dutch");
    for (const t of Object.values(HULP_TEKSTEN)) expect(t.kennis).toBeUndefined();
  });

  it("de lijst komt van de server: de layout geeft hem mee, de browser haalt de kennisbank zelf niet binnen", () => {
    expect(bron("app/werkgever/layout.tsx")).toContain("kennis={kennisVoorBedrijven()}");
    expect(bron("components/app/EmployerShell.tsx")).toMatch(/<HulpCentrum t=\{hulp\} soort="bedrijf" kennis=\{kennis\}/);
    // de werker-app geeft geen kennisbank mee
    expect(bron("components/app/FreelancerShell.tsx")).not.toMatch(/<HulpCentrum[^>]*kennis=/);
    for (const f of ["components/app/HulpCentrum.tsx", "components/app/EmployerShell.tsx"]) {
      expect(bron(f), f).not.toMatch(/import\s+(?!type\b)[^;]*from ["']@\/lib\/(hulp\/kennis-werkgever|kennis\/)/);
    }
    // de uitkomsten zijn Nederlands, ook voor een schermlezer
    expect(bron("components/app/HulpCentrum.tsx")).toContain('lang="nl" hrefLang="nl"');
  });
});
