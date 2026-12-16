import { beforeEach, describe, expect, it, vi } from "vitest";

// De mail "je ID-controle werkt weer" (16 dec 2026): persoonlijk (met excuses) aan wie vastliep, algemeen aan elke andere werker
// zonder ID-controle; nooit naar een ingediende of goedgekeurde controle, testadressen, geblokkeerde of onbevestigde accounts,
// bedrijven of de privé-accounts van de eigenaar; per werker één keer, pas gemarkeerd als de mail echt weg is.

type U = {
  id: string;
  email: string;
  fullName: string;
  emailVerifiedAt: Date | null;
  disabledAt: Date | null;
  kycStatus: string;
  memberships: { role: string; tenantId: string }[];
};
const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  gebruikers: [] as U[],
  mails: [] as { to: string; subject: string; kind: string; text: string; html: string }[],
  mailOk: true,
  eigen: { users: {} as Record<string, true>, tenants: {} as Record<string, true> },
}));

vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (h.kv.has(k) ? structuredClone(h.kv.get(k)) : null),
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, structuredClone(v)),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findMany: async () => h.gebruikers } } }));
vi.mock("@/lib/env", () => ({ env: { APP_BASE_URL: "https://zf.test" } }));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/mail", () => ({
  sendMail: async (m: { to: string; subject: string; kind: string; text: string; html: string }) => {
    h.mails.push(m);
    return { id: "m", delivered: h.mailOk, transport: "smtp" };
  },
}));
vi.mock("@/lib/mail/taal", () => ({ mailTaalVoorWerker: async (id: string) => (id.startsWith("pl") ? "pl" : id.startsWith("de") ? "de" : "nl") }));
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => h.eigen }));

import { ID_HERSTEL_PREFIX, MAX_PER_RUN, inDoelgroep, meldIdHerstel } from "@/lib/onboarding/id-herstel-melding";
import { ID_HERSTEL_ALGEMEEN, ID_HERSTEL_PERSOONLIJK, idHerstelTekst } from "@/lib/onboarding/id-herstel-teksten";
import { idHerstelEmail } from "@/lib/mail/werker/id-herstel";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";

const mk = (id: string, extra: Partial<U> = {}): U => ({
  id,
  email: `${id}@werker.nl`,
  fullName: `Naam ${id}`,
  emailVerifiedAt: new Date("2026-12-01T10:00:00+01:00"),
  disabledAt: null,
  kycStatus: "NOT_STARTED",
  memberships: [{ role: "FREELANCER", tenantId: "t-werkers" }],
  ...extra,
});
const basis = { email: "a@werker.nl", disabledAt: null, emailVerifiedAt: new Date(), kycStatus: "NOT_STARTED", rollen: ["FREELANCER"] };

beforeEach(() => {
  h.kv.clear();
  h.gebruikers = [];
  h.mails = [];
  h.mailOk = true;
  h.eigen = { users: {}, tenants: {} };
});

describe("wie de mail krijgt", () => {
  it("algemeen: alleen werkers zonder ID-controle (nooit gedaan of verlopen)", () => {
    expect(inDoelgroep(basis, false)).toBe(true);
    expect(inDoelgroep({ ...basis, kycStatus: "EXPIRED" }, false)).toBe(true);
    expect(inDoelgroep({ ...basis, kycStatus: "PENDING" }, false)).toBe(false);
    expect(inDoelgroep({ ...basis, kycStatus: "VERIFIED" }, false)).toBe(false);
    expect(inDoelgroep({ ...basis, kycStatus: "REJECTED" }, false)).toBe(false);
  });
  it("persoonlijk: ook na een eerder afgewezen controle, maar nooit als hij nu ingediend of goedgekeurd is", () => {
    expect(inDoelgroep({ ...basis, kycStatus: "REJECTED" }, true)).toBe(true);
    expect(inDoelgroep({ ...basis, kycStatus: "PENDING" }, true)).toBe(false);
    expect(inDoelgroep({ ...basis, kycStatus: "VERIFIED" }, true)).toBe(false);
  });
  it("nooit naar testadressen, geblokkeerde of onbevestigde accounts, of iemand die ook een andere rol heeft", () => {
    expect(inDoelgroep({ ...basis, email: "a@werker.test" }, true)).toBe(false);
    expect(inDoelgroep({ ...basis, disabledAt: new Date() }, true)).toBe(false);
    expect(inDoelgroep({ ...basis, emailVerifiedAt: null }, true)).toBe(false);
    expect(inDoelgroep({ ...basis, rollen: ["FREELANCER", "HQ_ADMIN"] }, true)).toBe(false);
    expect(inDoelgroep({ ...basis, rollen: [] }, true)).toBe(false);
  });
});

describe("versturen", () => {
  it("droog: alleen aantallen, er gaat niets uit", async () => {
    h.gebruikers = [mk("a"), mk("b"), mk("c", { kycStatus: "VERIFIED" })];
    const t = await meldIdHerstel({ verstuur: false, persoonlijk: ["b"] });
    expect(t).toMatchObject({ werkers: 3, overgeslagen: 1, teMelden: 2, persoonlijk: 1, algemeen: 1, verstuurd: 0 });
    expect(h.mails).toHaveLength(0);
  });

  it("wie vastliep krijgt de persoonlijke mail (eerst), de rest de algemene; elk één keer", async () => {
    h.gebruikers = [mk("a"), mk("b", { kycStatus: "REJECTED" }), mk("plc")];
    const t = await meldIdHerstel({ verstuur: true, persoonlijk: ["b"] });
    expect(t.verstuurd).toBe(3);
    expect(h.mails[0]!.to).toBe("b@werker.nl");
    expect(h.mails[0]!.subject).toBe(ID_HERSTEL_PERSOONLIJK.nl.subject);
    expect(h.mails.find((m) => m.to === "a@werker.nl")!.subject).toBe(ID_HERSTEL_ALGEMEEN.nl.subject);
    expect(h.mails.find((m) => m.to === "plc@werker.nl")!.subject).toBe(ID_HERSTEL_ALGEMEEN.pl.subject);
    expect(h.kv.get(`${ID_HERSTEL_PREFIX}b`)).toMatchObject({ soort: "persoonlijk" });
    h.mails = [];
    const t2 = await meldIdHerstel({ verstuur: true, persoonlijk: ["b"] });
    expect(t2).toMatchObject({ alGemeld: 3, teMelden: 0, verstuurd: 0 });
    expect(h.mails).toHaveLength(0);
  });

  it("een mail die niet aankwam wordt niet gemarkeerd: de volgende keer opnieuw", async () => {
    h.gebruikers = [mk("a")];
    h.mailOk = false;
    const t = await meldIdHerstel({ verstuur: true, persoonlijk: [] });
    expect(t).toMatchObject({ verstuurd: 0, nietBereikt: 1 });
    expect(h.kv.has(`${ID_HERSTEL_PREFIX}a`)).toBe(false);
  });

  it("de privé-accounts van de eigenaar en testadressen krijgen niets", async () => {
    h.gebruikers = [mk("eigen"), mk("x", { email: "x@zf.test" })];
    h.eigen = { users: { eigen: true }, tenants: {} };
    const t = await meldIdHerstel({ verstuur: true, persoonlijk: ["eigen", "x"] });
    expect(t).toMatchObject({ overgeslagen: 2, verstuurd: 0 });
    expect(h.mails).toHaveLength(0);
  });

  it(`hoogstens ${MAX_PER_RUN} per keer; de rest blijft over`, async () => {
    h.gebruikers = Array.from({ length: MAX_PER_RUN + 3 }, (_, i) => mk(`w${i}`));
    const t = await meldIdHerstel({ verstuur: true, persoonlijk: [] });
    expect(t).toMatchObject({ verstuurd: MAX_PER_RUN, overgebleven: 3 });
  });
});

describe("de mail", () => {
  it("vijf talen met drie stappen; een machinetaal krijgt Engels", () => {
    for (const tabel of [ID_HERSTEL_ALGEMEEN, ID_HERSTEL_PERSOONLIJK]) {
      for (const taal of ["nl", "en", "pl", "ro", "uk"] as const) {
        expect(tabel[taal].subject.length).toBeGreaterThan(5);
        expect(tabel[taal].stappen).toHaveLength(3);
        expect(tabel[taal].hoi).toContain("{naam}");
      }
    }
    expect(idHerstelTekst("algemeen", "de")).toBe(ID_HERSTEL_ALGEMEEN.en);
  });

  it("voornaam, drie stappen en een knop naar de verificatie; de naam is ge-escaped", () => {
    const m = idHerstelEmail("<b>Jan</b> de Vries", "https://zf.test/", "nl", "persoonlijk");
    expect(m.subject).toBe(ID_HERSTEL_PERSOONLIJK.nl.subject);
    expect(m.kind).toBe("onboarding-reminder");
    expect(m.text).toContain("https://zf.test/dashboard/verificatie");
    expect(m.text).toContain("1. ");
    expect(m.text).toContain("3. ");
    expect(m.html).toContain("https://zf.test/dashboard/verificatie");
    expect(m.html).not.toContain("<b>Jan</b>");
    expect(m.html).toContain("&lt;b&gt;Jan&lt;/b&gt;");
  });

  it("de markering wordt gewist met het account (AVG)", () => {
    expect(ERASABLE_KV_PREFIXES).toContain(ID_HERSTEL_PREFIX);
  });
});
