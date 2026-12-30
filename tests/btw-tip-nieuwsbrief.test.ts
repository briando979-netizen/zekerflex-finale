import { beforeEach, describe, expect, it, vi } from "vitest";

// De eenmalige tip aan uitzendkrachten (30 dec 2026): met een KVK-inschrijving (btw-nummer van de Belastingdienst, of de KOR met
// alleen het KVK-nummer) reageer je ook op de klussen voor zelfstandigen. Alleen uitzendkrachten van 18 jaar en ouder, in hun
// taal, met een afmeldlink; per werker één keer. De tekst belooft geen gratis btw-nummer zonder KVK.

type U = {
  id: string;
  email: string;
  fullName: string;
  emailVerifiedAt: Date | null;
  disabledAt: Date | null;
  memberships: { role: string; tenantId: string }[];
};
type Verstuurd = { to: string; subject: string; kind: string; text: string; html: string };
const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  gebruikers: [] as U[],
  mails: [] as Verstuurd[],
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
  mailShell: (titel: string, html: string) => `<shell>${titel}${html}</shell>`,
  mailButton: (href: string, label: string) => `<a href="${href}">${label}</a>`,
  sendMail: async (m: Verstuurd) => {
    h.mails.push(m);
    return { id: "m", delivered: true, transport: "smtp" };
  },
}));
vi.mock("@/lib/mail/taal", () => ({ mailTaalVoorWerker: async (id: string) => (id.startsWith("pl") ? "pl" : "nl") }));
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => ({ users: {}, tenants: {} }) }));

import { BTW_TIP_PREFIX, doelgroepReden, meldBtwTip } from "@/lib/newsletter/btw-tip-melding";
import { BTW_TIP_MAIL } from "@/lib/newsletter/btw-tip-teksten";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";

const NU = Date.parse("2026-12-30T10:00:00+01:00");

const mk = (id: string, fiscaal: Record<string, unknown> | null): U => {
  if (fiscaal) h.kv.set(`fiscal:${id}`, fiscaal);
  return {
    id,
    email: `${id}@werker.nl`,
    fullName: `Naam${id} Achternaam`,
    emailVerifiedAt: new Date("2026-12-01T10:00:00+01:00"),
    disabledAt: null,
    memberships: [{ role: "FREELANCER", tenantId: "t-werkers" }],
  };
};

beforeEach(() => {
  h.kv.clear();
  h.gebruikers = [];
  h.mails = [];
});

describe("wie de tip krijgt", () => {
  it("alleen een uitzendkracht van 18 of ouder", () => {
    expect(doelgroepReden({ workerKind: "uitzendkracht", birthDate: "1990-05-01" }, "2026-12-30")).toBeNull();
    expect(doelgroepReden({ workerKind: "uitzendkracht", birthDate: "2008-12-30" }, "2026-12-30")).toBeNull();
    expect(doelgroepReden({ workerKind: "uitzendkracht", birthDate: "2008-12-31" }, "2026-12-30")).toBe("onder-18");
    expect(doelgroepReden({ workerKind: "uitzendkracht", birthDate: "2012-01-01" }, "2026-12-30")).toBe("onder-18");
  });
  it("niet zonder leesbare geboortedatum, en nooit een zzp'er of flexwerker", () => {
    expect(doelgroepReden({ workerKind: "uitzendkracht" }, "2026-12-30")).toBe("leeftijd-onbekend");
    expect(doelgroepReden({ workerKind: "uitzendkracht", birthDate: "05/12/2005" }, "2026-12-30")).toBe("leeftijd-onbekend");
    expect(doelgroepReden({ workerKind: "zzp", birthDate: "1990-05-01" }, "2026-12-30")).toBe("geen-uitzendkracht");
    expect(doelgroepReden({ workerKind: "flexwerker", birthDate: "1990-05-01" }, "2026-12-30")).toBe("geen-uitzendkracht");
    expect(doelgroepReden(null, "2026-12-30")).toBe("geen-uitzendkracht");
  });
});

describe("droog en versturen", () => {
  const vulGebruikers = () => {
    h.gebruikers = [
      mk("a", { workerKind: "uitzendkracht", birthDate: "1995-03-10" }),
      mk("pl1", { workerKind: "uitzendkracht", birthDate: "1988-07-21" }),
      mk("jong", { workerKind: "uitzendkracht", birthDate: "2011-02-02" }),
      mk("zzp", { workerKind: "zzp", birthDate: "1990-01-01" }),
      mk("onbekend", { workerKind: "uitzendkracht" }),
      mk("leeg", null),
    ];
  };

  it("droog: alleen aantallen, er gaat niets uit en er wordt niets bewaard", async () => {
    vulGebruikers();
    const t = await meldBtwTip({ verstuur: false, nu: NU });
    expect(t.teMelden).toBe(2);
    expect(t.redenen["onder-18"]).toBe(1);
    expect(t.redenen["leeftijd-onbekend"]).toBe(1);
    expect(t.redenen["geen-uitzendkracht"]).toBe(2);
    expect(t.talen).toEqual({ nl: 1, pl: 1 });
    expect(h.mails).toHaveLength(0);
    expect([...h.kv.keys()].some((k) => k.startsWith(BTW_TIP_PREFIX))).toBe(false);
  });

  it("verstuurt in de taal van de werker, met voornaam en afmeldlink, en per werker maar één keer", async () => {
    vulGebruikers();
    const t = await meldBtwTip({ verstuur: true, nu: NU });
    expect(t.verstuurd).toBe(2);
    expect(h.mails.map((m) => m.to).sort()).toEqual(["a@werker.nl", "pl1@werker.nl"]);
    const nl = h.mails.find((m) => m.to === "a@werker.nl");
    const pl = h.mails.find((m) => m.to === "pl1@werker.nl");
    expect(nl?.subject).toBe(BTW_TIP_MAIL.nl.subject);
    expect(pl?.subject).toBe(BTW_TIP_MAIL.pl.subject);
    expect(nl?.text).toContain("Hoi Naama,");
    expect(nl?.text).not.toContain("{naam}");
    expect(nl?.text).toContain("Afmelden");
    expect(h.kv.has(`${BTW_TIP_PREFIX}a`)).toBe(true);
    h.mails = [];
    const opnieuw = await meldBtwTip({ verstuur: true, nu: NU });
    expect(opnieuw.verstuurd).toBe(0);
    expect(opnieuw.alGemeld).toBe(2);
    expect(h.mails).toHaveLength(0);
  });

  it("het merk per werker gaat mee bij AVG-export en wissen", () => {
    expect(ERASABLE_KV_PREFIXES).toContain(BTW_TIP_PREFIX);
  });
});

describe("de tekst", () => {
  it("in alle vijf talen met de voornaam, de bedragen en de drie links", () => {
    for (const t of Object.values(BTW_TIP_MAIL)) {
      expect(t.body.split("{naam}")).toHaveLength(2);
      expect(t.body).toContain("85");
      expect(t.body).toMatch(/20[.,\s ]?000/);
      expect(t.body).toContain("https://www.kvk.nl/inschrijven/");
      expect(t.body).toContain("https://www.belastingdienst.nl/kor");
      expect(t.body).toContain("https://zekerflex.com/dashboard/fiscaal");
    }
  });
  it("belooft geen gratis btw-nummer zonder KVK: de KVK-inschrijving staat erin, met de kosten", () => {
    expect(BTW_TIP_MAIL.nl.body).toContain("Schrijf je in bij de KVK als eenmanszaak. Dat kost eenmalig ongeveer € 85.");
    expect(BTW_TIP_MAIL.nl.body).toContain("De Belastingdienst stuurt je daarna vanzelf en gratis je btw-nummer.");
  });
});
