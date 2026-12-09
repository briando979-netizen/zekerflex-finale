import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AANBRENGBONUS_CENTEN,
  AANBRENGBONUS_VLAG,
  DREMPEL_MINUTEN,
  REDEN_NL,
  TIP_COOKIE,
  TIP_COOKIE_SECONDEN,
  UITBETAAL_DAGEN,
  bedragTekst,
  beoordeelAanbreng,
  besluit,
  cookieWaarde,
  normaliseerAdres,
  normaliseerCode,
  normaliseerIban,
  telUren,
  uiterlijkUitbetalen,
  voornaam,
  werkerWeergave,
  type AanbrengFeiten,
  type AanbrengPersoon,
  type AanbrengStatus,
  type Beoordeling,
} from "@/lib/rewards/aanbrengbonus";
import { AANBRENGBONUS_TEKSTEN, AANBRENG_BEDRIJF_TEKSTEN } from "@/lib/i18n/aanbrengbonus";
import { BASIS_LOCALES } from "@/lib/i18n/config";
import { WORKER_PUSH } from "@/lib/i18n/worker-push";
import { MELDING_NL } from "@/lib/notifications/feed-teksten";
import { pushSoortVan } from "@/lib/notifications/push-soort";
import { aanbrengTodos, AFGEVINKT_DAGEN } from "@/lib/admin/todo-aanbrengbonus";
import { vulIn } from "@/lib/i18n/vul-in";

// De aanbrengbonus (10 dec 2026, besluit eigenaar): € 30 voor een werker die een NIEUW bedrijf aanbrengt, zodra dat bedrijf
// 8 goedgekeurde uren via ZekerFlex heeft. Eén bonus per bedrijf. Deze test bewaakt de pure regels: de drempel, het tellen
// (eigen uren en testklussen tellen niet), de misbruikregels, het "precies één keer" en de teksten.

const NU = new Date("2026-12-10T10:00:00+01:00");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NU);
});
afterEach(() => vi.useRealTimers());

const werker: AanbrengPersoon & { intern: boolean; uitgeschakeld: boolean } = {
  userId: "w1",
  email: "sam.werker@gmail.com",
  telefoon: "06 12345678",
  naam: "Sam de Vries",
  iban: "NL91 ABNA 0417 1643 00",
  intern: false,
  uitgeschakeld: false,
};
const eigenaar: AanbrengPersoon = { userId: "b1", email: "info@bakkerij-jansen.nl", telefoon: "0201234567", naam: "Petra Jansen", iban: null };

const feiten = (over: Partial<AanbrengFeiten> = {}, bedrijf: Partial<AanbrengFeiten["bedrijf"]> = {}, w: Partial<AanbrengFeiten["werker"]> = {}): AanbrengFeiten => ({
  werker: { ...werker, ...w },
  bedrijf: { tenantId: "t1", naam: "Bakkerij Jansen", leden: [eigenaar], test: false, nieuw: true, ...bedrijf },
  zelfdeToestel: false,
  ookIntroductie: false,
  controleMislukt: false,
  ...over,
});

describe("de vaste waarden", () => {
  it("€ 30 in centen, 8 uur, 30 dagen uitbetalen, een cookie van 30 dagen, vlag standaard aan", async () => {
    expect(AANBRENGBONUS_CENTEN).toBe(3000);
    expect(DREMPEL_MINUTEN).toBe(480);
    expect(UITBETAAL_DAGEN).toBe(30);
    expect(TIP_COOKIE).toBe("zf_tip");
    expect(TIP_COOKIE_SECONDEN).toBe(30 * 86_400);
    expect(bedragTekst()).toBe("€ 30");
    expect(bedragTekst(3050)).toBe("€ 30,50");
    vi.doMock("@/lib/storage/kv", () => ({ kvGet: async () => null, kvSet: async () => undefined }));
    vi.doMock("@/lib/prisma", () => ({ prisma: {} }));
    const { FLAG_REGISTRY } = await import("@/lib/flags");
    expect(FLAG_REGISTRY.find((f) => f.key === AANBRENGBONUS_VLAG)?.default).toBe(true);
  });
});

describe("codes en cookies", () => {
  it("een code zoals codeFor hem maakt; al het andere is geen code", () => {
    expect(normaliseerCode("abc12x")).toBe("ABC12X");
    expect(normaliseerCode(" ABC123 ")).toBe("ABC123");
    expect(normaliseerCode("ab")).toBeNull();
    expect(normaliseerCode("abc-123")).toBeNull();
    expect(normaliseerCode("<script>")).toBeNull();
    expect(normaliseerCode(undefined)).toBeNull();
  });

  it("leest de cookie uit de kop, ook tussen andere cookies", () => {
    expect(cookieWaarde("a=1; zf_tip=ABC123; b=2", TIP_COOKIE)).toBe("ABC123");
    expect(cookieWaarde("zf_tipx=1", TIP_COOKIE)).toBeNull();
    expect(cookieWaarde(null, TIP_COOKIE)).toBeNull();
    expect(cookieWaarde("zf_tip=%E0%A4%A", TIP_COOKIE)).toBeNull();
  });
});

describe("misbruikregels", () => {
  it("een gewoon nieuw bedrijf van iemand anders: ok", () => {
    expect(beoordeelAanbreng(feiten())).toEqual({ uitkomst: "ok", redenen: [] });
  });

  it("het eigen bedrijf telt niet: lid van het bedrijf, zelfde e-mail (ook met +label), zelfde zakelijk domein, zelfde IBAN", () => {
    expect(beoordeelAanbreng(feiten({}, { leden: [eigenaar, { userId: "w1", email: "x@y.nl" }] })).redenen).toContain("lid-van-bedrijf");
    expect(beoordeelAanbreng(feiten({}, { leden: [{ ...eigenaar, email: "Sam.Werker+zaak@Gmail.com" }] })).redenen).toContain("zelfde-email");
    const zakelijk = beoordeelAanbreng(feiten({}, {}, { email: "sam@bakkerij-jansen.nl" }));
    expect(zakelijk).toEqual({ uitkomst: "afgewezen", redenen: ["zelfde-domein"] });
    const iban = beoordeelAanbreng(feiten({}, { leden: [{ ...eigenaar, iban: "nl91abna0417164300" }] }));
    expect(iban).toEqual({ uitkomst: "afgewezen", redenen: ["zelfde-iban"] });
  });

  it("een gratis maildomein is nooit 'hetzelfde bedrijf'", () => {
    const b = beoordeelAanbreng(feiten({}, { leden: [{ ...eigenaar, email: "bakkerij.jansen@gmail.com" }] }));
    expect(b.uitkomst).toBe("ok");
  });

  it("testbedrijven en interne adressen tellen niet; een bestaand bedrijf ook niet", () => {
    expect(beoordeelAanbreng(feiten({}, { test: true })).redenen).toEqual(["testbedrijf"]);
    expect(beoordeelAanbreng(feiten({}, { leden: [{ ...eigenaar, email: "demo@bedrijf.test" }] })).redenen).toEqual(["testbedrijf"]);
    expect(beoordeelAanbreng(feiten({}, { nieuw: false })).redenen).toEqual(["geen-nieuw-bedrijf"]);
  });

  it("bij twijfel een mens: zelfde telefoon, naam of toestel, een bestaande bedrijfsnaam, een werker van ZekerFlex, een account dat uit staat, ook een introductie, een mislukte controle", () => {
    const hand = (f: AanbrengFeiten) => beoordeelAanbreng(f);
    expect(hand(feiten({}, { leden: [{ ...eigenaar, telefoon: "+31612345678" }] }))).toEqual({ uitkomst: "handmatig", redenen: ["zelfde-telefoon"] });
    expect(hand(feiten({}, { leden: [{ ...eigenaar, naam: "sam DE vries" }] }))).toEqual({ uitkomst: "handmatig", redenen: ["zelfde-naam"] });
    expect(hand(feiten({ zelfdeToestel: true })).redenen).toEqual(["zelfde-toestel"]);
    expect(hand(feiten({}, { naamBestaatAl: true })).redenen).toEqual(["naam-bestaat-al"]);
    expect(hand(feiten({}, {}, { intern: true })).redenen).toEqual(["interne-werker"]);
    expect(hand(feiten({}, {}, { email: "sam@zekerflex.com" })).redenen).toEqual(["interne-werker"]);
    expect(hand(feiten({}, {}, { uitgeschakeld: true })).redenen).toEqual(["werker-uit"]);
    expect(hand(feiten({ ookIntroductie: true })).redenen).toEqual(["ook-introductie"]);
    expect(hand(feiten({ controleMislukt: true })).redenen).toEqual(["controle-mislukt"]);
  });

  it("afwijzen gaat voor twijfel; dubbele redenen staan er één keer", () => {
    const b = beoordeelAanbreng(
      feiten({ zelfdeToestel: true }, { leden: [{ ...eigenaar, iban: werker.iban ?? null }, { userId: "b2", email: "x@z.nl", iban: werker.iban ?? null }] }),
    );
    expect(b).toEqual({ uitkomst: "afgewezen", redenen: ["zelfde-iban"] });
  });

  it("elke reden heeft een zin voor Beheer", () => {
    for (const [k, v] of Object.entries(REDEN_NL)) expect(v.length, k).toBeGreaterThan(10);
  });
});

describe("de uren tellen", () => {
  it("alleen goedgekeurde uren van andere werkers; eigen uren, testklussen en uren op een IBAN van de aanbrenger niet", () => {
    const t = telUren(
      [
        { userId: "x1", minuten: 240, testklus: false },
        { userId: "w1", minuten: 600, testklus: false },
        { userId: "x2", minuten: 120, testklus: true },
        { userId: "x3", minuten: 60, testklus: false, iban: "NL91ABNA0417164300" },
        { userId: "x4", minuten: -30, testklus: false },
        { userId: "x5", minuten: Number.NaN, testklus: false },
      ],
      "w1",
      werker.iban,
    );
    expect(t).toEqual({ minuten: 240, eigenMinuten: 600, verdachteMinuten: 60 });
  });

  it("zonder IBAN van de aanbrenger telt een andere werker gewoon", () => {
    expect(telUren([{ userId: "x1", minuten: 100, testklus: false, iban: null }], "w1", null).minuten).toBe(100);
  });
});

describe("het besluit: drempel en precies één keer", () => {
  const ok: Beoordeling = { uitkomst: "ok", redenen: [] };
  const twijfel: Beoordeling = { uitkomst: "handmatig", redenen: ["zelfde-telefoon"] };
  const nee: Beoordeling = { uitkomst: "afgewezen", redenen: ["zelfde-iban"] };
  const t = (minuten: number, verdachteMinuten = 0) => ({ minuten, eigenMinuten: 0, verdachteMinuten });

  it("onder 8 uur wachten, op 8 uur verdienen", () => {
    expect(besluit("aangemeld", ok, t(479))).toBe("wachten");
    expect(besluit("aangemeld", ok, t(480))).toBe("verdienen");
    expect(besluit("aangemeld", ok, t(2000))).toBe("verdienen");
  });

  it("eenmaal verdiend, uitbetaald of afgewezen: niets meer (een tweede goedkeuring telt niet dubbel)", () => {
    for (const s of ["verdiend", "uitbetaald", "afgewezen"] as AanbrengStatus[]) {
      expect(besluit(s, ok, t(5000)), s).toBe("niets");
      expect(besluit(s, nee, t(5000)), s).toBe("niets");
    }
  });

  it("twijfel pas bij de drempel naar een mens, en dan maar één keer", () => {
    expect(besluit("aangemeld", twijfel, t(100))).toBe("wachten");
    expect(besluit("aangemeld", twijfel, t(480))).toBe("beoordelen");
    expect(besluit("beoordelen", twijfel, t(900))).toBe("niets");
    expect(besluit("aangemeld", ok, t(480, 60))).toBe("beoordelen");
  });

  it("een afwijsreden (bv. de werker werd later beheerder van het bedrijf) wijst af, ook onder de drempel", () => {
    expect(besluit("aangemeld", nee, t(0))).toBe("afwijzen");
    expect(besluit("beoordelen", nee, t(600))).toBe("afwijzen");
  });
});

describe("wat de werker ziet", () => {
  it("aangemeld, x van 8 uur, beoordelen, verdiend, uitbetaald, telt niet", () => {
    expect(werkerWeergave("aangemeld", 0)).toEqual({ weergave: "aangemeld", uren: 0 });
    expect(werkerWeergave("aangemeld", 179)).toEqual({ weergave: "bezig", uren: 2 });
    expect(werkerWeergave("aangemeld", 9000)).toEqual({ weergave: "bezig", uren: 8 });
    expect(werkerWeergave("beoordelen", 500)).toEqual({ weergave: "beoordelen", uren: 8 });
    expect(werkerWeergave("verdiend", 480)).toEqual({ weergave: "verdiend", uren: 8 });
    expect(werkerWeergave("uitbetaald", 480)).toEqual({ weergave: "uitbetaald", uren: 8 });
    expect(werkerWeergave("afgewezen", 480)).toEqual({ weergave: "telt-niet", uren: 0 });
  });

  it("het bedrijf ziet alleen de voornaam", () => {
    expect(voornaam("Sam de Vries")).toBe("Sam");
    expect(voornaam("  ")).toBeNull();
    expect(voornaam(null)).toBeNull();
  });

  it("uiterlijk uitbetalen: 30 dagen na het verdienen", () => {
    expect(uiterlijkUitbetalen("2026-12-10T09:00:00.000Z")).toBe("2027-01-09T09:00:00.000Z");
  });

  it("adressen en rekeningnummers vergelijken zonder hoofdletters, spaties en +label", () => {
    expect(normaliseerAdres("Jan.Bakker+zf@Bakkerij.NL ")).toBe("jan.bakker@bakkerij.nl");
    expect(normaliseerAdres("geen-adres")).toBeNull();
    expect(normaliseerIban("nl91 abna 0417 1643 00")).toBe("NL91ABNA0417164300");
    expect(normaliseerIban("")).toBeNull();
  });
});

describe("de teksten", () => {
  it("het werkerscherm in vijf talen, met dezelfde plaatshouders en vijf punten in de voorwaarden", () => {
    const nl = AANBRENGBONUS_TEKSTEN.nl;
    for (const l of BASIS_LOCALES) {
      const t = AANBRENGBONUS_TEKSTEN[l];
      expect(t.voorwaarden.length, l).toBe(nl.voorwaarden.length);
      expect(t.stappen.length, l).toBe(nl.stappen.length);
      expect(t.titel, l).toContain("{bedrag}");
      expect(t.uitleg, l).toContain("{bedrag}");
      expect(t.status.bezig, l).toContain("{uren}");
      expect(t.voorwaarden.join(" "), l).toContain("{dagen}");
      // het bericht voor het bedrijf blijft Nederlands
      expect(t.deelTekst, l).toBe(nl.deelTekst);
      if (l !== "nl") expect(t.menu, l).not.toBe(nl.menu);
    }
  });

  it("de voorwaarden noemen bedrag, eigen bedrijf, uitbetalen binnen 30 dagen, zelf belasting, misbruik en stoppen", () => {
    const v = AANBRENGBONUS_TEKSTEN.nl.voorwaarden.map((s) => vulIn(s, { bedrag: "€ 30", dagen: 30 })).join(" ");
    for (const stuk of ["€ 30", "8 goedgekeurde uren", "eigen bedrijf", "binnen 30 dagen", "eigen rekening", "belasting", "misbruik", "stoppen", "al verdiende"]) {
      expect(v, stuk).toContain(stuk);
    }
    // geen beloftes over de bank, een voorschot of het doorverwijzen van werkers
    expect(v.toLowerCase()).not.toMatch(/bank|voorschot|werker aanbrengt|vriend/);
  });

  it("de regel voor het bedrijf: Nederlands en Engels, met alleen de voornaam", () => {
    expect(vulIn(AANBRENG_BEDRIJF_TEKSTEN.nl.tipVan, { naam: "Sam" })).toBe("Je meldt je aan via een tip van Sam, een werker bij ZekerFlex.");
    expect(AANBRENG_BEDRIJF_TEKSTEN.en.tipVanWerker).toContain("worker");
    expect(AANBRENG_BEDRIJF_TEKSTEN.nl.tipVan).not.toMatch(/€|bonus/);
  });

  it("de push in vijf talen, en de soort is 'altijd'", () => {
    for (const l of BASIS_LOCALES) {
      const p = WORKER_PUSH[l];
      expect(p.aanbrengVerdiendTitle("€ 30"), l).toContain("€ 30");
      expect(p.aanbrengVerdiendBody("Bakkerij Jansen", "30"), l).toContain("Bakkerij Jansen");
      expect(p.aanbrengVerdiendBody("Bakkerij Jansen", "30"), l).toContain("30");
    }
    expect(pushSoortVan({ tag: "aanbrengbonus-t1", type: "REWARD" })).toBe("altijd");
  });

  it("de bel kent de zinnen", () => {
    expect(vulIn(MELDING_NL.aanbrengVerdiendBody, { bedrijf: "Bakkerij Jansen", bedrag: "€ 30", dagen: 30 })).toBe(
      "Bakkerij Jansen heeft 8 goedgekeurde uren. ZekerFlex maakt € 30 binnen 30 dagen over naar je rekening.",
    );
  });
});

describe("de taak in Beheer → Te doen", () => {
  it("verdiend = overmaken (open), beoordelen = kijken (open), recent uitbetaald = afgevinkt; oud uitbetaald en lopend: geen taak", () => {
    const basis = { bedrijf: "Bakkerij Jansen", werkerNaam: "Sam de Vries", redenen: [] as const };
    const lijst = aanbrengTodos(
      [
        { ...basis, tenantId: "t1", status: "verdiend", verdiendOp: "2026-12-01T10:00:00.000Z", centen: 3000 },
        { ...basis, tenantId: "t2", status: "beoordelen", redenen: ["zelfde-telefoon"] },
        { ...basis, tenantId: "t3", status: "uitbetaald", uitbetaaldOp: "2026-12-05T10:00:00.000Z", uitbetaaldDoorNaam: "Beheer" },
        { ...basis, tenantId: "t4", status: "uitbetaald", uitbetaaldOp: new Date(NU.getTime() - (AFGEVINKT_DAGEN + 1) * 86_400_000).toISOString() },
        { ...basis, tenantId: "t5", status: "aangemeld" },
        { ...basis, tenantId: "t6", status: "afgewezen", redenen: ["zelfde-iban"] },
      ],
      NU,
    );
    expect(lijst.map((t) => [t.id, t.done])).toEqual([
      ["aanbreng:t1", false],
      ["aanbreng:t2", false],
      ["aanbreng:t3", true],
    ]);
    expect(lijst[0]?.title).toBe("Maak € 30 aanbrengbonus over aan Sam de Vries (Bakkerij Jansen)");
    expect(lijst[0]?.why).toContain("uiterlijk 31 december 2026");
    expect(lijst[1]?.why).toContain("hetzelfde telefoonnummer");
    expect(lijst[2]?.doneNote).toContain("Beheer");
    for (const t of lijst) expect(t.id.length, t.id).toBeLessThanOrEqual(40);
  });
});
