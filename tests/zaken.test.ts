import { beforeEach, describe, expect, it, vi } from "vitest";

// De zaken van de klantenservice (lib/zaken, 9 dec 2026): nummers, de klok, het oordeel, het cijfer van de klant, wat een
// salespartner mag zien, en de cadeaubonregels (lib/rewards/cadeaubon.ts). De opslag en de chat zijn nagebootst.

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: vi.fn(async (k: string) => kv.get(k) ?? null),
  kvSet: vi.fn(async (k: string, v: unknown) => void kv.set(k, JSON.parse(JSON.stringify(v)))),
  kvSetIfAbsent: vi.fn(async (k: string, v: unknown) => (kv.has(k) ? false : (kv.set(k, v), true))),
  kvListValues: vi.fn(async (prefix: string) => [...kv.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => v)),
}));

interface Bericht {
  id: string;
  threadId: string;
  from: string;
  at: string;
  text: string;
  kind: string;
  auto?: boolean;
}
const berichten: Bericht[] = [];
let klok = Date.parse("2026-12-09T10:00:00.000Z");
vi.mock("@/lib/messaging/store", () => ({
  getMessages: vi.fn(async (threadId: string) => berichten.filter((b) => b.threadId === threadId)),
  getThread: vi.fn(async (id: string) => ({ id, kind: "support", participants: ["klant-1"], meta: {} })),
  ensureSupportThread: vi.fn(async (userId: string) => ({ id: `support-${userId}`, kind: "support", participants: [userId], meta: {} })),
  postMessage: vi.fn(async (threadId: string, from: string, text: string, kind = "text", extra: { auto?: boolean } = {}) => {
    const m: Bericht = { id: `m${berichten.length + 1}`, threadId, from, at: new Date(klok).toISOString(), text, kind, ...(extra.auto ? { auto: true } : {}) };
    berichten.push(m);
    return m;
  }),
}));
const notifyNewMessage = vi.fn(async () => undefined);
const notifySupportGevraagd = vi.fn(async () => undefined);
vi.mock("@/lib/messaging/notify", () => ({ notifyNewMessage: (...a: unknown[]) => notifyNewMessage(...(a as [])), notifySupportGevraagd: (...a: unknown[]) => notifySupportGevraagd(...(a as [])), chatUrl: (id: string) => `/berichten?thread=${id}` }));
vi.mock("@/lib/i18n/worker-locale", () => ({ userLocale: vi.fn(async () => "nl") }));
vi.mock("@/lib/telephony/store", () => ({ getCall: vi.fn(async () => null) }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/reviews/store", () => ({ reviewSummary: vi.fn(async () => ({ average: 0, count: 0 })) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    membership: { findFirst: vi.fn(async () => null) },
    dispute: { findUnique: vi.fn(async () => null) },
    user: { findUnique: vi.fn(async ({ where }: { where: { email: string } }) => (where.email === "bekend@voorbeeld.nl" ? { id: "gebruiker-9" } : null)) },
  },
}));

import { cijfer, duurTekst, isNegatief, isZaakNummer, leesAnalyse, leesStemming, leesNpsCijfer, meet, npsScore, onderwerpUit, voorPartner, zaakNummer, zakenCijfers, type Zaak } from "@/lib/zaken/model";
import { heropenZaak, sluitStilleZaken, sluitZaak, zaakBijSupportBericht, zaakVanMail } from "@/lib/zaken/haken";
import { laatsteZaak, maakZaak } from "@/lib/zaken/store";
import { vul, zaakZinnen } from "@/lib/zaken/zinnen";
import { kenBonToe, kwartaalGrenzen, kwartaalVan, leesRegels, STANDAARD_REGELS, verdientBon, vorigKwartaal } from "@/lib/rewards/cadeaubon";
import type { ChatMessage, ChatThread } from "@/lib/messaging/store";
import { ERASABLE_KV_ACHTERAAN } from "@/lib/privacy/user-kv";

const thread = { id: "t1", kind: "support", participants: ["klant-1"], meta: {} } as unknown as ChatThread;
function vanKlant(text: string, kind = "text"): ChatMessage {
  const m: Bericht = { id: `m${berichten.length + 1}`, threadId: "t1", from: "klant-1", at: new Date(klok).toISOString(), text, kind };
  berichten.push(m);
  return m as unknown as ChatMessage;
}
const nu = () => new Date(klok);
const later = (ms: number) => {
  klok += ms;
};

beforeEach(() => {
  kv.clear();
  berichten.length = 0;
  klok = Date.parse("2026-12-09T10:00:00.000Z");
  notifyNewMessage.mockClear();
  notifySupportGevraagd.mockClear();
});

describe("zaaknummer en kleine regels", () => {
  it("geeft een nummer met het jaar en zes cijfers", () => {
    expect(zaakNummer(123, new Date("2026-12-09T10:00:00Z"))).toBe("ZF-26-000123");
    expect(isZaakNummer("ZF-26-000123")).toBe(true);
    expect(isZaakNummer("ZF-26-12")).toBe(false);
  });

  it("leest alleen een los cijfer van 0 tot 10 als antwoord op de vraag om een cijfer", () => {
    expect(leesNpsCijfer("8")).toBe(8);
    expect(leesNpsCijfer(" 10! ")).toBe(10);
    expect(leesNpsCijfer("0")).toBe(0);
    expect(leesNpsCijfer("11")).toBeNull();
    expect(leesNpsCijfer("ik geef een 8")).toBeNull();
    expect(leesNpsCijfer("8 uur gewerkt")).toBeNull();
  });

  it("maakt een onderwerp van één regel en kapt een lange vraag af", () => {
    expect(onderwerpUit("  Waar blijft\nmijn geld?  ")).toBe("Waar blijft mijn geld?");
    expect(onderwerpUit("a".repeat(200)).length).toBe(90);
    expect(onderwerpUit("")).toBe("Vraag aan ZekerFlex");
  });

  it("schrijft een duur in gewone woorden", () => {
    expect(duurTekst(null)).toBe("–");
    expect(duurTekst(45)).toBe("45 s");
    expect(duurTekst(95)).toBe("1 min 35 s");
    expect(duurTekst(5400)).toBe("1 u 30 min");
    expect(duurTekst(2 * 86_400 + 3 * 3600)).toBe("2 d 3 u");
  });
});

describe("de klok van een zaak", () => {
  it("meet de eerste reactie, de eerste medewerker en de doorlooptijd", () => {
    const m = meet(
      [
        { at: "2026-12-09T10:00:00.000Z", wie: "klant" },
        { at: "2026-12-09T10:00:20.000Z", wie: "assistent" },
        { at: "2026-12-09T10:01:00.000Z", wie: "klant" },
        { at: "2026-12-09T10:06:00.000Z", wie: "mens" },
      ],
      "2026-12-09T09:59:59.000Z",
      "2026-12-09T10:30:00.000Z",
    );
    expect(m.eersteReactieSec).toBe(20);
    expect(m.eersteMensSec).toBe(360);
    expect(m.doorlooptijdSec).toBe(1801);
    expect(m.berichtenKlant).toBe(2);
    expect(m.berichtenZekerflex).toBe(2);
    expect(m.door).toBe("beide");
  });

  it("zonder antwoord is er niets te meten", () => {
    const m = meet([{ at: "2026-12-09T10:00:00.000Z", wie: "klant" }], "2026-12-09T10:00:00.000Z", null);
    expect(m.eersteReactieSec).toBeNull();
    expect(m.doorlooptijdSec).toBeNull();
    expect(m.door).toBe("niemand");
  });
});

describe("het oordeel van de assistent", () => {
  it("houdt cijfers tussen 1 en 5 en maakt van onzin een 3", () => {
    expect(cijfer(7)).toBe(5);
    expect(cijfer(0)).toBe(1);
    expect(cijfer("4,4")).toBe(4);
    expect(cijfer("geen idee")).toBe(3);
  });

  it("leest het JSON van het model en weigert een oordeel zonder vraag of oplossing", () => {
    const a = leesAnalyse({ vraag: "Wanneer krijg ik mijn geld?", oplossing: "Uitgelegd dat het binnen drie dagen komt.", juist: 5, empathie: "2", duidelijk: 9, beantwoord: true, beter: "Begin met begrip.", voorbeeld: "Vervelend dat je wacht." });
    expect(a).toMatchObject({ juist: 5, empathie: 2, duidelijk: 5, beantwoord: true });
    expect(leesAnalyse({ vraag: "", oplossing: "x" })).toBeNull();
    expect(leesAnalyse("geen json")).toBeNull();
  });

  it("leest de stemming van de klant en gokt niet bij iets onbekends", () => {
    expect(leesStemming(" Boos ")).toBe("boos");
    expect(leesStemming("woedend")).toBeUndefined();
    expect(isNegatief("ontevreden")).toBe(true);
    expect(isNegatief("neutraal")).toBe(false);
    expect(isNegatief(undefined)).toBe(false);
    const a = leesAnalyse({ vraag: "v", oplossing: "o", stemmingBegin: "boos", stemmingEinde: "heel blij" });
    expect(a?.stemmingBegin).toBe("boos");
    expect(a && "stemmingEinde" in a).toBe(false);
    const basis = { bron: "chat", bronId: "t", eigenaarId: "u", tenantId: null, onderwerp: "x", aangemaaktOp: "2026-12-01T10:00:00.000Z", bijgewerktOp: "2026-12-01T10:00:00.000Z", status: "opgelost" } as const;
    const oordeel = (stemmingBegin: "boos" | "neutraal", stemmingEinde: "tevreden" | "boos") => ({ op: "x", vraag: "v", oplossing: "o", juist: 4, empathie: 4, duidelijk: 4, beantwoord: true, beter: "", voorbeeld: "", stemmingBegin, stemmingEinde });
    const c = zakenCijfers([
      { ...basis, id: "1", nummer: "ZF-26-000001", analyse: oordeel("boos", "tevreden") },
      { ...basis, id: "2", nummer: "ZF-26-000002", analyse: oordeel("boos", "boos") },
      { ...basis, id: "3", nummer: "ZF-26-000003", analyse: oordeel("neutraal", "tevreden") },
    ]);
    expect(c.stemmingEinde).toEqual({ tevreden: 2, neutraal: 0, ontevreden: 0, boos: 1 });
    expect(c.begonNegatief).toBe(2);
    expect(c.gekeerd).toBe(1);
  });

  it("rekent de NPS uit: promotors min criticasters", () => {
    expect(npsScore([])).toBeNull();
    expect(npsScore([10, 9, 8, 3])).toBe(25);
    expect(npsScore([0, 6])).toBe(-100);
  });

  it("telt de cijfers van een reeks zaken", () => {
    const basis = { bron: "chat", bronId: "t", eigenaarId: "u", tenantId: null, onderwerp: "x", aangemaaktOp: "2026-12-01T10:00:00.000Z", bijgewerktOp: "2026-12-01T10:00:00.000Z" } as const;
    const meting = (sec: number, door: "assistent" | "medewerker") => ({ eersteReactieSec: sec, eersteMensSec: null, doorlooptijdSec: sec * 10, berichtenKlant: 1, berichtenZekerflex: 1, door });
    const oordeel = (n: number, beantwoord: boolean) => ({ op: "2026-12-01T11:00:00.000Z", vraag: "v", oplossing: "o", juist: n, empathie: n, duidelijk: n, beantwoord, beter: "", voorbeeld: "" });
    const zaken: Zaak[] = [
      { ...basis, id: "1", nummer: "ZF-26-000001", status: "opgelost", meting: meting(10, "assistent"), analyse: oordeel(5, true), nps: { score: 10, op: "x" } },
      { ...basis, id: "2", nummer: "ZF-26-000002", status: "opgelost", meting: meting(30, "medewerker"), analyse: oordeel(2, false), nps: { score: 4, op: "x" } },
      { ...basis, id: "3", nummer: "ZF-26-000003", status: "open" },
      { ...basis, id: "4", nummer: "ZF-26-000004", status: "geescaleerd" },
    ];
    const c = zakenCijfers(zaken);
    expect(c).toMatchObject({ totaal: 4, open: 1, geescaleerd: 1, opgelost: 2, eersteReactieSec: 20, juist: 3.5, beoordeeld: 2, beantwoordPct: 50, nps: 0, npsAantal: 2, alleenAssistentPct: 50 });
  });
});

describe("wat een salespartner ziet", () => {
  it("alleen zaken van zijn eigen bedrijven, zonder onderwerp of inhoud, en nooit die van werkers", () => {
    const basis = { bron: "chat", bronId: "t", eigenaarId: "u", onderwerp: "Mijn IBAN is NL00", aangemaaktOp: "2026-12-01T10:00:00.000Z", bijgewerktOp: "2026-12-01T10:00:00.000Z", status: "open" } as const;
    const zaken: Zaak[] = [
      { ...basis, id: "1", nummer: "ZF-26-000001", tenantId: "bedrijf-a" },
      { ...basis, id: "2", nummer: "ZF-26-000002", tenantId: "bedrijf-b" },
      { ...basis, id: "3", nummer: "ZF-26-000003", tenantId: null },
    ];
    const uit = voorPartner(zaken, new Set(["bedrijf-a"]));
    expect(uit.map((z) => z.nummer)).toEqual(["ZF-26-000001"]);
    expect(Object.keys(uit[0]!).sort()).toEqual(["aangemaaktOp", "bron", "nummer", "opgelostOp", "status", "tenantId"]);
    expect(JSON.stringify(uit)).not.toContain("IBAN");
  });
});

describe("een zaak in de supportchat", () => {
  it("een groet opent nog geen zaak; de eerste vraag wel, met het nummer in het gesprek", async () => {
    expect(await zaakBijSupportBericht(thread, vanKlant("Hoi"), nu())).toBe("gewoon");
    expect(await laatsteZaak("chat", "t1")).toBeNull();

    later(5000);
    expect(await zaakBijSupportBericht(thread, vanKlant("Waar blijft mijn uitbetaling?"), nu())).toBe("gewoon");
    const zaak = await laatsteZaak("chat", "t1");
    expect(zaak).toMatchObject({ status: "open", eigenaarId: "klant-1", onderwerp: "Waar blijft mijn uitbetaling?", nummer: "ZF-26-000001" });
    expect(berichten.at(-1)).toMatchObject({ kind: "system", text: expect.stringContaining("ZF-26-000001") });

    // een tweede bericht hoort bij dezelfde zaak: geen nieuw nummer
    later(5000);
    await zaakBijSupportBericht(thread, vanKlant("Het gaat om vorige week"), nu());
    expect((await laatsteZaak("chat", "t1"))?.nummer).toBe("ZF-26-000001");
    expect(berichten.filter((b) => b.kind === "system").length).toBe(1);
  });

  it("geeft elke zaak een eigen nummer, ook als het tellertje achterloopt", async () => {
    const a = await maakZaak({ bron: "chat", bronId: "a", eigenaarId: "u", tenantId: null, onderwerp: "a" }, nu());
    kv.set("zaak-teller", { n: 0 });
    const b = await maakZaak({ bron: "chat", bronId: "b", eigenaarId: "u", tenantId: null, onderwerp: "b" }, nu());
    expect(a.nummer).toBe("ZF-26-000001");
    expect(b.nummer).toBe("ZF-26-000002");
  });

  it("afronden meet de klok, vraagt om een cijfer en legt het cijfer vast zonder nieuwe zaak", async () => {
    await zaakBijSupportBericht(thread, vanKlant("Waar blijft mijn uitbetaling?"), nu());
    const zaak = (await laatsteZaak("chat", "t1"))!;
    later(30_000);
    berichten.push({ id: "ai1", threadId: "t1", from: "zekerflex-assistent", at: nu().toISOString(), text: "Die komt morgen.", kind: "text", auto: true });
    later(60_000);
    const dicht = await sluitZaak(zaak.id, "admin-1", nu());
    expect(dicht).toMatchObject({ status: "opgelost", opgelostDoor: "admin-1" });
    expect(dicht?.meting?.eersteReactieSec).toBe(30);
    expect(dicht?.meting?.door).toBe("assistent");
    expect(dicht?.npsGevraagdOp).toBeTruthy();
    expect(berichten.at(-1)?.text).toContain("0 (zeker niet) tot 10");
    expect(notifyNewMessage).toHaveBeenCalledTimes(1);

    later(60_000);
    expect(await zaakBijSupportBericht(thread, vanKlant("9"), nu())).toBe("nps");
    const na = (await laatsteZaak("chat", "t1"))!;
    expect(na.nps?.score).toBe(9);
    expect(na.status).toBe("opgelost");
    expect(notifySupportGevraagd).not.toHaveBeenCalled();

    // een tweede cijfer telt niet nog eens: dat is een gewoon bericht en heropent de zaak (binnen een dag)
    later(60_000);
    expect(await zaakBijSupportBericht(thread, vanKlant("3"), nu())).toBe("gewoon");
    expect((await laatsteZaak("chat", "t1"))?.nps?.score).toBe(9);
  });

  it("een laag cijfer gaat naar een medewerker", async () => {
    await zaakBijSupportBericht(thread, vanKlant("Mijn uren kloppen niet"), nu());
    const zaak = (await laatsteZaak("chat", "t1"))!;
    later(10_000);
    await sluitZaak(zaak.id, "admin-1", nu());
    later(10_000);
    expect(await zaakBijSupportBericht(thread, vanKlant("2"), nu())).toBe("nps");
    expect(notifySupportGevraagd).toHaveBeenCalledTimes(1);
    expect(berichten.at(-1)?.text).toContain("Het spijt ons");
  });

  it("schrijft de klant binnen een dag terug, dan gaat dezelfde zaak weer open; daarna komt er een nieuwe", async () => {
    await zaakBijSupportBericht(thread, vanKlant("Mijn uren kloppen niet"), nu());
    const zaak = (await laatsteZaak("chat", "t1"))!;
    await sluitZaak(zaak.id, "admin-1", nu());
    later(3_600_000);
    await zaakBijSupportBericht(thread, vanKlant("Het is nog steeds niet goed"), nu());
    const heropend = (await laatsteZaak("chat", "t1"))!;
    expect(heropend).toMatchObject({ id: zaak.id, status: "open" });
    expect(heropend.opgelostOp).toBeUndefined();
    expect(heropend.npsGevraagdOp).toBeUndefined();

    await sluitZaak(zaak.id, "admin-1", nu());
    later(2 * 86_400_000);
    await zaakBijSupportBericht(thread, vanKlant("Nieuwe vraag over mijn account"), nu());
    expect((await laatsteZaak("chat", "t1"))?.nummer).toBe("ZF-26-000002");
  });

  it("sluit een stille zaak na drie dagen vanzelf, maar niet als de klant nog op antwoord wacht", async () => {
    await zaakBijSupportBericht(thread, vanKlant("Hoe wijzig ik mijn IBAN?"), nu());
    later(4 * 86_400_000);
    // de klant schreef als laatste: blijft open
    expect(await sluitStilleZaken(nu())).toBe(0);
    expect((await laatsteZaak("chat", "t1"))?.status).toBe("open");

    berichten.push({ id: "a1", threadId: "t1", from: "admin-1", at: new Date(klok - 3.5 * 86_400_000).toISOString(), text: "Dat kan bij Account.", kind: "text" });
    expect(await sluitStilleZaken(nu())).toBe(1);
    expect(await laatsteZaak("chat", "t1")).toMatchObject({ status: "opgelost", opgelostDoor: "automatisch" });
  });

  it("de sleutel eindigt op de gebruiker, zodat inzage en verwijderen de zaak vinden", async () => {
    await zaakBijSupportBericht(thread, vanKlant("Vraag over mijn account"), nu());
    const sleutels = [...kv.keys()].filter((k) => k.startsWith("zaak:"));
    expect(sleutels.length).toBe(1);
    expect(sleutels[0]!.endsWith(":klant-1")).toBe(true);
    expect(ERASABLE_KV_ACHTERAAN).toContain("zaak:");
    expect(ERASABLE_KV_ACHTERAAN).toContain("cadeaubon:");
  });

  it("heropenen met de knop wist de meting en het oordeel", async () => {
    await zaakBijSupportBericht(thread, vanKlant("Vraag"), nu());
    const zaak = (await laatsteZaak("chat", "t1"))!;
    await sluitZaak(zaak.id, "admin-1", nu());
    const open = await heropenZaak(zaak.id, nu());
    expect(open?.status).toBe("open");
    expect(open?.meting).toBeUndefined();
  });
});

describe("een mail aan info@ als zaak", () => {
  it("één zaak per Message-ID, met het adres gemaskeerd en zonder de tekst van de mail", async () => {
    const mail = { messageId: "abc123@mail.voorbeeld.nl", onderwerp: "Vraag over personeel voor zaterdag", vanAdres: "Sofia@Cafe.nl", beantwoord: false };
    const zaak = await zaakVanMail(mail, nu());
    expect(zaak).toMatchObject({ bron: "mail", status: "open", eigenaarId: null, afzender: "s***@cafe.nl", onderwerp: "Vraag over personeel voor zaterdag" });
    expect(JSON.stringify(zaak)).not.toContain("sofia@");
    // de ronde ziet dezelfde mail nog een keer: geen tweede zaak
    expect((await zaakVanMail(mail, nu()))?.nummer).toBe(zaak?.nummer);
    expect([...kv.keys()].filter((k) => k.startsWith("zaak:")).length).toBe(1);
  });

  it("zonder Message-ID geen zaak; een bekend adres komt op de gebruiker; een beantwoorde mail is meteen afgerond", async () => {
    expect(await zaakVanMail({ messageId: null, onderwerp: "x", vanAdres: "a@b.nl", beantwoord: false }, nu())).toBeNull();
    const bekend = await zaakVanMail({ messageId: "m2@x", onderwerp: "Ik zoek werk", vanAdres: "bekend@voorbeeld.nl", beantwoord: true }, nu());
    expect(bekend).toMatchObject({ eigenaarId: "gebruiker-9", status: "opgelost", opgelostDoor: "assistent" });
    expect([...kv.keys()].some((k) => k.startsWith("zaak:") && k.endsWith(":gebruiker-9"))).toBe(true);
  });
});

describe("de vaste zinnen", () => {
  it("bestaan in alle vijf de talen met dezelfde plaatshouders, en een machinetaal krijgt Engels", () => {
    const nl = zaakZinnen("nl");
    const plaats = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
    for (const taal of ["en", "pl", "ro", "uk"]) {
      const z = zaakZinnen(taal);
      for (const k of Object.keys(nl) as (keyof typeof nl)[]) {
        expect(z[k], `${taal}.${k}`).toBeTruthy();
        expect(plaats(z[k]), `${taal}.${k}`).toBe(plaats(nl[k]));
        expect(z[k], `${taal}.${k}`).not.toBe(nl[k]);
      }
    }
    expect(zaakZinnen("de")).toBe(zaakZinnen("en"));
    expect(vul(nl.nummer, { nummer: "ZF-26-000009" })).toContain("ZF-26-000009");
  });
});

describe("cadeaubonnen", () => {
  it("kent de kwartalen", () => {
    expect(kwartaalVan(new Date("2026-12-09T10:00:00Z"))).toBe("2026-K4");
    expect(vorigKwartaal("2026-K4")).toBe("2026-K3");
    expect(vorigKwartaal("2027-K1")).toBe("2026-K4");
    expect(kwartaalGrenzen("2026-K4")).toEqual({ van: new Date("2026-10-01T00:00:00Z"), tot: new Date("2027-01-01T00:00:00Z") });
    expect(kwartaalGrenzen("2026-K5")).toBeNull();
  });

  it("staat standaard uit en houdt de regels binnen de grenzen", () => {
    expect(leesRegels(null)).toEqual(STANDAARD_REGELS);
    expect(STANDAARD_REGELS.aan).toBe(false);
    expect(leesRegels({ aan: "ja", minUren: -5, minScore: 9, bedragCents: 9_999_999, winkel: "  " })).toMatchObject({ aan: false, minUren: 1, minScore: 5, bedragCents: 50_000, winkel: STANDAARD_REGELS.winkel });
  });

  it("alleen genoeg uren én een goede beoordeling verdient een bon", () => {
    const r = { ...STANDAARD_REGELS, aan: true };
    expect(verdientBon(r, { minuten: 100 * 60, score: 4.5, beoordelingen: 3 })).toBe(true);
    expect(verdientBon(r, { minuten: 99 * 60, score: 5, beoordelingen: 10 })).toBe(false);
    expect(verdientBon(r, { minuten: 200 * 60, score: 4.4, beoordelingen: 10 })).toBe(false);
    expect(verdientBon(r, { minuten: 200 * 60, score: 5, beoordelingen: 2 })).toBe(false);
  });

  it("kent niets toe zolang de regeling uit staat, en daarna één bon per werker per kwartaal met de code in de chat", async () => {
    expect(await kenBonToe({ userId: "w1", kwartaal: "2026-K3", code: "ABCD-1234", door: "admin-1" }, nu())).toMatchObject({ ok: false });
    expect(berichten.length).toBe(0);

    kv.set("systeem:cadeaubon", { ...STANDAARD_REGELS, aan: true });
    expect(await kenBonToe({ userId: "w1", kwartaal: "2026-K3", code: "ab", door: "admin-1" }, nu())).toMatchObject({ ok: false });
    const uit = await kenBonToe({ userId: "w1", kwartaal: "2026-K3", code: "ABCD-1234", door: "admin-1" }, nu());
    expect(uit).toMatchObject({ ok: true, bon: { bedragCents: 2500, winkel: "bol", code: "ABCD-1234" } });
    expect(berichten.at(-1)).toMatchObject({ threadId: "support-w1", text: expect.stringContaining("ABCD-1234") });
    expect(berichten.at(-1)?.text).toContain("€ 25,00");

    expect(await kenBonToe({ userId: "w1", kwartaal: "2026-K3", code: "ANDERS-99", door: "admin-1" }, nu())).toMatchObject({ ok: false });
    expect(berichten.filter((b) => b.threadId === "support-w1").length).toBe(1);
  });
});
