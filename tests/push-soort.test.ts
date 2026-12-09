import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PUSH_SOORTEN,
  PUSH_TAG_SOORT,
  isPushSoort,
  pushSoortVan,
  schoonVoorkeuren,
  soortAan,
  tagVoorvoegsel,
} from "@/lib/notifications/push-soort";

// Pushvoorkeuren per soort (9 dec 2026, ronde 2): één tabel (lib/notifications/push-soort.ts) bepaalt bij welke soort
// een push hoort. Deze test zoekt in lib/ en app/ elke tag van een push op en eist dat de tabel hem kent, zodat een
// nieuwe push niet stilletjes buiten de schakelaars van de werker valt.

const ROOT = process.cwd();

function bronbestanden(): string[] {
  const uit: string[] = [];
  const loop = (dir: string) => {
    for (const naam of readdirSync(dir)) {
      const p = path.join(dir, naam);
      if (statSync(p).isDirectory()) loop(p);
      else if (/\.(ts|tsx)$/.test(naam)) uit.push(p);
    }
  };
  for (const top of ["lib", "app"]) loop(path.join(ROOT, top));
  return uit;
}

/** Een push-tag zoals hij in de code staat: `tag: \`declined-${id}\``, `tag: "zf-test"` of `const tag = \`…\``. */
const TAG = /(?:\btag:|\b(?:const|let) tag =)\s*[`"']([a-z0-9][a-z0-9-]*)/g;
/** De tags die worker-push.ts via een hulpfunctie (positioneel) meegeeft: `${due.kind}-…`, `end-…`, `selected-…`. */
const HULP_TAGS = ["selected", "day", "soon", "start", "end"];

describe("pushsoorten: de tabel", () => {
  it("zes soorten die de werker kan uitzetten", () => {
    expect([...PUSH_SOORTEN]).toEqual(["nieuweKlussen", "gevolgdeBedrijven", "nietUitgekozen", "vervanging", "uren", "herinneringen"]);
    expect(isPushSoort("uren")).toBe(true);
    expect(isPushSoort("altijd")).toBe(false);
  });

  it("elke waarde in de tabel is een soort of 'altijd'", () => {
    for (const [tag, soort] of Object.entries(PUSH_TAG_SOORT)) expect(soort === "altijd" || isPushSoort(soort), tag).toBe(true);
  });

  it("het langste voorvoegsel wint", () => {
    expect(tagVoorvoegsel("uitbetaling-mislukt-p1")).toBe("uitbetaling-mislukt");
    expect(tagVoorvoegsel("uitbetaald-p1")).toBe("uitbetaald");
    expect(tagVoorvoegsel("social-reacties-2026-12-09T10")).toBe("social");
    expect(tagVoorvoegsel("volg-s1")).toBe("volg");
    expect(tagVoorvoegsel("onbekend-x")).toBeNull();
    // een los woord dat toevallig met een voorvoegsel begint, telt niet
    expect(tagVoorvoegsel("endpoint")).toBeNull();
  });

  it("de soort van een push", () => {
    expect(pushSoortVan({ tag: "geo-s1" })).toBe("nieuweKlussen");
    expect(pushSoortVan({ tag: "volg-s1" })).toBe("gevolgdeBedrijven");
    expect(pushSoortVan({ tag: "declined-s1" })).toBe("nietUitgekozen");
    expect(pushSoortVan({ tag: "reserve-plek-s1" })).toBe("vervanging");
    expect(pushSoortVan({ tag: "uitbetaald-p1" })).toBe("uren");
    expect(pushSoortVan({ tag: "day-a1" })).toBe("herinneringen");
    expect(pushSoortVan({ tag: "afzeg-bijna-a1" })).toBe("herinneringen");
  });

  it("veiligheid, account, geld en wijzigingen aan je eigen klus komen altijd door", () => {
    for (const tag of ["uitbetaling-mislukt-p1", "geannuleerd-a1", "tijd-s1", "selected-a1", "id-afgewezen", "werkrecht-w1", "call-c1", "auto-ingetrokken-s1", "doc-verloopt-d1"]) {
      expect(pushSoortVan({ tag }), tag).toBe("altijd");
    }
    // de mijlpaal "uren-<jaar>" is type ADMIN: geen urenherinnering, dus altijd
    expect(pushSoortVan({ tag: "uren-2026", type: "ADMIN" })).toBe("altijd");
    // zonder tag of met een onbekende tag: liever versturen dan stilletjes inslikken
    expect(pushSoortVan({})).toBe("altijd");
    expect(pushSoortVan(undefined)).toBe("altijd");
    expect(pushSoortVan({ tag: "iets-nieuws" })).toBe("altijd");
  });

  it("voorkeuren: alleen echte soorten met aan/uit; een ontbrekende soort staat aan", () => {
    expect(schoonVoorkeuren({ uren: false, geo: false, herinneringen: "nee", nieuweKlussen: true })).toEqual({ uren: false, nieuweKlussen: true });
    expect(schoonVoorkeuren(null)).toEqual({});
    expect(soortAan({ uren: false }, "uren")).toBe(false);
    expect(soortAan({ uren: false }, "herinneringen")).toBe(true);
    expect(soortAan({ uren: false }, "altijd")).toBe(true);
    expect(soortAan(null, "nieuweKlussen")).toBe(true);
  });
});

describe("pushsoorten: elke push in de code staat in de tabel", () => {
  it("geen tag zonder soort", () => {
    const gevonden = new Map<string, string>();
    for (const bestand of bronbestanden()) {
      const bron = readFileSync(bestand, "utf8");
      if (!/send(?:Localized|Mixed|User)Push\(/.test(bron)) continue;
      for (const m of bron.matchAll(TAG)) {
        const voorvoegsel = (m[1] ?? "").replace(/-+$/, "");
        if (voorvoegsel) gevonden.set(voorvoegsel, path.relative(ROOT, bestand));
      }
    }
    for (const t of HULP_TAGS) gevonden.set(t, "lib/notifications/worker-push.ts");
    // de zoektocht moet echt iets vinden (anders bewaakt hij niets)
    expect(gevonden.size).toBeGreaterThan(40);
    const zonder = [...gevonden].filter(([tag]) => tagVoorvoegsel(tag) === null).map(([tag, f]) => `${tag} (${f})`);
    expect(zonder, "zet deze tags in PUSH_TAG_SOORT (lib/notifications/push-soort.ts)").toEqual([]);
  });

  it("de pushes aan werkers gaan langs het filter; de klusaanbiedingen ook", () => {
    const gelokaliseerd = readFileSync(path.join(ROOT, "lib/notifications/localized-push.ts"), "utf8");
    expect(gelokaliseerd).toContain("pushUitgezetVoor(");
    expect(gelokaliseerd).toContain("pushSoortVan(");
    expect(readFileSync(path.join(ROOT, "lib/notifications/dispatcher.ts"), "utf8")).toContain('pushUitgezetVoor(');
  });
});
