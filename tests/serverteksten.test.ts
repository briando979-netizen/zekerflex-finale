import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BASIS_LOCALES, MACHINE_LOCALES, type Locale } from "@/lib/i18n/config";
import { SERVERTEKSTEN_DICTS } from "@/lib/i18n/serverteksten";
import { legOver, metServerVertaling, serverVertaling } from "@/lib/i18n/serverteksten-lader";
import { bladeren } from "@/lib/i18n/talen-motor";
import { AGENDA_SJABLOON_NL, FEED_TEXT, agendaTeksten, maakAgenda } from "@/lib/worker/agenda-teksten";
import { WORKER_PUSH, pushTeksten } from "@/lib/i18n/worker-push";
import { HULP_TEKSTEN } from "@/lib/hulp/teksten";
import { uitgekozenEmailT } from "@/lib/mail/werker/uitgekozen";
import { foutenVoor } from "@/lib/i18n/fouten";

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
    for (const k of ["push", "agenda", "mailVoet", "mail", "branchesMelding", "herinnering", "uitzendNieuw", "hulp", "chat", "locatie", "telefonie", "lijn", "profielfoto", "uitnodigingen", "ronde2", "ronde3", "ronde4", "ronde5", "fouten", "idRedenen"]) {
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

describe("serverteksten: een machinetaal met een vertaling krijgt die ook echt", () => {
  const metBestand = (MACHINE_LOCALES as readonly Locale[]).filter((l) => serverVertaling(l));
  it("push, mail, agenda, hulpcentrum en foutmeldingen komen uit de vertaling; wat ontbreekt blijft Engels", () => {
    for (const l of metBestand) {
      const v = serverVertaling(l);
      const p = pushTeksten(l);
      expect(p.approvedTitle, l).toBe(v?.push?.approvedTitle ?? WORKER_PUSH.en.approvedTitle);
      if (v?.push?.cancelledTitle) expect(p.cancelledTitle("Bediening"), l).toBe(v.push.cancelledTitle.replace("{titel}", "Bediening"));
      const mail = uitgekozenEmailT({ fullName: "Sam de Vries", title: "Bediening", bedrijf: "Grand Café", when: "do 5 dec", link: "https://zekerflex.com/x" }, l);
      if (v?.mail?.uitgekozen?.subject) expect(mail.subject, l).toBe(v.mail.uitgekozen.subject.replace("{title}", "Bediening"));
      expect(mail.html, l).toContain(`lang="${l}"`);
      expect(agendaTeksten(l).calName, l).toBe(v?.agenda?.calName ?? FEED_TEXT.en.calName);
      expect(HULP_TEKSTEN[l].titel, l).toBe(v?.hulp?.titel ?? HULP_TEKSTEN.en.titel);
      expect(foutenVoor(l)["apply.bestaatNiet"], l).toBe(v?.fouten?.["apply.bestaatNiet"] ?? "This shift no longer exists.");
    }
  });
});

describe("serverteksten: vaste waarden in een lijst blijven", () => {
  it("het hulpcentrum houdt in elke taal dezelfde vragen, links en nieuwsdata (alleen de tekst is vertaald)", () => {
    for (const l of MACHINE_LOCALES as readonly Locale[]) {
      const h = HULP_TEKSTEN[l];
      expect(h.vragen.map((v) => v.id), l).toEqual(HULP_TEKSTEN.nl.vragen.map((v) => v.id));
      expect(h.vragen.map((v) => v.link?.href ?? null), l).toEqual(HULP_TEKSTEN.nl.vragen.map((v) => v.link?.href ?? null));
      expect(h.nieuwsItems.map((n) => `${n.id}|${n.dag}|${n.link?.href ?? ""}`), l).toEqual(HULP_TEKSTEN.nl.nieuwsItems.map((n) => `${n.id}|${n.dag}|${n.link?.href ?? ""}`));
    }
  });

  it("legOver: per onderdeel in een lijst, een lijst van een andere lengte blijft Engels", () => {
    const en = { lijst: [{ id: "a", t: "One" }, { id: "b", t: "Two" }], los: "Yes" };
    expect(legOver(en, { lijst: [{ t: "Eins" }, { t: "Zwei" }], los: "Ja" })).toEqual({ lijst: [{ id: "a", t: "Eins" }, { id: "b", t: "Zwei" }], los: "Ja" });
    expect(legOver(en, { lijst: [{ t: "Eins" }] }).lijst).toBe(en.lijst);
    expect(legOver(en, { los: 3 }).los).toBe("Yes");
    expect(legOver(en, undefined)).toBe(en);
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
