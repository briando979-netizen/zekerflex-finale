import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/storage/kv", () => ({ kvGet: vi.fn(), kvSet: vi.fn(), kvDelete: vi.fn(), kvListValues: vi.fn(async () => []) }));

import { MODEL_C } from "@/lib/sales-partners/model";
import {
  afspraakLabel,
  bewaartermijnVoorbij,
  gesprekScript,
  mapVan,
  scriptSleutels,
  sorteerKandidaten,
  uitnodigApi,
  type Kandidaat,
  type ScriptGegevens,
} from "@/lib/sollicitaties/gesprek";
import { leesKandidaat, pasToe } from "@/lib/sollicitaties/kandidaten";

// Beheer → Sollicitaties & medewerkers (29 dec 2026): het gespreksscript, de kandidaat en het samenvoegen van een wijziging.

const G: ScriptGegevens = {
  voornaam: "Sam",
  gespreksleider: "Robin",
  bron: "Indeed",
  bedragPerLead: "€ 30",
  urenVoorLead: MODEL_C.naGewerkteUren,
  platformkostenPerUur: "€ 3,50",
  voorbeeldTien: "€ 300",
  voorbeeldDertig: "€ 900",
  factuurAdres: "uitzendbureau@zekerflex.com",
};

const NU = new Date("2026-12-29T10:00:00+01:00");

function kandidaat(over: Partial<Kandidaat> = {}): Kandidaat {
  return {
    id: "abcdef012345",
    aangemaakt: "2026-12-29T08:00:00.000Z",
    bijgewerkt: "2026-12-29T08:00:00.000Z",
    naam: "Sam Voorbeeld",
    functie: "verkoper",
    bron: "Indeed",
    status: "nieuw",
    antwoorden: {},
    vlaggen: [],
    notities: [],
    ...over,
  };
}

describe("het gespreksscript", () => {
  const tekst = (blokken: ReturnType<typeof gesprekScript>) => JSON.stringify(blokken);

  it("de opening noemt de kandidaat, de gespreksleider en Indeed", () => {
    const opening = gesprekScript("verkoper", G)[0];
    expect(opening?.zeg?.[0]).toBe("Hoi Sam, met Robin van ZekerFlex. Fijn dat je even tijd hebt vrijgemaakt.");
    expect(opening?.zeg?.[1]).toContain("Indeed");
    expect(gesprekScript("verkoper", { ...G, bron: "Website", voornaam: "", gespreksleider: "" })[0]?.zeg?.join(" ")).not.toContain("Indeed");
  });

  it("de bedragen komen van buiten: geen vast bedrag per lead of per uur in het script zelf", () => {
    const zonder = tekst(gesprekScript("verkoper", { ...G, bedragPerLead: "[BEDRAG]", platformkostenPerUur: "[KOSTEN]", voorbeeldTien: "[TIEN]", voorbeeldDertig: "[DERTIG]" }));
    expect(zonder).toContain("[BEDRAG] per bedrijf");
    expect(zonder).toContain("[KOSTEN] per gewerkt uur");
    expect(zonder).not.toMatch(/€ ?30\b|€ ?3,50|€ ?300|€ ?900/);
  });

  it("belooft een bedrijf via een verkoper geen gratis maand en vraagt geen paspoort of BSN", () => {
    const s = tekst(gesprekScript("verkoper", G));
    expect(s).toContain("geen gratis maand");
    expect(s).toContain("Vraag geen kopie van een paspoort en geen BSN");
    expect(s).toContain("ZekerFlex bemiddelt alleen");
  });

  it("elke functie heeft vragen, en elke vraag en vlag een eigen id", () => {
    for (const functie of ["verkoper", "klantenservice", "anders"] as const) {
      const vragen = gesprekScript(functie, G).flatMap((b) => b.vragen ?? []);
      expect(vragen.length).toBeGreaterThan(4);
      expect(new Set(vragen.map((v) => v.id)).size).toBe(vragen.length);
      expect(vragen.every((v) => v.hint === undefined || v.hint.length > 0)).toBe(true);
    }
    const { vragen, vlaggen } = scriptSleutels();
    expect(vragen.has("per-lead")).toBe(true);
    expect(vlaggen.has("vast-loon")).toBe(true);
  });

  it("account aanmaken gaat via de bestaande uitnodiging; een andere functie heeft geen werkplek", () => {
    expect(uitnodigApi("verkoper")?.api).toBe("/api/admin/sales-partners");
    expect(uitnodigApi("klantenservice")?.api).toBe("/api/admin/klantenservice");
    expect(uitnodigApi("anders")).toBeNull();
  });
});

describe("de kandidaat", () => {
  it("aangenomen staat bij medewerkers, afgewezen en gestopt bij afgerond", () => {
    expect(mapVan("nieuw")).toBe("kandidaten");
    expect(mapVan("twijfelt")).toBe("kandidaten");
    expect(mapVan("aangenomen")).toBe("medewerkers");
    expect(mapVan("afgewezen")).toBe("afgerond");
    expect(mapVan("gestopt")).toBe("afgerond");
  });

  it("de afspraak staat in Nederlandse tijd, ook als de server in UTC draait", () => {
    expect(afspraakLabel("2026-12-30T10:30:00.000Z")).toBe("woensdag 30 december, 11:30");
    expect(afspraakLabel(undefined)).toBe("");
    expect(afspraakLabel("geen datum")).toBe("");
  });

  it("wie een afspraak heeft staat bovenaan, de eerste afspraak eerst", () => {
    const a = kandidaat({ id: "a00000000001", afspraak: "2026-12-31T09:00:00.000Z" });
    const b = kandidaat({ id: "b00000000002", afspraak: "2026-12-30T10:30:00.000Z" });
    const c = kandidaat({ id: "c00000000003", bijgewerkt: "2026-12-29T09:00:00.000Z" });
    expect(sorteerKandidaten([c, a, b]).map((k) => k.id)).toEqual([b.id, a.id, c.id]);
  });

  it("na zes maanden mag een kandidaat weg, een medewerker niet", () => {
    const oud = kandidaat({ bijgewerkt: "2026-06-01T08:00:00.000Z" });
    expect(bewaartermijnVoorbij(oud, NU)).toBe(true);
    expect(bewaartermijnVoorbij({ ...oud, status: "aangenomen" }, NU)).toBe(false);
    expect(bewaartermijnVoorbij(kandidaat(), NU)).toBe(false);
  });

  it("een onbekend of kapot record wordt geen kandidaat; onbekende velden vallen terug", () => {
    expect(leesKandidaat(null)).toBeNull();
    expect(leesKandidaat({ id: "nee", naam: "x" })).toBeNull();
    const k = leesKandidaat({ id: "abcdef012345", naam: " Sam ", functie: "directeur", status: "weg", antwoorden: { kvk: "ja", leeg: "", fout: 3 }, notities: [{ id: "n1", at: "2026-12-29T08:00:00.000Z", tekst: "hoi" }, "kapot"] });
    expect(k).toMatchObject({ naam: "Sam", functie: "anders", status: "nieuw", antwoorden: { kvk: "ja" } });
    expect(k?.notities).toHaveLength(1);
    expect(k && "email" in k).toBe(false);
  });
});

describe("een wijziging voegt alleen samen wat is meegestuurd", () => {
  it("een antwoord bij één vraag laat de andere antwoorden en de status staan", () => {
    const k = kandidaat({ antwoorden: { kvk: "ja, sinds 2024" }, status: "gepland" });
    const uit = pasToe(k, { antwoorden: { tijd: "  12 uur per week  " } }, NU);
    expect(uit.antwoorden).toEqual({ kvk: "ja, sinds 2024", tijd: "12 uur per week" });
    expect(uit.status).toBe("gepland");
    expect(uit.bijgewerkt).toBe(NU.toISOString());
    expect(k.antwoorden).toEqual({ kvk: "ja, sinds 2024" });
  });

  it("een leeg antwoord haalt het weg; een onbekende vraag of vlag wordt niet bewaard", () => {
    const k = kandidaat({ antwoorden: { kvk: "ja" } });
    const uit = pasToe(k, { antwoorden: { kvk: "", "bestaat-niet": "x" }, vlaggen: ["vast-loon", "vast-loon", "verzonnen"] }, NU);
    expect(uit.antwoorden).toEqual({});
    expect(uit.vlaggen).toEqual(["vast-loon"]);
  });

  it("een afspraak in Nederlandse tijd wordt UTC, en maakt van nieuw vanzelf gepland", () => {
    const uit = pasToe(kandidaat(), { afspraak: "2026-12-30T11:30" }, NU);
    expect(uit.afspraak).toBe("2026-12-30T10:30:00.000Z");
    expect(uit.status).toBe("gepland");
    const zomer = pasToe(kandidaat({ status: "gesproken" }), { afspraak: "2027-07-01T11:30" }, NU);
    expect(zomer.afspraak).toBe("2027-07-01T09:30:00.000Z");
    expect(zomer.status).toBe("gesproken");
    expect("afspraak" in pasToe(uit, { afspraak: "" }, NU)).toBe(false);
    expect(() => pasToe(kandidaat(), { afspraak: "morgen" }, NU)).toThrow();
  });

  it("notities: de nieuwste bovenaan, een lege weigert, weghalen op id", () => {
    const een = pasToe(kandidaat(), { notitie: "belt donderdag terug" }, NU);
    const twee = pasToe(een, { notitie: "contract verstuurd" }, new Date(NU.getTime() + 60_000));
    expect(twee.notities.map((n) => n.tekst)).toEqual(["contract verstuurd", "belt donderdag terug"]);
    expect(() => pasToe(kandidaat(), { notitie: "   " }, NU)).toThrow();
    const eerste = twee.notities[1]?.id ?? "";
    expect(pasToe(twee, { notitieWeg: eerste }, NU).notities.map((n) => n.tekst)).toEqual(["contract verstuurd"]);
  });

  it("een leeg e-mailadres of telefoonnummer haalt het veld weg; een lege naam weigert", () => {
    const k = kandidaat({ email: "sam@voorbeeld.test", telefoon: "0612345678" });
    const uit = pasToe(k, { email: "", telefoon: " " }, NU);
    expect("email" in uit).toBe(false);
    expect("telefoon" in uit).toBe(false);
    expect(() => pasToe(k, { naam: "  " }, NU)).toThrow();
  });

  it("uitgenodigd legt het moment vast", () => {
    expect(pasToe(kandidaat(), { uitgenodigd: true }, NU).uitgenodigdOp).toBe(NU.toISOString());
  });
});
