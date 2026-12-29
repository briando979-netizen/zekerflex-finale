import { beforeEach, describe, expect, it, vi } from "vitest";

// De eenmalige herinnering "maak je account af" (27 dec 2026, eigenaar: "stuur naar iedereen die nog geen account af heeft,
// behalve op een klus reageren maakt niet uit"). Dezelfde herinnering als de dagelijkse taak en de knop in Admin; nooit naar
// geblokkeerde accounts, beheerders/sales, testadressen, adressen van ZekerFlex zelf, testbedrijven, de privé-accounts van de
// eigenaar, harde bounces of wie net een herinnering kreeg; per account één keer, hoogstens 40 per keer, droog = niets weg.

type U = {
  id: string;
  email: string;
  fullName: string;
  disabledAt: Date | null;
  emailVerifiedAt: Date | null;
  kycStatus: string;
  createdAt: Date;
  freelancerProfile: { id: string } | null;
  memberships: { role: string; tenantId: string; tenant: { name: string } }[];
};
type Voorbereid = { soort: "email" | "werker" | "bedrijf"; laatsteAt: string | null } | null;

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  gebruikers: [] as U[],
  /** wat herinneringVoorbereiden per account teruggeeft (ontbreekt = niets af te ronden) */
  stand: new Map<string, Voorbereid>(),
  verstuurd: [] as string[],
  /** met welke opties herinneringVoorbereiden werd aangeroepen, per account */
  opties: new Map<string, unknown>(),
  mailOk: true,
  bounces: new Set<string>(),
  eigen: { users: {} as Record<string, true>, tenants: {} as Record<string, true> },
}));

vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (h.kv.has(k) ? structuredClone(h.kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, structuredClone(v)),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findMany: async () => h.gebruikers } } }));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/mail/bounce-opslag", () => ({ heeftHardeBounce: async (e: string) => h.bounces.has(e) }));
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => h.eigen }));
vi.mock("@/lib/onboarding/reminders", () => ({
  herinneringVoorbereiden: async (u: { id: string }, _nu: Date, opts: unknown) => {
    h.opties.set(u.id, opts);
    const s = h.stand.get(u.id);
    if (!s) return null;
    return {
      ...s,
      stuur: async () => {
        if (!h.mailOk) return false;
        h.verstuurd.push(u.id);
        return true;
      },
    };
  },
}));

import { AFMAAK_PREFIX, MAX_PER_RUN, RECENT_MS, afmaakRonde, afmaakSleutel, buitenRonde, recentGehad } from "@/lib/onboarding/afmaak-ronde";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";

const NU = Date.parse("2026-12-27T17:00:00+01:00");
const werker = (id: string, extra: Partial<U> = {}): U => ({
  id,
  email: `${id}@werker.nl`,
  fullName: `Naam ${id}`,
  disabledAt: null,
  emailVerifiedAt: new Date("2026-11-01T10:00:00+01:00"),
  kycStatus: "NOT_STARTED",
  createdAt: new Date("2026-11-01T10:00:00+01:00"),
  freelancerProfile: null,
  memberships: [{ role: "FREELANCER", tenantId: "t-werkers", tenant: { name: "Werkers" } }],
  ...extra,
});

beforeEach(() => {
  h.kv.clear();
  h.gebruikers = [];
  h.stand.clear();
  h.opties.clear();
  h.verstuurd = [];
  h.mailOk = true;
  h.bounces.clear();
  h.eigen = { users: {}, tenants: {} };
});

describe("buitenRonde en recentGehad (puur)", () => {
  const basis = { email: "a@werker.nl", disabledAt: null, rollen: ["FREELANCER"], bedrijven: [] as { naam: string; eigenTest: boolean }[] };
  it("een gewone werker of een gewoon bedrijf hoort erbij", () => {
    expect(buitenRonde(basis)).toBe(false);
    expect(buitenRonde({ ...basis, rollen: ["HQ_ADMIN"], bedrijven: [{ naam: "Bakkerij De Molen", eigenTest: false }] })).toBe(false);
  });
  it("geblokkeerd, testadres, eigen domein, geen rol, beheer of sales, testbedrijf: buiten de ronde", () => {
    expect(buitenRonde({ ...basis, disabledAt: new Date() })).toBe(true);
    expect(buitenRonde({ ...basis, email: "iemand@zekerflex.test" })).toBe(true);
    expect(buitenRonde({ ...basis, email: "info@zekerflex.com" })).toBe(true);
    expect(buitenRonde({ ...basis, email: "team@ZekerFlex.nl" })).toBe(true);
    expect(buitenRonde({ ...basis, rollen: [] })).toBe(true);
    expect(buitenRonde({ ...basis, rollen: ["FREELANCER", "PLATFORM_ADMIN"] })).toBe(true);
    expect(buitenRonde({ ...basis, rollen: ["SALES"] })).toBe(true);
    expect(buitenRonde({ ...basis, rollen: ["HQ_ADMIN"], bedrijven: [{ naam: "Test Horeca BV", eigenTest: false }] })).toBe(true);
    // in het beheer als eigen test gemarkeerd, ook met een gewone naam
    expect(buitenRonde({ ...basis, rollen: ["HQ_ADMIN"], bedrijven: [{ naam: "Bakkerij De Molen", eigenTest: true }] })).toBe(true);
  });
  it("recent = de laatste 2 dagen", () => {
    expect(recentGehad(null, NU)).toBe(false);
    expect(recentGehad(new Date(NU - RECENT_MS + 60_000).toISOString(), NU)).toBe(true);
    expect(recentGehad(new Date(NU - RECENT_MS - 60_000).toISOString(), NU)).toBe(false);
    expect(recentGehad("geen datum", NU)).toBe(false);
  });
});

describe("afmaakRonde", () => {
  it("droog: telt per soort en verstuurt niets", async () => {
    h.gebruikers = [werker("w1"), werker("w2"), werker("klaar"), werker("onbevestigd", { emailVerifiedAt: null }), werker("b1", { memberships: [{ role: "HQ_ADMIN", tenantId: "t1", tenant: { name: "Café De Hoek" } }] })];
    h.stand.set("w1", { soort: "werker", laatsteAt: null });
    h.stand.set("w2", { soort: "werker", laatsteAt: null });
    h.stand.set("onbevestigd", { soort: "email", laatsteAt: null });
    h.stand.set("b1", { soort: "bedrijf", laatsteAt: null });
    const t = await afmaakRonde({ verstuur: false, nu: NU });
    expect(t).toMatchObject({ accounts: 5, klaar: 1, teSturen: 4, werker: 2, email: 1, bedrijf: 1, verstuurd: 0 });
    expect(h.verstuurd).toEqual([]);
    expect([...h.kv.keys()]).toEqual([]);
  });

  it("slaat uitzonderingen over: testadres, eigen account, testbedrijf, harde bounce, recent gehad", async () => {
    h.gebruikers = [
      werker("test", { email: "x@zekerflex.test" }),
      werker("eigen"),
      werker("tb", { memberships: [{ role: "HQ_ADMIN", tenantId: "t2", tenant: { name: "Test Bedrijf" } }] }),
      werker("bounce"),
      werker("recent"),
      werker("ok"),
    ];
    h.eigen = { users: { eigen: true }, tenants: {} };
    h.bounces.add("bounce@werker.nl");
    for (const g of h.gebruikers) h.stand.set(g.id, { soort: "werker", laatsteAt: null });
    h.stand.set("recent", { soort: "werker", laatsteAt: new Date(NU - 60 * 60 * 1000).toISOString() });
    const t = await afmaakRonde({ verstuur: true, nu: NU });
    expect(t).toMatchObject({ overgeslagen: 4, recentGehad: 1, teSturen: 1, verstuurd: 1 });
    expect(h.verstuurd).toEqual(["ok"]);
  });

  it("per account één keer: pas gemarkeerd als de mail echt weg is, en een tweede ronde slaat hem over", async () => {
    h.gebruikers = [werker("w1"), werker("w2")];
    h.stand.set("w1", { soort: "werker", laatsteAt: null });
    h.stand.set("w2", { soort: "werker", laatsteAt: null });
    h.mailOk = false;
    const mislukt = await afmaakRonde({ verstuur: true, nu: NU });
    expect(mislukt).toMatchObject({ verstuurd: 0, nietBereikt: 2 });
    expect(h.kv.has(`${AFMAAK_PREFIX}w1`)).toBe(false);

    h.mailOk = true;
    const eerste = await afmaakRonde({ verstuur: true, nu: NU });
    expect(eerste).toMatchObject({ verstuurd: 2 });
    const tweede = await afmaakRonde({ verstuur: true, nu: NU });
    expect(tweede).toMatchObject({ alGestuurd: 2, teSturen: 0, verstuurd: 0 });
    expect(h.verstuurd).toEqual(["w1", "w2"]);
  });

  it(`hoogstens ${MAX_PER_RUN} per keer; de rest blijft over voor de volgende aanroep`, async () => {
    h.gebruikers = Array.from({ length: MAX_PER_RUN + 5 }, (_, i) => werker(`w${i}`));
    for (const g of h.gebruikers) h.stand.set(g.id, { soort: "werker", laatsteAt: null });
    const t = await afmaakRonde({ verstuur: true, nu: NU });
    expect(t).toMatchObject({ teSturen: MAX_PER_RUN + 5, verstuurd: MAX_PER_RUN, overgebleven: 5 });
    const rest = await afmaakRonde({ verstuur: true, nu: NU });
    expect(rest).toMatchObject({ alGestuurd: MAX_PER_RUN, verstuurd: 5, overgebleven: 0 });
  });

  it("de KV-sleutel wordt gewist met het account (AVG)", () => {
    expect(ERASABLE_KV_PREFIXES).toContain(AFMAAK_PREFIX);
    // het wissen pakt "<voorvoegsel><userId>" en alles wat met "<voorvoegsel><userId>:" begint (lib/privacy/user-kv.ts)
    expect(afmaakSleutel("w1")).toBe(`${AFMAAK_PREFIX}w1`);
    expect(afmaakSleutel("w1", "r2").startsWith(`${AFMAAK_PREFIX}w1:`)).toBe(true);
  });

  it("een volgende ronde (29 dec 2026) heeft een eigen sleutel en zegt niet nog eens 'Laatste herinnering'", async () => {
    h.gebruikers = [werker("w1"), werker("w2")];
    h.stand.set("w1", { soort: "werker", laatsteAt: null });
    h.stand.set("w2", { soort: "werker", laatsteAt: null });
    const eerste = await afmaakRonde({ verstuur: true, nu: NU });
    expect(eerste).toMatchObject({ verstuurd: 2 });
    expect(h.opties.get("w1")).toEqual({});

    // de ronde van 27 dec houdt de tweede ronde niet tegen; binnen de tweede ronde weer één keer per account
    const later = NU + RECENT_MS + 60_000;
    const tweede = await afmaakRonde({ verstuur: true, nu: later, ronde: "r2" });
    expect(tweede).toMatchObject({ alGestuurd: 0, verstuurd: 2 });
    expect(h.opties.get("w1")).toEqual({ nietLaatste: true });
    expect(h.kv.has(afmaakSleutel("w1", "r2"))).toBe(true);
    const nogEens = await afmaakRonde({ verstuur: true, nu: later, ronde: "r2" });
    expect(nogEens).toMatchObject({ alGestuurd: 2, verstuurd: 0 });

    // een ongeldige naam telt als de eerste ronde (geen sleutel met vreemde tekens)
    const vreemd = await afmaakRonde({ verstuur: false, nu: later, ronde: "x:y" });
    expect(vreemd).toMatchObject({ alGestuurd: 2 });
  });
});
