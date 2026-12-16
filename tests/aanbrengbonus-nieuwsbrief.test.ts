import { beforeEach, describe, expect, it, vi } from "vitest";

// De eenmalige nieuwsbrief over de aanbrengbonus (16 dec 2026): elke werker, in zijn taal, met zijn eigen link en een werkende
// afmeldlink; nooit naar wie zich afmeldde, testadressen, uitgeschakelde of onbevestigde accounts, bedrijven of de privé-accounts
// van de eigenaar; niets als de vlag uit staat; per werker één keer, hoogstens 40 per aanroep; één campagne in Beheer →
// Nieuwsbrief. Bedrag, uren en dagen komen uit de regeling zelf.

type U = {
  id: string;
  email: string;
  fullName: string;
  emailVerifiedAt: Date | null;
  disabledAt: Date | null;
  freelancerProfile: { id: string } | null;
  memberships: { role: string; tenantId: string }[];
};
type Verstuurd = { to: string; from?: string; replyTo?: string; subject: string; kind: string; text: string; html: string; listUnsubscribe?: string };
const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  gebruikers: [] as U[],
  mails: [] as Verstuurd[],
  mailOk: true,
  onderdrukt: new Set<string>(),
  eigen: { users: {} as Record<string, string>, tenants: {} as Record<string, string> },
  vlag: true,
  vlagNee: new Set<string>(),
  geenLink: new Set<string>(),
  links: [] as string[],
}));

vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (h.kv.has(k) ? structuredClone(h.kv.get(k)) : null),
  kvGetMany: async (keys: string[]) => new Map(keys.filter((k) => h.kv.has(k)).map((k) => [k, structuredClone(h.kv.get(k))])),
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, structuredClone(v)),
  kvSetIfAbsent: async (k: string, v: unknown) => {
    if (h.kv.has(k)) return false;
    h.kv.set(k, structuredClone(v));
    return true;
  },
  kvDelete: async (k: string) => void h.kv.delete(k),
  kvListValues: async (prefix: string) => [...h.kv.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => structuredClone(v)),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findMany: async () => h.gebruikers } } }));
vi.mock("@/lib/env", () => ({
  env: { APP_BASE_URL: "https://zf.test", AUTH_SECRET: "geheim-voor-de-test-geheim-voor-de-test", MAIL_NIEUWSBRIEF_FROM: "nieuwsbrief@zf.test", MAIL_REPLY_TO: "info@zf.test" },
}));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/mail", () => ({
  sendMail: async (m: Verstuurd) => {
    h.mails.push(m);
    if (h.onderdrukt.has(m.to)) return { id: "m", delivered: false, transport: "smtp", suppressed: "afgemeld" };
    return { id: "m", delivered: h.mailOk, transport: "smtp" };
  },
}));
vi.mock("@/lib/mail/taal", () => ({
  mailTaalVoorWerker: async (id: string) =>
    id.startsWith("pl") ? "pl" : id.startsWith("ro") ? "ro" : id.startsWith("uk") ? "uk" : id.startsWith("en") ? "en" : id.startsWith("de") ? "de" : "nl",
}));
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => h.eigen }));
vi.mock("@/lib/flags", () => ({
  featureEnabled: async (key: string, ctx?: { userId?: string }) => key === "aanbrengbonus" && h.vlag && !(ctx?.userId && h.vlagNee.has(ctx.userId)),
}));
vi.mock("@/lib/rewards/aanbrengbonus-server", () => ({
  aanbrengLink: async (id: string) => {
    if (h.geenLink.has(id)) return null;
    h.links.push(id);
    return `https://zf.test/tip/CODE${id.toUpperCase()}`;
  },
}));

import {
  AANBRENG_CAMPAGNE_ID,
  AANBRENG_MAIL_PREFIX,
  AANBRENG_MAIL_SLOT,
  MAX_PER_RUN,
  MAX_POGINGEN,
  SLA_OVER_REDENEN,
  meldAanbrengbonus,
  slaOverReden,
} from "@/lib/newsletter/aanbrengbonus-melding";
import { AANBRENGBONUS_MAIL, aanbrengbonusMailTekst } from "@/lib/newsletter/aanbrengbonus-teksten";
import { aanbrengbonusEmail, aanbrengbonusOnderwerpNl, aanbrengbonusVoorbeeldTekstNl, aanbrengbonusWaarden } from "@/lib/mail/werker/aanbrengbonus";
import { accountOptOutToken, optOutAccountMail, verifyAccountOptOutToken } from "@/lib/newsletter/audience";
import { getCampaign, listCampaigns, listSubscribers, subscribe, unsubscribe } from "@/lib/newsletter/store";
import { unsubscribeAny } from "@/lib/newsletter/unsubscribe";
import { setCategory, setUnsubscribedAll } from "@/lib/mail/prefs";
import { isOptionalCategory, mailCategoryForKind } from "@/lib/mail/categories";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";
import { AANBRENG_PAGINA, AANBRENGBONUS_CENTEN, DREMPEL_MINUTEN, UITBETAAL_DAGEN } from "@/lib/rewards/aanbrengbonus";

const mk = (id: string, extra: Partial<U> = {}): U => ({
  id,
  email: `${id}@werker.nl`,
  fullName: `Naam ${id}`,
  emailVerifiedAt: new Date("2026-12-01T10:00:00+01:00"),
  disabledAt: null,
  freelancerProfile: { id: `fp-${id}` },
  memberships: [{ role: "FREELANCER", tenantId: "t-werkers" }],
  ...extra,
});
const basis = { email: "a@werker.nl", disabledAt: null, emailVerifiedAt: new Date(), heeftWerkersprofiel: true, rollen: ["FREELANCER"] };

beforeEach(() => {
  h.kv.clear();
  h.gebruikers = [];
  h.mails = [];
  h.mailOk = true;
  h.onderdrukt = new Set();
  h.eigen = { users: {}, tenants: {} };
  h.vlag = true;
  h.vlagNee = new Set();
  h.geenLink = new Set();
  h.links = [];
});

describe("wie de mail krijgt", () => {
  it("een gewone werker wel", () => {
    expect(slaOverReden(basis)).toBeNull();
  });
  it("nooit een uitgeschakeld of onbevestigd account, een test- of intern adres", () => {
    expect(slaOverReden({ ...basis, disabledAt: new Date() })).toBe("uitgeschakeld");
    expect(slaOverReden({ ...basis, emailVerifiedAt: null })).toBe("niet-bevestigd");
    expect(slaOverReden({ ...basis, email: "a@werker.test" })).toBe("testadres");
    expect(slaOverReden({ ...basis, email: "a@example.com" })).toBe("testadres");
    expect(slaOverReden({ ...basis, email: "marcello@zekerflex.com" })).toBe("testadres");
  });
  it("nooit iemand met ook een andere rol (beheer, sales, bedrijf), en nooit een werker zonder werkersprofiel (zijn link telt niet)", () => {
    expect(slaOverReden({ ...basis, rollen: ["FREELANCER", "HQ_ADMIN"] })).toBe("andere-rol");
    expect(slaOverReden({ ...basis, rollen: ["HQ_ADMIN"] })).toBe("andere-rol");
    expect(slaOverReden({ ...basis, rollen: [] })).toBe("andere-rol");
    expect(slaOverReden({ ...basis, heeftWerkersprofiel: false })).toBe("geen-werkersprofiel");
  });
});

describe("de droge telling", () => {
  it("alleen aantallen per taal en per reden; er gaat niets uit en er wordt niets bewaard", async () => {
    h.gebruikers = [
      mk("a"),
      mk("pl1"),
      mk("pl2"),
      mk("ro1"),
      mk("uk1"),
      mk("de1"), // een machinetaal: Engels
      mk("off", { disabledAt: new Date() }),
      mk("nb", { emailVerifiedAt: null }),
      mk("tst", { email: "tst@zf.test" }),
      mk("bed", { memberships: [{ role: "FREELANCER", tenantId: "t1" }, { role: "HQ_ADMIN", tenantId: "t2" }] }),
      mk("zonder", { freelancerProfile: null }),
      mk("eigen"),
    ];
    h.eigen = { users: { eigen: "2026-11-22T00:00:00.000Z" }, tenants: {} };
    const t = await meldAanbrengbonus({ verstuur: false });
    expect(t).toMatchObject({ vlagUit: false, bezig: false, werkers: 12, overgeslagen: 6, teMelden: 6, verstuurd: 0, overgebleven: 0, campagne: null });
    expect(t.redenen).toMatchObject({ uitgeschakeld: 1, "niet-bevestigd": 1, testadres: 1, "andere-rol": 1, "geen-werkersprofiel": 1, "eigen-test": 1, afgemeld: 0, voorkeur: 0, "vlag-uit": 0 });
    expect(t.talen).toEqual({ nl: 1, pl: 2, ro: 1, uk: 1, en: 1 });
    expect(Object.keys(t.redenen).sort()).toEqual([...SLA_OVER_REDENEN].sort());
    expect(h.mails).toHaveLength(0);
    expect(h.links).toHaveLength(0); // een droge telling maakt geen persoonlijke codes aan
    expect([...h.kv.keys()]).toEqual([]);
    expect(JSON.stringify(t)).not.toMatch(/werker\.nl|Naam /); // geen adressen of namen
  });
});

describe("afmelden", () => {
  beforeEach(() => {
    h.gebruikers = [mk("a"), mk("b"), mk("c"), mk("d"), mk("e"), mk("f")];
  });

  it("wie zich afmeldde voor de nieuwsbrief of via een afmeldlink krijgt niets", async () => {
    await subscribe("a@werker.nl", "test");
    await unsubscribe((await listSubscribers())[0]!.token);
    await optOutAccountMail("b@werker.nl");
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t.redenen.afgemeld).toBe(2);
    expect(t.verstuurd).toBe(4);
    expect(h.mails.map((m) => m.to).sort()).toEqual(["c@werker.nl", "d@werker.nl", "e@werker.nl", "f@werker.nl"]);
  });

  it("wie niet-essentiële mail of de nieuwsbrief uit zette in zijn voorkeuren krijgt niets", async () => {
    await setCategory("c@werker.nl", "nieuwsbrief", false);
    await setUnsubscribedAll("d@werker.nl", true);
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t.redenen.voorkeur).toBe(2);
    expect(h.mails.map((m) => m.to).sort()).toEqual(["a@werker.nl", "b@werker.nl", "e@werker.nl", "f@werker.nl"]);
  });

  it("een andere categorie uit (bijv. herinneringen) houdt de nieuwsbrief niet tegen", async () => {
    await setCategory("c@werker.nl", "herinneringen", false);
    const t = await meldAanbrengbonus({ verstuur: false });
    expect(t.teMelden).toBe(6);
  });

  it("de afmeldlink in de mail werkt: daarna krijgt die werker niets meer", async () => {
    await meldAanbrengbonus({ verstuur: true });
    const mail = h.mails.find((m) => m.to === "a@werker.nl")!;
    const token = /token=([^"&\s]+)/.exec(mail.listUnsubscribe ?? "")![1]!;
    expect(await unsubscribeAny(decodeURIComponent(token))).toBe(true);
    h.kv.delete(`${AANBRENG_MAIL_PREFIX}a`); // alsof hij hem nog niet had gekregen
    h.mails = [];
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t.redenen.afgemeld).toBe(1);
    expect(h.mails.map((m) => m.to)).not.toContain("a@werker.nl");
  });
});

describe("de vlag", () => {
  it("uit = niets versturen, niets bewaren, en dat melden (droog en echt)", async () => {
    h.gebruikers = [mk("a"), mk("b")];
    h.vlag = false;
    for (const verstuur of [false, true]) {
      const t = await meldAanbrengbonus({ verstuur });
      expect(t).toMatchObject({ vlagUit: true, teMelden: 0, verstuurd: 0, werkers: 0 });
    }
    expect(h.mails).toHaveLength(0);
    expect([...h.kv.keys()]).toEqual([]);
  });

  it("de pagina kijkt per werker naar de vlag: een werker voor wie hij uit staat krijgt geen knop naar die pagina", async () => {
    h.gebruikers = [mk("a"), mk("b")];
    h.vlagNee = new Set(["b"]);
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t.redenen["vlag-uit"]).toBe(1);
    expect(h.mails.map((m) => m.to)).toEqual(["a@werker.nl"]);
  });
});

describe("versturen", () => {
  it("elke werker in zijn eigen taal; een machinetaal krijgt Engels; met zijn eigen link", async () => {
    h.gebruikers = [mk("a"), mk("pl1"), mk("ro1"), mk("uk1"), mk("en1"), mk("de1")];
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t).toMatchObject({ verstuurd: 6, teMelden: 6, overgebleven: 0, nietBereikt: 0 });
    expect(t.talen).toEqual({ nl: 1, pl: 1, ro: 1, uk: 1, en: 2 });
    const per = (to: string) => h.mails.find((m) => m.to === to)!;
    expect(per("a@werker.nl").subject).toBe("Verdien € 30 per bedrijf dat je bij ZekerFlex aanmeldt");
    expect(per("pl1@werker.nl").subject).toBe(aanbrengbonusEmail({ email: "x@y.nl", fullName: "X", link: "l", afmeldToken: "t", taal: "pl" }).subject);
    expect(per("pl1@werker.nl").subject).toContain("30");
    expect(per("ro1@werker.nl").subject).toContain("Câștigă");
    expect(per("uk1@werker.nl").subject).toContain("Заробляй");
    expect(per("de1@werker.nl").subject).toBe("Earn € 30 for every company you bring to ZekerFlex");
    for (const m of h.mails) {
      const id = m.to.split("@")[0]!;
      expect(m.text).toContain(`https://zf.test/tip/CODE${id.toUpperCase()}`); // zijn eigen link, niet die van een ander
      expect(m.html).toContain(`https://zf.test/tip/CODE${id.toUpperCase()}`);
    }
  });

  it("per werker één keer: een tweede aanroep stuurt niets meer", async () => {
    h.gebruikers = [mk("a"), mk("b")];
    const t1 = await meldAanbrengbonus({ verstuur: true });
    expect(t1.verstuurd).toBe(2);
    expect(h.kv.get(`${AANBRENG_MAIL_PREFIX}a`)).toMatchObject({ status: "verstuurd" });
    h.mails = [];
    const t2 = await meldAanbrengbonus({ verstuur: true });
    expect(t2).toMatchObject({ alGemeld: 2, teMelden: 0, verstuurd: 0, campagne: null });
    expect(h.mails).toHaveLength(0);
  });

  it(`hoogstens ${MAX_PER_RUN} per aanroep; de rest blijft over en komt in de volgende`, async () => {
    h.gebruikers = Array.from({ length: MAX_PER_RUN + 3 }, (_, i) => mk(`w${String(i).padStart(3, "0")}`));
    const t1 = await meldAanbrengbonus({ verstuur: true });
    expect(t1).toMatchObject({ verstuurd: MAX_PER_RUN, overgebleven: 3, teMelden: MAX_PER_RUN + 3 });
    expect(h.mails).toHaveLength(MAX_PER_RUN);
    const t2 = await meldAanbrengbonus({ verstuur: true });
    expect(t2).toMatchObject({ verstuurd: 3, overgebleven: 0, alGemeld: MAX_PER_RUN });
    expect(h.mails).toHaveLength(MAX_PER_RUN + 3);
    expect(new Set(h.mails.map((m) => m.to)).size).toBe(MAX_PER_RUN + 3); // niemand twee keer
  });

  it("een mail die niet aankwam wordt niet als verstuurd gemarkeerd, krijgt herkansingen en wordt dan opgegeven", async () => {
    h.gebruikers = [mk("a")];
    h.mailOk = false;
    const t1 = await meldAanbrengbonus({ verstuur: true });
    expect(t1).toMatchObject({ verstuurd: 0, nietBereikt: 1 });
    expect(h.kv.get(`${AANBRENG_MAIL_PREFIX}a`)).toMatchObject({ status: "mislukt", pogingen: 1 });
    for (let i = 1; i < MAX_POGINGEN; i++) await meldAanbrengbonus({ verstuur: true });
    expect(h.mails).toHaveLength(MAX_POGINGEN);
    const laatste = await meldAanbrengbonus({ verstuur: true });
    expect(laatste).toMatchObject({ opgegeven: 1, teMelden: 0, verstuurd: 0 });
    expect(h.mails).toHaveLength(MAX_POGINGEN);
    // de campagne telt hem één keer als mislukt, hoe vaak hij ook is geprobeerd
    expect((await getCampaign(AANBRENG_CAMPAGNE_ID))!.failed).toBe(1);
  });

  it("een herkansing die lukt telt in de campagne als afgeleverd en niet meer als mislukt", async () => {
    h.gebruikers = [mk("a"), mk("b")];
    h.mailOk = false;
    await meldAanbrengbonus({ verstuur: true });
    expect(await getCampaign(AANBRENG_CAMPAGNE_ID)).toMatchObject({ delivered: 0, failed: 2, recipients: 2 });
    h.mailOk = true;
    await meldAanbrengbonus({ verstuur: true });
    expect(await getCampaign(AANBRENG_CAMPAGNE_ID)).toMatchObject({ delivered: 2, failed: 0, recipients: 2 });
  });

  it("een werker zonder te maken link krijgt niets (een mail zonder link heeft geen zin) en komt later terug", async () => {
    h.gebruikers = [mk("a"), mk("b")];
    h.geenLink = new Set(["a"]);
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t).toMatchObject({ verstuurd: 1, nietBereikt: 1 });
    expect(h.mails.map((m) => m.to)).toEqual(["b@werker.nl"]);
    h.geenLink = new Set();
    const t2 = await meldAanbrengbonus({ verstuur: true });
    expect(t2).toMatchObject({ verstuurd: 1, alGemeld: 1 });
  });

  it("een adres dat de mailserver onderdrukt (terugkaatsing) wordt gemarkeerd en niet opnieuw geprobeerd", async () => {
    h.gebruikers = [mk("a"), mk("b")];
    h.onderdrukt = new Set(["a@werker.nl"]);
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t).toMatchObject({ verstuurd: 1, onderdrukt: 1, nietBereikt: 0 });
    h.mails = [];
    const t2 = await meldAanbrengbonus({ verstuur: true });
    expect(t2).toMatchObject({ alGemeld: 2, verstuurd: 0 });
    expect(h.mails).toHaveLength(0);
  });

  it("de privé-accounts van de eigenaar en testadressen krijgen niets", async () => {
    h.gebruikers = [mk("eigen"), mk("x", { email: "x@zf.test" })];
    h.eigen = { users: { eigen: "2026-11-22T00:00:00.000Z" }, tenants: {} };
    const t = await meldAanbrengbonus({ verstuur: true });
    expect(t).toMatchObject({ overgeslagen: 2, verstuurd: 0 });
    expect(h.mails).toHaveLength(0);
  });

  it("twee aanroepen tegelijk kan niet: de tweede doet niets; een oud slot wordt overgenomen", async () => {
    h.gebruikers = [mk("a")];
    const nu = Date.parse("2026-12-16T12:00:00Z");
    h.kv.set(AANBRENG_MAIL_SLOT, { at: new Date(nu - 60_000).toISOString() });
    const bezig = await meldAanbrengbonus({ verstuur: true, nu });
    expect(bezig).toMatchObject({ bezig: true, verstuurd: 0 });
    expect(h.mails).toHaveLength(0);
    expect(h.kv.has(AANBRENG_MAIL_SLOT)).toBe(true); // het slot van de ander blijft staan
    h.kv.set(AANBRENG_MAIL_SLOT, { at: new Date(nu - 60 * 60_000).toISOString() });
    const over = await meldAanbrengbonus({ verstuur: true, nu });
    expect(over).toMatchObject({ bezig: false, verstuurd: 1 });
    expect(h.kv.has(AANBRENG_MAIL_SLOT)).toBe(false); // na afloop weer vrij
  });
});

describe("de campagne in Beheer → Nieuwsbrief", () => {
  it("één campagne voor de hele reeks, bijgewerkt per aanroep, met een Nederlands onderwerp en de aantallen", async () => {
    h.gebruikers = Array.from({ length: MAX_PER_RUN + 3 }, (_, i) => mk(`w${String(i).padStart(3, "0")}`));
    const t1 = await meldAanbrengbonus({ verstuur: true });
    expect(t1.campagne).toBe(AANBRENG_CAMPAGNE_ID);
    const eerste = (await getCampaign(AANBRENG_CAMPAGNE_ID))!;
    expect(eerste).toMatchObject({ id: AANBRENG_CAMPAGNE_ID, subject: "Verdien € 30 per bedrijf dat je bij ZekerFlex aanmeldt", delivered: MAX_PER_RUN, failed: 0, recipients: MAX_PER_RUN });
    expect(eerste.bodyText).toContain("[persoonlijke link van de werker]");
    expect(eerste.bodyText).not.toMatch(/werker\.nl/);
    await meldAanbrengbonus({ verstuur: true });
    const na = await listCampaigns();
    expect(na).toHaveLength(1);
    expect(na[0]).toMatchObject({ id: AANBRENG_CAMPAGNE_ID, delivered: MAX_PER_RUN + 3, failed: 0, recipients: MAX_PER_RUN + 3, at: eerste.at });
  });

  it("een droge telling of een aanroep zonder iets te doen laat de geschiedenis met rust", async () => {
    h.gebruikers = [mk("a")];
    await meldAanbrengbonus({ verstuur: false });
    expect(await listCampaigns()).toHaveLength(0);
    await meldAanbrengbonus({ verstuur: true });
    const voor = await getCampaign(AANBRENG_CAMPAGNE_ID);
    await meldAanbrengbonus({ verstuur: true });
    expect(await getCampaign(AANBRENG_CAMPAGNE_ID)).toEqual(voor);
  });
});

describe("de mail", () => {
  const mail = (taal: Parameters<typeof aanbrengbonusEmail>[0]["taal"], naam = "Jan de Vries") =>
    aanbrengbonusEmail({ email: "jan@werker.nl", fullName: naam, link: "https://zf.test/tip/ABC123", afmeldToken: accountOptOutToken("jan@werker.nl"), taal });

  it("vijf talen, elk met alle onderdelen en dezelfde plaatshouders; een machinetaal krijgt Engels", () => {
    for (const taal of ["nl", "en", "pl", "ro", "uk"] as const) {
      const t = AANBRENGBONUS_MAIL[taal];
      expect(t.subject).toContain("{bedrag}");
      expect(t.hoi).toContain("{naam}");
      expect(t.intro).toContain("{bedrag}");
      expect(t.stappen.join(" ")).toContain("{uren}");
      expect(t.stappen.join(" ")).toContain("{bedrag}");
      expect(t.regels.join(" ")).toContain("{dagen}");
      expect(t.regels.join(" ")).toContain("{bedrag}");
      // geen los getal in de tekst: bedrag, uren en dagen komen uit de regeling
      expect(JSON.stringify(t).replace(/\{\w+\}/g, "")).not.toMatch(/\d/);
      for (const v of [t.knop, t.goedKop, t.stappenKop, t.linkKop, t.slot, t.waarom, t.afmelden]) expect(v.length).toBeGreaterThan(3);
    }
    expect(aanbrengbonusMailTekst("de")).toBe(AANBRENGBONUS_MAIL.en);
    expect(aanbrengbonusMailTekst("fr")).toBe(AANBRENGBONUS_MAIL.en);
  });

  it("het bedrag, de uren en de dagen komen uit de regeling zelf", () => {
    expect(AANBRENGBONUS_CENTEN).toBe(3000);
    expect(DREMPEL_MINUTEN).toBe(8 * 60);
    expect(aanbrengbonusWaarden("Jan")).toEqual({ naam: "Jan", bedrag: "€ 30", uren: 8, dagen: UITBETAAL_DAGEN });
    const m = mail("nl");
    expect(m.text).toContain("Zodra dat bedrijf 8 goedgekeurde uren via ZekerFlex heeft, krijg jij € 30.");
    expect(m.text).toContain(`binnen ${UITBETAAL_DAGEN} dagen nadat je hem hebt verdiend`);
    // geen ander bedrag dan het bedrag van de regeling
    expect([...new Set(m.text.match(/€\s?\d+(?:,\d+)?/g))]).toEqual(["€ 30"]);
    expect([...new Set(aanbrengbonusVoorbeeldTekstNl().match(/€\s?\d+(?:,\d+)?/g))]).toEqual(["€ 30"]);
  });

  it("de Nederlandse tekst, letterlijk", () => {
    const m = mail("nl");
    expect(m.subject).toBe("Verdien € 30 per bedrijf dat je bij ZekerFlex aanmeldt");
    expect(m.text.split("\n\n—\n")[0]).toBe(
      [
        "Hoi Jan,",
        "Ken je een bedrijf dat mensen zoekt? Laat het zich via jouw link aanmelden bij ZekerFlex en verdien € 30.",
        "Zo werkt het\n1. Deel je persoonlijke link met een bedrijf dat je kent.\n2. Het bedrijf meldt zich aan via jouw link en plaatst klussen.\n3. Zodra dat bedrijf 8 goedgekeurde uren via ZekerFlex heeft, krijg jij € 30.",
        "Jouw persoonlijke link:\nhttps://zf.test/tip/ABC123",
        "Bekijk je aanbrengbonus: https://zf.test/dashboard/aanbrengbonus",
        "Goed om te weten\n- Je krijgt € 30 één keer per nieuw bedrijf. Alleen een bedrijf dat nog geen account bij ZekerFlex had telt. Meldt het zich via meer links aan, dan telt de eerste.\n- Je eigen bedrijf telt niet, ook niet een bedrijf waar je beheerder of medewerker bent.\n- ZekerFlex maakt de bonus binnen 30 dagen nadat je hem hebt verdiend over naar je eigen rekening. Zorg dat je rekeningnummer in je account staat, anders kunnen we niets overmaken.",
        "Alle voorwaarden staan in je account bij Aanbrengbonus.",
      ].join("\n\n"),
    );
  });

  it("een knop naar de aanbrengpagina, de persoonlijke link, en de naam is ge-escaped", () => {
    const m = mail("nl", "<b>Jan</b> de Vries");
    expect(AANBRENG_PAGINA).toBe("/dashboard/aanbrengbonus");
    expect(m.html).toContain('href="https://zf.test/dashboard/aanbrengbonus"');
    expect(m.html).toContain('href="https://zf.test/tip/ABC123"');
    expect(m.html).not.toContain("<b>Jan</b>");
    expect(m.html).toContain("&lt;b&gt;Jan&lt;/b&gt;");
    expect(m.html).toContain('<html lang="nl">');
    expect(mail("pl").html).toContain('<html lang="pl">');
  });

  it("niet-essentieel (nieuwsbrief) en met een werkende afmeldlink: in de tekst, de html en de List-Unsubscribe", () => {
    const m = mail("en");
    expect(m.kind).toBe("nieuwsbrief");
    expect(isOptionalCategory(mailCategoryForKind(m.kind))).toBe(true);
    expect(mailCategoryForKind(m.kind)).toBe("nieuwsbrief");
    expect(m.from).toBe("nieuwsbrief@zf.test");
    const token = accountOptOutToken("jan@werker.nl");
    expect(verifyAccountOptOutToken(token)).toBe("jan@werker.nl");
    expect(m.text).toContain(`Unsubscribe: https://zf.test/nieuwsbrief/afmelden?token=${encodeURIComponent(token)}`);
    expect(m.html).toContain(`https://zf.test/nieuwsbrief/afmelden?token=${encodeURIComponent(token)}`);
    expect(m.listUnsubscribe).toBe(`https://zf.test/api/nieuwsbrief/afmelden?token=${encodeURIComponent(token)}`);
    for (const taal of ["nl", "pl", "ro", "uk"] as const) {
      expect(mail(taal).text).toContain("/nieuwsbrief/afmelden?token=");
      expect(mail(taal).listUnsubscribe).toContain("/api/nieuwsbrief/afmelden?token=");
    }
  });

  it("de onderwerpregel en het voorbeeld voor Beheer zijn Nederlands, zonder persoonsgegevens", () => {
    expect(aanbrengbonusOnderwerpNl()).toBe("Verdien € 30 per bedrijf dat je bij ZekerFlex aanmeldt");
    const v = aanbrengbonusVoorbeeldTekstNl();
    expect(v).toContain("[persoonlijke link van de werker]");
    expect(v).toContain("https://zf.test/dashboard/aanbrengbonus");
  });
});

describe("opruimen", () => {
  it("de markering per werker wordt gewist met het account (AVG)", () => {
    expect(ERASABLE_KV_PREFIXES).toContain(AANBRENG_MAIL_PREFIX);
  });
});
