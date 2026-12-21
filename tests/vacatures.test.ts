import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LOON_MAX,
  MAX_REACTIES_MAX,
  MAX_REACTIES_MIN,
  MAX_REACTIES_STANDAARD,
  MOTIVATIE_MAX,
  MOTIVATIE_MIN,
  OMSCHRIJVING_MAX,
  OMSCHRIJVING_MIN,
  REDEN_TEKST,
  TITEL_MAX,
  TITEL_MIN,
  UREN_MAX,
  VACATURES_VLAG,
  VACATURE_PRIJS_CENTS,
  bedrijfReactie,
  euroTekst,
  isDicht,
  isNietReageren,
  magReageren,
  maxKostenCents,
  naReactie,
  naSluiten,
  teFactureren,
  valideerMotivatie,
  valideerVacature,
  type NietReageren,
  type ReageerFeiten,
  type Vacature,
  type VacatureInvoer,
} from "@/lib/vacatures/regels";

// Vacatures per sollicitant (lib/vacatures): de pure regels (invoer, reageren, sluiten bij het maximum, te factureren), de opslag
// met een geheugen in plaats van de database, en wat er om de regels heen moet kloppen (vlag standaard uit, AVG, pushsoort, teksten).

const kv = vi.hoisted(() => new Map<string, unknown>());
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void kv.set(k, structuredClone(v)),
  kvDelete: async (k: string) => void kv.delete(k),
  kvSetIfAbsent: async (k: string, v: unknown) => {
    if (kv.has(k)) return false;
    kv.set(k, structuredClone(v));
    return true;
  },
  // zoals in de database: vervangt alleen als het veld nog `oud` is (null = het veld ontbrak)
  kvVervangAlsVeld: async (k: string, veld: string, oud: string | null, nieuw: unknown) => {
    const huidig = kv.get(k) as Record<string, unknown> | undefined;
    if (!huidig) return false;
    const nu = huidig[veld] === undefined ? null : String(huidig[veld]);
    if (nu !== oud) return false;
    kv.set(k, structuredClone(nieuw));
    return true;
  },
  kvListValues: async (prefix: string, limit = 1000) => [...kv.entries()].filter(([k]) => k.startsWith(prefix)).slice(0, limit).map(([, v]) => structuredClone(v)),
  kvFindByField: async (prefix: string, veld: string, gelijk: string, limit = 500) =>
    [...kv.entries()]
      .filter(([k, v]) => k.startsWith(prefix) && String((v as Record<string, unknown>)[veld]) === gelijk)
      .slice(0, limit)
      .map(([, v]) => structuredClone(v)),
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { geweigerd, heeftGereageerd, lijstVoorBedrijf, mijnReacties, openVacatures, plaats, reactiesVan, reageer, sluit, vacature } from "@/lib/vacatures/opslag";
import { ERASABLE_KV_ACHTERAAN } from "@/lib/privacy/user-kv";
import { PUSH_TAG_SOORT } from "@/lib/notifications/push-soort";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";
import { VACATURES_TEKSTEN } from "@/lib/i18n/vacatures";
import { BASIS_LOCALES, MACHINE_LOCALES } from "@/lib/i18n/config";

const NU = new Date("2026-12-21T10:00:00Z");
const TEKST_40 = "x".repeat(OMSCHRIJVING_MIN);

const invoer = (over: Partial<VacatureInvoer> = {}): VacatureInvoer => ({
  titel: "Medewerker magazijn",
  omschrijving: "We zoeken een vaste kracht voor ons magazijn in Groningen. Je pakt orders in en werkt samen in een klein team.",
  plaats: "Groningen",
  soort: "vast",
  akkoordPrijs: true,
  gezienPrijsCents: VACATURE_PRIJS_CENTS,
  ...over,
});

const vac = (over: Partial<Vacature> = {}): Vacature => ({
  id: "v1",
  tenantId: "t1",
  titel: "Medewerker magazijn",
  omschrijving: TEKST_40,
  plaats: "Groningen",
  soort: "vast",
  status: "open",
  prijsCents: VACATURE_PRIJS_CENTS,
  maxReacties: 10,
  aantalReacties: 0,
  geplaatstDoor: "baas",
  at: NU.toISOString(),
  ...over,
});

const feiten = (over: Partial<ReageerFeiten> = {}): ReageerFeiten => ({
  userId: "w1",
  eigenTenantIds: [],
  alGereageerd: false,
  profielCompleet: true,
  idGoedgekeurd: true,
  ...over,
});

const MOTIVATIE = "Ik zoek een vaste baan dicht bij huis en heb twee jaar ervaring in een magazijn.";

describe("de vaste waarden", () => {
  it("€ 20 per reactie in centen, 10 als standaard maximum (1 tot 50), motivatie van 40 tot 1200 tekens", () => {
    expect(VACATURE_PRIJS_CENTS).toBe(2_000);
    expect(MAX_REACTIES_STANDAARD).toBe(10);
    expect(MAX_REACTIES_MIN).toBe(1);
    expect(MAX_REACTIES_MAX).toBe(50);
    expect(MOTIVATIE_MIN).toBe(40);
    expect(MOTIVATIE_MAX).toBe(1200);
  });

  it("de vlag heet vacatures en staat standaard UIT", async () => {
    expect(VACATURES_VLAG).toBe("vacatures");
    const { FLAG_REGISTRY } = await import("@/lib/flags");
    const vlag = FLAG_REGISTRY.find((f) => f.key === VACATURES_VLAG);
    expect(vlag?.default).toBe(false);
    // de uitleg voor de eigenaar zegt eerlijk dat de facturen nog met de hand gaan
    expect(vlag?.description).toMatch(/met de hand/i);
  });

  it("bedragen voor in een zin: heel of met komma", () => {
    expect(euroTekst(2_000)).toBe("20");
    expect(euroTekst(2_050)).toBe("20,50");
    expect(euroTekst(0)).toBe("0");
    expect(maxKostenCents({ prijsCents: 2_000, maxReacties: 10 })).toBe(20_000);
  });
});

describe("een vacature plaatsen: de invoer", () => {
  it("een goede invoer geeft de schone waarde, met 10 als maximum als het bedrijf niets koos", () => {
    const r = valideerVacature(invoer({ titel: "  Medewerker   magazijn ", plaats: " Groningen " }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.waarde.titel).toBe("Medewerker magazijn");
      expect(r.waarde.plaats).toBe("Groningen");
      expect(r.waarde.maxReacties).toBe(10);
      expect(r.waarde.urenPerWeek).toBeUndefined();
      expect(r.waarde.loonTekst).toBeUndefined();
    }
  });

  it("uren per week en loon als vrije tekst komen mee; leeg laat ze weg", () => {
    const r = valideerVacature(invoer({ urenPerWeek: 24, loonTekst: " € 2.400 per maand ", maxReacties: 5 }));
    expect(r.ok && r.waarde.urenPerWeek).toBe(24);
    expect(r.ok && r.waarde.loonTekst).toBe("€ 2.400 per maand");
    expect(r.ok && r.waarde.maxReacties).toBe(5);
    const leeg = valideerVacature(invoer({ urenPerWeek: null, loonTekst: "   " }));
    expect(leeg.ok && leeg.waarde.loonTekst).toBeUndefined();
    expect(leeg.ok && leeg.waarde.urenPerWeek).toBeUndefined();
  });

  it("zonder het vinkje van de prijs komt er geen vacature, ook niet als dat veld ontbreekt", () => {
    expect(valideerVacature(invoer({ akkoordPrijs: false }))).toMatchObject({ ok: false, veld: "akkoordPrijs" });
    expect(valideerVacature(invoer({ akkoordPrijs: undefined }))).toMatchObject({ ok: false, veld: "akkoordPrijs" });
  });

  it("een prijs die het bedrijf niet zag, wordt geweigerd: wat het bedrijf zag, geldt", () => {
    expect(valideerVacature(invoer({ gezienPrijsCents: 1_500 }))).toMatchObject({ ok: false, veld: "gezienPrijs" });
  });

  it("het maximum: 1 tot 50, een heel getal", () => {
    expect(valideerVacature(invoer({ maxReacties: 1 })).ok).toBe(true);
    expect(valideerVacature(invoer({ maxReacties: 50 })).ok).toBe(true);
    for (const m of [0, 51, -3, 2.5, Number.NaN]) expect(valideerVacature(invoer({ maxReacties: m })), String(m)).toMatchObject({ ok: false, veld: "maxReacties" });
  });

  it("titel, omschrijving, plaats en soort hebben grenzen", () => {
    expect(valideerVacature(invoer({ titel: "abc" }))).toMatchObject({ ok: false, veld: "titel" });
    expect(valideerVacature(invoer({ titel: "x".repeat(TITEL_MAX + 1) }))).toMatchObject({ ok: false, veld: "titel" });
    expect(valideerVacature(invoer({ titel: "x".repeat(TITEL_MIN) })).ok).toBe(true);
    expect(valideerVacature(invoer({ omschrijving: "te kort" }))).toMatchObject({ ok: false, veld: "omschrijving" });
    expect(valideerVacature(invoer({ omschrijving: "x".repeat(OMSCHRIJVING_MAX + 1) }))).toMatchObject({ ok: false, veld: "omschrijving" });
    expect(valideerVacature(invoer({ plaats: "G" }))).toMatchObject({ ok: false, veld: "plaats" });
    expect(valideerVacature(invoer({ soort: "stage" }))).toMatchObject({ ok: false, veld: "soort" });
    for (const s of ["vast", "parttime", "bijbaan"]) expect(valideerVacature(invoer({ soort: s })).ok, s).toBe(true);
  });

  it("uren per week: een heel getal van 1 tot 60; het loon hooguit 120 tekens", () => {
    for (const u of [0, 61, 12.5, -1]) expect(valideerVacature(invoer({ urenPerWeek: u })), String(u)).toMatchObject({ ok: false, veld: "urenPerWeek" });
    expect(valideerVacature(invoer({ urenPerWeek: UREN_MAX })).ok).toBe(true);
    expect(valideerVacature(invoer({ loonTekst: "x".repeat(LOON_MAX + 1) }))).toMatchObject({ ok: false, veld: "loonTekst" });
  });

  it("een nulteken in de tekst valt weg (Postgres weigert dat in JSON)", () => {
    const r = valideerVacature(invoer({ titel: "Medewerker\u0000 magazijn" }));
    expect(r.ok && r.waarde.titel).toBe("Medewerker magazijn");
  });

  it("de omschrijving houdt haar alinea's", () => {
    const r = valideerVacature(invoer({ omschrijving: `Regel een van de omschrijving.\n\nRegel twee van de omschrijving, wat langer.` }));
    expect(r.ok && r.waarde.omschrijving).toContain("\n\n");
  });
});

describe("de motivatie van een werker", () => {
  it("40 tot 1200 tekens, na het schoonmaken", () => {
    expect(valideerMotivatie("x".repeat(MOTIVATIE_MIN - 1))).toEqual({ ok: false, reden: "kort" });
    expect(valideerMotivatie("x".repeat(MOTIVATIE_MIN)).ok).toBe(true);
    expect(valideerMotivatie("x".repeat(MOTIVATIE_MAX)).ok).toBe(true);
    expect(valideerMotivatie("x".repeat(MOTIVATIE_MAX + 1))).toEqual({ ok: false, reden: "lang" });
    // spaties en lege regels eromheen tellen niet mee
    expect(valideerMotivatie(`   ${"x".repeat(MOTIVATIE_MIN - 1)}   `)).toEqual({ ok: false, reden: "kort" });
  });
});

describe("mag deze werker reageren?", () => {
  it("een werker met een compleet profiel en een goedgekeurd ID mag op een open vacature", () => {
    expect(magReageren(vac(), feiten())).toEqual({ ok: true });
  });

  it("elke reden apart", () => {
    const alleen = (v: Vacature, f: ReageerFeiten) => {
      const r = magReageren(v, f);
      return r.ok ? null : r.reden;
    };
    expect(alleen(vac({ status: "gesloten" }), feiten())).toBe("dicht");
    expect(alleen(vac({ aantalReacties: 10 }), feiten())).toBe("dicht");
    expect(alleen(vac(), feiten({ alGereageerd: true }))).toBe("al-gereageerd");
    expect(alleen(vac(), feiten({ profielCompleet: false }))).toBe("profiel");
    expect(alleen(vac(), feiten({ idGoedgekeurd: false }))).toBe("id");
    expect(alleen(vac(), feiten({ geblokkeerd: true }))).toBe("geblokkeerd");
    expect(alleen(vac({ tenantId: "t9" }), feiten({ eigenTenantIds: ["t1", "t9"] }))).toBe("eigen-bedrijf");
    expect(alleen(vac({ geplaatstDoor: "w1" }), feiten())).toBe("eigen-bedrijf");
  });

  it("de volgorde van de redenen: eigen bedrijf, dicht, al gereageerd, geblokkeerd, profiel, ID", () => {
    const alles = feiten({ eigenTenantIds: ["t1"], alGereageerd: true, geblokkeerd: true, profielCompleet: false, idGoedgekeurd: false });
    const r = (v: Vacature, f: ReageerFeiten) => {
      const b = magReageren(v, f);
      return b.ok ? null : b.reden;
    };
    expect(r(vac({ status: "gesloten" }), alles)).toBe("eigen-bedrijf");
    expect(r(vac({ status: "gesloten" }), { ...alles, eigenTenantIds: [] })).toBe("dicht");
    expect(r(vac(), { ...alles, eigenTenantIds: [] })).toBe("al-gereageerd");
    expect(r(vac(), { ...alles, eigenTenantIds: [], alGereageerd: false })).toBe("geblokkeerd");
    expect(r(vac(), { ...alles, eigenTenantIds: [], alGereageerd: false, geblokkeerd: false })).toBe("profiel");
    expect(r(vac(), { ...alles, eigenTenantIds: [], alGereageerd: false, geblokkeerd: false, profielCompleet: true })).toBe("id");
  });

  it("elke reden heeft een Nederlandse tekst en wordt herkend", () => {
    const redenen: NietReageren[] = ["eigen-bedrijf", "dicht", "al-gereageerd", "geblokkeerd", "profiel", "id"];
    for (const r of redenen) {
      expect(REDEN_TEKST[r].length, r).toBeGreaterThan(10);
      expect(isNietReageren(r), r).toBe(true);
    }
    expect(isNietReageren("toString")).toBe(false);
    expect(isNietReageren(undefined)).toBe(false);
  });
});

describe("de teller en het sluiten", () => {
  it("een reactie telt er één bij; bij het maximum sluit de vacature vanzelf", () => {
    const v1 = naReactie(vac({ aantalReacties: 3 }), NU);
    expect(v1.aantalReacties).toBe(4);
    expect(v1.status).toBe("open");
    expect(v1.geslotenAt).toBeUndefined();

    const laatste = naReactie(vac({ aantalReacties: 9 }), NU);
    expect(laatste.aantalReacties).toBe(10);
    expect(laatste.status).toBe("gesloten");
    expect(laatste.geslotenAt).toBe(NU.toISOString());
  });

  it("met een maximum van 1 sluit de eerste reactie de vacature", () => {
    expect(naReactie(vac({ maxReacties: 1 }), NU).status).toBe("gesloten");
  });

  it("isDicht: gesloten, of het maximum is bereikt", () => {
    expect(isDicht(vac())).toBe(false);
    expect(isDicht(vac({ status: "gesloten" }))).toBe(true);
    expect(isDicht(vac({ aantalReacties: 10 }))).toBe(true);
    expect(isDicht(vac({ aantalReacties: 11 }))).toBe(true);
  });

  it("sluiten door het bedrijf: het eerste tijdstip blijft staan", () => {
    const dicht = naSluiten(vac(), NU);
    expect(dicht.status).toBe("gesloten");
    expect(dicht.geslotenAt).toBe(NU.toISOString());
    expect(naSluiten(dicht, new Date("2027-01-01T00:00:00Z"))).toBe(dicht);
  });
});

describe("te factureren", () => {
  it("N reacties × de prijs die bij elke reactie is vastgelegd", () => {
    expect(teFactureren([])).toEqual({ aantal: 0, totaalCents: 0 });
    expect(teFactureren([{ prijsCents: 2_000 }, { prijsCents: 2_000 }, { prijsCents: 2_000 }])).toEqual({ aantal: 3, totaalCents: 6_000 });
    // een latere prijsverandering raakt een eerdere reactie niet
    expect(teFactureren([{ prijsCents: 2_000 }, { prijsCents: 2_500 }])).toEqual({ aantal: 2, totaalCents: 4_500 });
  });

  it("de reactie voor het bedrijf bevat geen gebruikers-id van de werker", () => {
    const r = bedrijfReactie({ vacatureId: "v1", userId: "w1", naam: "Sanne V.", plaats: "Assen", motivatie: MOTIVATIE, at: NU.toISOString(), prijsCents: 2_000 });
    expect(r).toEqual({ naam: "Sanne V.", plaats: "Assen", motivatie: MOTIVATIE, at: NU.toISOString(), prijsCents: 2_000 });
    expect(JSON.stringify(r)).not.toContain("w1");
  });
});

describe("de opslag", () => {
  beforeEach(() => kv.clear());

  const nieuw = (over: Partial<Parameters<typeof plaats>[0]> = {}) =>
    plaats({ titel: "Medewerker magazijn", omschrijving: TEKST_40, plaats: "Groningen", soort: "vast", maxReacties: 2, tenantId: "t1", geplaatstDoor: "baas", ...over }, NU);
  const reactie = (vacatureId: string, userId: string, over: Partial<Parameters<typeof reageer>[0]> = {}) =>
    reageer({ vacatureId, userId, naam: "Sanne V.", plaats: "Assen", motivatie: MOTIVATIE, feiten: { userId, eigenTenantIds: [], profielCompleet: true, idGoedgekeurd: true }, ...over }, NU);
  const reden = async (p: Promise<unknown>): Promise<unknown> => {
    try {
      await p;
    } catch (e) {
      return (e as { details?: { reden?: unknown } }).details?.reden;
    }
    return "geen fout";
  };

  it("plaatsen legt de prijs en het maximum vast op de vacature zelf", async () => {
    const v = await nieuw({ maxReacties: 7 });
    expect(v.prijsCents).toBe(2_000);
    expect(v.maxReacties).toBe(7);
    expect(v.aantalReacties).toBe(0);
    expect(v.status).toBe("open");
    expect(await vacature(v.id)).toMatchObject({ prijsCents: 2_000, maxReacties: 7, tenantId: "t1" });
    expect(kv.has(`vacature:${v.id}`)).toBe(true);
  });

  it("reageren legt de reactie vast met de prijs van de vacature en telt de teller op", async () => {
    const v = await nieuw();
    const uit = await reactie(v.id, "w1");
    expect(uit.vacature.aantalReacties).toBe(1);
    expect(uit.reactie).toMatchObject({ vacatureId: v.id, userId: "w1", naam: "Sanne V.", plaats: "Assen", prijsCents: 2_000 });
    expect(kv.has(`vacature-reactie:${v.id}:w1`)).toBe(true);
    expect(await heeftGereageerd(v.id, "w1")).toBe(true);
    expect(await heeftGereageerd(v.id, "w2")).toBe(false);
    expect(teFactureren(await reactiesVan(v.id))).toEqual({ aantal: 1, totaalCents: 2_000 });
  });

  it("een werker reageert nooit twee keer op dezelfde vacature, ook niet bij twee gelijktijdige verzoeken", async () => {
    const v = await nieuw({ maxReacties: 5 });
    const uitslag = await Promise.allSettled([reactie(v.id, "w1"), reactie(v.id, "w1")]);
    expect(uitslag.filter((u) => u.status === "fulfilled")).toHaveLength(1);
    expect((await vacature(v.id))?.aantalReacties).toBe(1);
    expect(await reden(reactie(v.id, "w1"))).toBe("al-gereageerd");
  });

  it("bij het maximum sluit de vacature en komt er geen reactie meer bij", async () => {
    const v = await nieuw({ maxReacties: 2 });
    await reactie(v.id, "w1");
    const tweede = await reactie(v.id, "w2");
    expect(tweede.vacature.status).toBe("gesloten");
    expect(tweede.vacature.aantalReacties).toBe(2);
    expect(await reden(reactie(v.id, "w3"))).toBe("dicht");
    expect(await reactiesVan(v.id)).toHaveLength(2);
    expect(await openVacatures()).toEqual([]);
  });

  it("gelijktijdige reacties op de laatste plekken gaan nooit over het maximum", async () => {
    const v = await nieuw({ maxReacties: 3 });
    const uitslag = await Promise.allSettled(["a", "b", "c", "d", "e", "f"].map((w) => reactie(v.id, w)));
    expect(uitslag.filter((u) => u.status === "fulfilled")).toHaveLength(3);
    expect((await vacature(v.id))?.aantalReacties).toBe(3);
    expect(await reactiesVan(v.id)).toHaveLength(3);
  });

  it("alle regels gelden ook op de server: profiel, ID, eigen bedrijf, geblokkeerd, en een te korte motivatie", async () => {
    const v = await nieuw();
    const zonder = (f: Partial<ReageerFeiten>) => reactie(v.id, "w1", { feiten: { userId: "w1", eigenTenantIds: [], profielCompleet: true, idGoedgekeurd: true, ...f } });
    expect(await reden(zonder({ profielCompleet: false }))).toBe("profiel");
    expect(await reden(zonder({ idGoedgekeurd: false }))).toBe("id");
    expect(await reden(zonder({ eigenTenantIds: ["t1"] }))).toBe("eigen-bedrijf");
    expect(await reden(zonder({ geblokkeerd: true }))).toBe("geblokkeerd");
    expect(await reden(reactie(v.id, "w1", { motivatie: "te kort" }))).toBe("kort");
    // niets daarvan liet een reactie achter
    expect(await reactiesVan(v.id)).toEqual([]);
    expect((await vacature(v.id))?.aantalReacties).toBe(0);
  });

  it("een vacature die niet bestaat: 404", async () => {
    await expect(reactie("bestaatniet", "w1")).rejects.toMatchObject({ status: 404 });
  });

  it("sluiten: alleen een vacature van het eigen bedrijf, en daarna blijft de teller kloppen", async () => {
    const v = await nieuw();
    await expect(sluit(v.id, ["ander-bedrijf"], NU)).rejects.toMatchObject({ status: 404 });
    const dicht = await sluit(v.id, ["t1"], NU);
    expect(dicht.status).toBe("gesloten");
    expect(dicht.geslotenAt).toBe(NU.toISOString());
    // nog een keer sluiten verandert niets
    expect(await sluit(v.id, ["t1"], new Date("2027-01-01T00:00:00Z"))).toMatchObject({ geslotenAt: NU.toISOString() });
    expect(await reden(reactie(v.id, "w1"))).toBe("dicht");
  });

  it("een sluiting wordt niet teruggezet door een reactie die gelijktijdig binnenkomt", async () => {
    const v = await nieuw({ maxReacties: 5 });
    await Promise.allSettled([sluit(v.id, ["t1"], NU), reactie(v.id, "w1"), reactie(v.id, "w2")]);
    expect((await vacature(v.id))?.status).toBe("gesloten");
  });

  it("de lijsten: per bedrijf, alleen open vacatures voor werkers, en de reacties van één werker", async () => {
    const a = await nieuw({ tenantId: "t1" });
    const b = await nieuw({ tenantId: "t2", titel: "Chauffeur bestelbus" });
    await sluit(b.id, ["t2"], NU);
    expect((await lijstVoorBedrijf("t1")).map((v) => v.id)).toEqual([a.id]);
    expect((await lijstVoorBedrijf("t2")).map((v) => v.id)).toEqual([b.id]);
    expect((await openVacatures()).map((v) => v.id)).toEqual([a.id]);
    await reactie(a.id, "w1");
    expect((await mijnReacties("w1")).map((r) => r.vacatureId)).toEqual([a.id]);
    expect(await mijnReacties("w2")).toEqual([]);
  });

  it("de reactie-sleutels van een vacature en een reactie lopen niet door elkaar", async () => {
    const v = await nieuw();
    await reactie(v.id, "w1");
    // "vacature:" is nooit het begin van "vacature-reactie:", dus een lijst van vacatures bevat geen reacties
    expect((await lijstVoorBedrijf("t1")).every((x) => x.id === v.id)).toBe(true);
    expect(geweigerd("dicht")).toMatchObject({ status: 412, details: { reden: "dicht" } });
  });
});

describe("AVG, pushmelding en teksten", () => {
  it("de reacties staan in de lijst van wat bij wissen en inzage van een account meegaat (werker achteraan de sleutel)", () => {
    expect(ERASABLE_KV_ACHTERAAN).toContain("vacature-reactie:");
  });

  it("de pushmelding aan het bedrijf komt altijd door (zoals een reactie op een klus)", () => {
    expect(PUSH_TAG_SOORT.vacature).toBe("altijd");
  });

  const bladeren = (o: unknown, pad = ""): Record<string, string> =>
    typeof o === "string"
      ? { [pad]: o }
      : Array.isArray(o)
        ? Object.assign({}, ...o.map((x, i) => bladeren(x, `${pad}.${i}`)))
        : o && typeof o === "object"
          ? Object.assign({}, ...Object.entries(o).map(([k, v]) => bladeren(v, pad ? `${pad}.${k}` : k)))
          : {};
  const plaatshouders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

  it("het werkgever-woordenboek heeft in het Nederlands en het Engels dezelfde sleutels en plaatshouders", () => {
    const a = bladeren(nl.vacatures);
    const b = bladeren(en.vacatures);
    expect(Object.keys(b).sort()).toEqual(Object.keys(a).sort());
    for (const k of Object.keys(a)) expect(plaatshouders(b[k] ?? ""), k).toBe(plaatshouders(a[k] ?? ""));
    expect(nl.nav.vacatures.length).toBeGreaterThan(2);
    expect(en.nav.vacatures.length).toBeGreaterThan(2);
  });

  it("de tekst voor het bedrijf belooft geen factuur 'vanzelf': ze zegt dat er een factuur van ZekerFlex komt", () => {
    expect(nl.vacatures.invoiceNote).toBe("Je krijgt hiervoor een factuur van ZekerFlex.");
    // de teksten over geld en facturen (dat de vacature bij het maximum vanzelf sluit, mag wel gezegd worden)
    for (const taal of [nl, en]) {
      const geld = [taal.vacatures.priceNote, taal.vacatures.priceMax, taal.vacatures.agree, taal.vacatures.invoice, taal.vacatures.invoiceNote].join(" ").toLowerCase();
      expect(geld).not.toMatch(/automatisch|vanzelf|automatically|automatic/);
    }
  });

  it("de teksten van de werker zijn er in alle vijf de talen met dezelfde sleutels en plaatshouders; een machinetaal valt terug op het Engels", () => {
    const basis = bladeren(VACATURES_TEKSTEN.nl);
    for (const taal of BASIS_LOCALES) {
      const t = bladeren(VACATURES_TEKSTEN[taal]);
      expect(Object.keys(t).sort(), taal).toEqual(Object.keys(basis).sort());
      for (const k of Object.keys(basis)) {
        expect((t[k] ?? "").trim().length, `${taal} ${k}`).toBeGreaterThan(0);
        expect(plaatshouders(t[k] ?? ""), `${taal} ${k}`).toBe(plaatshouders(basis[k] ?? ""));
      }
    }
    for (const taal of MACHINE_LOCALES) expect(VACATURES_TEKSTEN[taal], taal).toBe(VACATURES_TEKSTEN.en);
  });
});
