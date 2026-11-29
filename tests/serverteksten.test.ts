import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BASIS_LOCALES, MACHINE_LOCALES, type Locale } from "@/lib/i18n/config";
import { SERVERTEKSTEN_DICTS } from "@/lib/i18n/serverteksten";
import { metServerVertaling, serverVertaling } from "@/lib/i18n/serverteksten-lader";
import { bladeren } from "@/lib/i18n/talen-motor";
import { AGENDA_SJABLOON_NL, FEED_TEXT, maakAgenda } from "@/lib/worker/agenda-teksten";

// De machinetalen van wat de server aan een werker stuurt of meegeeft (29 nov 2026): pushes, mails, agenda, hulpcentrum, chat,
// Op locatie, telefonie, foutmeldingen. Alle talen zitten in één statische tabel (lib/i18n/gen/serverteksten-index.ts):
// goed voor de server, nooit voor een browserbundel.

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

describe("serverteksten: de bron", () => {
  it("bevat elk onderdeel als gewone tekst (geen functies), met de push- en agendasjablonen", () => {
    const nl = SERVERTEKSTEN_DICTS.nl;
    for (const k of ["push", "agenda", "mailVoet", "mail", "branchesMelding", "herinnering", "uitzendNieuw", "hulp", "chat", "locatie", "telefonie", "lijn", "profielfoto", "fouten", "idRedenen"]) {
      expect(nl, k).toHaveProperty(k);
    }
    const zoekFunctie = (v: unknown, pad: string): string[] =>
      typeof v === "function" ? [pad] : v && typeof v === "object" ? Object.entries(v).flatMap(([k, w]) => zoekFunctie(w, `${pad}.${k}`)) : [];
    expect(zoekFunctie(nl, "nl")).toEqual([]);
    expect(bladeren(nl).length).toBeGreaterThan(1500);
    expect(SERVERTEKSTEN_DICTS.en.push).toBeUndefined();
  });

  it("het agendasjabloon geeft precies de Nederlandse feedteksten", () => {
    const uit = maakAgenda(AGENDA_SJABLOON_NL, FEED_TEXT.en);
    const nl = FEED_TEXT.nl;
    expect(uit.calName).toBe(nl.calName);
    expect(uit.intro("Grand Café")).toBe(nl.intro("Grand Café"));
    expect(uit.pause(30)).toBe(nl.pause(30));
    expect(uit.dress("zwart shirt")).toBe(nl.dress("zwart shirt"));
    expect(uit.cancelledLine).toBe(nl.cancelledLine);
    expect(uit.checkIn).toBe(nl.checkIn);
    expect(uit.cancelledPrefix).toBe(nl.cancelledPrefix);
    expect(uit.alarm("Grand Café")).toBe(nl.alarm("Grand Café"));
    expect(maakAgenda(undefined, FEED_TEXT.en)).toBe(FEED_TEXT.en);
  });
});

describe("serverteksten: de lader", () => {
  it("handgemaakte talen blijven, een machinetaal krijgt zijn vertaling of anders het Engels", () => {
    const basis = { nl: { a: "Ja" }, en: { a: "Yes" }, pl: { a: "Tak" }, ro: { a: "Da" }, uk: { a: "Так" } };
    const tabel = metServerVertaling(basis, () => ({ a: "Vertaald" }));
    for (const l of BASIS_LOCALES) expect(tabel[l]).toBe(basis[l]);
    for (const l of MACHINE_LOCALES as readonly Locale[]) expect(tabel[l].a).toBe(serverVertaling(l) ? "Vertaald" : "Yes");
    expect(serverVertaling("nl")).toBeUndefined();
    expect(serverVertaling("constructor")).toBeUndefined();
  });

  it(
    "geen clientbestand laadt de serverteksten (alle talen tegelijk), ook niet via een tabel die ze gebruikt",
    () => {
      const alle = [...bronBestanden("lib"), ...bronBestanden("components"), ...bronBestanden("app")];
      const bron = new Map(alle.map((f) => [f, readFileSync(join(wortel, f), "utf8")]));
      const waardeImports = (s: string): string[] => [...s.matchAll(/^import (?!type )[^;]*?from ["']@\/([^"']+)["']/gm)].map((m) => m[1] ?? "");
      // elk bestand dat (via via) de lader, de statische index of de bron zelf laadt
      const zwaar = new Set(["lib/i18n/serverteksten-lader", "lib/i18n/gen/serverteksten-index", "lib/i18n/serverteksten"]);
      for (let nieuw = true; nieuw; ) {
        nieuw = false;
        for (const [f, s] of bron) {
          const mod = f.replace(/\.tsx?$/, "");
          // een serveractie ("use server") komt niet in de browser: de client krijgt alleen een verwijzing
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
