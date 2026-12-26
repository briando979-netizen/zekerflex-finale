import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WERKGEVERKLEIN_DICTS } from "@/lib/i18n/werkgeverklein";
import { werkgeverKaart, werkgeverKlein } from "@/lib/i18n/werkgeverklein-lader";
import { WERKGEVERKLEIN_VERTALINGEN } from "@/lib/i18n/gen/werkgeverklein-index";
import { SAMEN_GROEPEN, SAMEN_NAMEN, type SamenGroep } from "@/lib/werkgever/samen-tabs";
import { WERKGEVER_KAART, WERKGEVER_KAART_EN } from "@/lib/onboarding/werkgever-teksten";
import { MELDING_BEDRIJF_NL } from "@/lib/notifications/bedrijf-teksten";
import { AUTH_DICTS } from "@/lib/i18n/auth";
import { KVK_ZOEKER_TEKSTEN_EN, KVK_ZOEKER_TEKSTEN_NL, type KvkZoekerTeksten } from "@/lib/kvk/keuze";
import { nl as werkgeverNl } from "@/lib/i18n/dictionaries";
import { en as werkgeverEn } from "@/lib/i18n/dictionary-en";

// De losse tabellen van de werkgeversapp in elke taal (26 dec 2026, eigenaar: "alle talen, elke knop"): hulpcentrum,
// rondleiding, startkaart, menu-ingangen, meldingen, Bedrijf in kaart en de tipregel bij het aanmelden. Eén statische tabel
// met alle talen (lib/i18n/gen/werkgeverklein-index.ts): goed voor de server, nooit voor een browserbundel.

const wortel = process.cwd();
const TRAAG = 60_000;

function bronBestanden(map: string, uit: string[] = []): string[] {
  for (const e of readdirSync(join(wortel, map), { withFileTypes: true })) {
    const p = `${map}/${e.name}`;
    if (e.isDirectory()) {
      if (!["node_modules", ".next"].includes(e.name)) bronBestanden(p, uit);
    } else if (/\.(ts|tsx)$/.test(e.name)) uit.push(p);
  }
  return uit;
}

/** Alle sleutels in een waarde, diep (ook in lijsten). */
function sleutels(v: unknown, uit: string[] = []): string[] {
  if (Array.isArray(v)) for (const x of v) sleutels(x, uit);
  else if (v !== null && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      uit.push(k);
      sleutels(x, uit);
    }
  return uit;
}

describe("werkgeverklein: de lader", () => {
  it("Nederlands en Engels zijn de handgemaakte tabellen; een taal zonder vertaling krijgt het Engels", () => {
    expect(werkgeverKlein("nl")).toBe(WERKGEVERKLEIN_DICTS.nl);
    expect(werkgeverKlein("en")).toBe(WERKGEVERKLEIN_DICTS.en);
    expect(werkgeverKlein("xx")).toBe(WERKGEVERKLEIN_DICTS.en);
    // de handtekening van een weggeklikte melding vergelijkt op dit object (lib/notifications/feed.ts)
    expect(werkgeverKlein("nl").melding).toBe(MELDING_BEDRIJF_NL);
  });

  it("een machinetaal: de vertaling over het Engels, vaste waarden uit het Engels, getallen in de notatie van die taal", () => {
    for (const taal of Object.keys(WERKGEVERKLEIN_VERTALINGEN)) {
      const d = werkgeverKlein(taal);
      expect(d.inkaart.taal, taal).toBe(taal);
      expect(d.hulp.hulp.vragen.map((v) => v.id), taal).toEqual(WERKGEVERKLEIN_DICTS.en.hulp.hulp.vragen.map((v) => v.id));
      expect(Object.keys(d.samen.tab).sort(), taal).toEqual(Object.keys(WERKGEVERKLEIN_DICTS.en.samen.tab).sort());
    }
  });

  it("de startkaart vult zijn plaatshouders in, precies zoals de oude Nederlandse en Engelse kaart", () => {
    const nl = werkgeverKaart("nl").kaart;
    const en = werkgeverKaart("en").kaart;
    expect(nl.sub(2, 5, 3)).toBe("Nog 2 van 5 stappen, ongeveer 3 min.");
    expect(nl.stepOf(1, 4)).toBe(WERKGEVER_KAART.stepOf(1, 4));
    expect(nl.minutes(0)).toBe(WERKGEVER_KAART.minutes(0));
    expect(nl.minutes(4)).toBe("± 4 min");
    expect(en.sub(2, 5, 3)).toBe(WERKGEVER_KAART_EN.sub(2, 5, 3));
    expect(en.minutes(0)).toBe("we will let you know");
  });
});

describe("werkgeverklein: de bron", () => {
  it("elke tab en elke ingang heeft een naam in het Nederlands en Engels", () => {
    const ids = (Object.keys(SAMEN_GROEPEN) as SamenGroep[]).flatMap((g) => SAMEN_GROEPEN[g].tabs.map((t) => t.id));
    expect(Object.keys(SAMEN_NAMEN.nl.tab).sort()).toEqual([...ids].sort());
    expect(Object.keys(SAMEN_NAMEN.en.tab).sort()).toEqual([...ids].sort());
    expect(Object.keys(SAMEN_NAMEN.en.groep).sort()).toEqual(Object.keys(SAMEN_GROEPEN).sort());
  });

  it("een vertaling bevat nooit een vaste waarde (id, link, datum, taalcode): die komen altijd uit het Engels", () => {
    for (const [taal, d] of Object.entries(WERKGEVERKLEIN_VERTALINGEN)) {
      const vast = sleutels(d).filter((k) => ["id", "href", "dag", "taal"].includes(k));
      expect(vast, taal).toEqual([]);
    }
  });

  it("de KVK-zoeker staat bij het aanmelden in de vijf handgemaakte talen, en in het woordenboek van de werkgeversapp", () => {
    const velden = Object.keys(KVK_ZOEKER_TEKSTEN_NL).sort();
    for (const taal of ["nl", "en", "pl", "ro", "uk"] as const) {
      const t: KvkZoekerTeksten = AUTH_DICTS[taal].kvk;
      expect(Object.keys(t).sort(), taal).toEqual(velden);
      expect(t.aantal, taal).toContain("{n}");
      expect(t.gekozen, taal).toContain("{bedrijf}");
    }
    expect(AUTH_DICTS.pl.kvk.laden).not.toBe(KVK_ZOEKER_TEKSTEN_EN.laden);
    expect(werkgeverNl.kvkZoeker).toBe(KVK_ZOEKER_TEKSTEN_NL);
    expect(werkgeverEn.kvkZoeker).toBe(KVK_ZOEKER_TEKSTEN_EN);
  });
});

describe("werkgeverklein: alleen de server", () => {
  it(
    "geen clientbestand laadt de lader of de statische index (alle talen tegelijk), ook niet via via",
    () => {
      const alle = [...bronBestanden("lib"), ...bronBestanden("components"), ...bronBestanden("app")];
      const bron = new Map(alle.map((f) => [f, readFileSync(join(wortel, f), "utf8")]));
      const waardeImports = (s: string): string[] => [...s.matchAll(/^import (?!type )[^;]*?from ["']@\/([^"']+)["']/gm)].map((m) => m[1] ?? "");
      const zwaar = new Set(["lib/i18n/werkgeverklein-lader", "lib/i18n/gen/werkgeverklein-index", "lib/i18n/werkgeverklein"]);
      for (let nieuw = true; nieuw; ) {
        nieuw = false;
        for (const [f, s] of bron) {
          const mod = f.replace(/\.tsx?$/, "");
          if (/^\s*["']use server["']/.test(s)) continue;
          if (!zwaar.has(mod) && waardeImports(s).some((i) => zwaar.has(i))) {
            zwaar.add(mod);
            nieuw = true;
          }
        }
      }
      const fout: string[] = [];
      for (const [f, s] of bron) {
        if (!/^\s*["']use client["']/.test(s)) continue;
        for (const i of waardeImports(s)) if (zwaar.has(i)) fout.push(`${f} → ${i}`);
      }
      expect(fout).toEqual([]);
    },
    TRAAG,
  );
});
