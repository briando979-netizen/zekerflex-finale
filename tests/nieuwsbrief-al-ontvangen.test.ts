import { afterEach, describe, expect, it, vi } from "vitest";

// Beheer → Nieuwsbrief (25 dec 2026): een uitrol brak de verzending af na 396 van de 416 mails en het scherm zei
// "Versturen mislukt.". Nog eens versturen mag dan niemand dubbel mailen: wie dezelfde mail (zelfde onderwerp, zoals die
// ontvanger het kreeg) de afgelopen dagen afgeleverd kreeg, slaat de verzending over (lib/newsletter/al-ontvangen.ts).

const h = vi.hoisted(() => ({
  users: [] as { email: string; fullName: string }[],
  log: [] as { naar: unknown; onderwerp: string | null }[],
  queries: [] as string[],
}));

vi.mock("@/lib/env", async () => {
  const actual = await vi.importActual<typeof import("@/lib/env")>("@/lib/env");
  return { env: { ...actual.env, AUTH_SECRET: "x".repeat(40), APP_BASE_URL: "https://www.zekerflex.com" } };
});
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => ({ tenants: {}, users: {} }) }));
vi.mock("@/lib/storage/kv", () => ({ kvGet: async () => null, kvSet: async () => undefined, kvListValues: async () => [] }));
vi.mock("@/lib/newsletter/store", async () => {
  const actual = await vi.importActual<typeof import("@/lib/newsletter/store")>("@/lib/newsletter/store");
  return { ...actual, listSubscribers: async () => [], saveCampaign: async () => ({ id: "c1" }) };
});
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findMany: async (a: { where: { email?: { in: string[] } } }) => {
        const gezocht = a.where.email?.in;
        if (!gezocht) return h.users;
        const set = new Set(gezocht.map((e) => e.toLowerCase()));
        return h.users.filter((u) => set.has(u.email.toLowerCase()));
      },
    },
    $queryRaw: async (strings: TemplateStringsArray) => {
      h.queries.push(strings.join("?"));
      return h.log;
    },
  },
}));

const requirePrincipal = vi.fn();
vi.mock("@/lib/auth", () => ({
  requirePrincipal: (...a: unknown[]) => requirePrincipal(...a),
  requireRole: () => undefined,
}));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn().mockResolvedValue(undefined) }));
const sendMail = vi.fn();
vi.mock("@/lib/mail", async () => {
  const actual = await vi.importActual<typeof import("@/lib/mail")>("@/lib/mail");
  return { ...actual, sendMail: (...a: unknown[]) => sendMail(...a) };
});

import { ontvangenSleutel, sleutelsVanLog, zonderAlOntvangen } from "@/lib/newsletter/al-ontvangen";
import { POST } from "@/app/api/admin/nieuwsbrief/send/route";

afterEach(() => {
  vi.clearAllMocks();
  h.users = [];
  h.log = [];
  h.queries = [];
});

function req(body: unknown) {
  return new Request("http://localhost/api/admin/nieuwsbrief/send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
const aan = () => sendMail.mock.calls.map(([m]) => (m as { to: string }).to).sort();

describe("zonderAlOntvangen", () => {
  const ontvangen = new Set([ontvangenSleutel(" Piet@Mail.nl ", "De app staat in de App Store")]);
  const wie = [{ email: "piet@mail.nl" }, { email: "kees@mail.nl" }];

  it("slaat over wie dezelfde mail al kreeg, ook met andere hoofdletters of spaties in het adres", () => {
    const r = zonderAlOntvangen(wie, () => "De app staat in de App Store", ontvangen);
    expect(r.nog.map((t) => t.email)).toEqual(["kees@mail.nl"]);
    expect(r.overgeslagen).toBe(1);
  });

  it("een ander onderwerp is een andere mail: dan gaat hij gewoon", () => {
    expect(zonderAlOntvangen(wie, () => "Fijne feestdagen", ontvangen).overgeslagen).toBe(0);
  });

  it("vergelijkt per ontvanger op het onderwerp zoals die het kreeg (met zijn voornaam erin)", () => {
    const metNaam = new Set([ontvangenSleutel("piet@mail.nl", "Voor jou, Piet")]);
    const r = zonderAlOntvangen(wie, (t) => (t.email.startsWith("piet") ? "Voor jou, Piet" : "Voor jou, Kees"), metNaam);
    expect(r.nog.map((t) => t.email)).toEqual(["kees@mail.nl"]);
  });
});

describe("sleutelsVanLog", () => {
  it("leest een lijst adressen en ook één losse tekst; zonder onderwerp of adres niets", () => {
    expect(sleutelsVanLog({ naar: ["a@b.nl", "C@D.nl"], onderwerp: "X" })).toEqual([ontvangenSleutel("a@b.nl", "X"), ontvangenSleutel("c@d.nl", "X")]);
    expect(sleutelsVanLog({ naar: "a@b.nl", onderwerp: "X" })).toEqual([ontvangenSleutel("a@b.nl", "X")]);
    expect(sleutelsVanLog({ naar: ["a@b.nl"], onderwerp: null })).toEqual([]);
    expect(sleutelsVanLog({ naar: [null, 3, "geen adres"], onderwerp: "X" })).toEqual([]);
  });
});

describe("POST /api/admin/nieuwsbrief/send na een afgebroken verzending", () => {
  const onderwerp = "De ZekerFlex-app staat in de App Store (en Android komt eraan)";
  const admin = { userId: "a1", email: "admin@zekerflex.com", fullName: "Briando van Essen" };

  it("stuurt alleen naar wie hem nog niet had, en zegt hoeveel er overgeslagen zijn", async () => {
    requirePrincipal.mockResolvedValue(admin);
    sendMail.mockResolvedValue({ delivered: true });
    h.users = [
      { email: "piet@mail.nl", fullName: "Piet Bakker" },
      { email: "kees@mail.nl", fullName: "Kees Jansen" },
      { email: "anna@mail.nl", fullName: "Anna de Vries" },
    ];
    h.log = [
      { naar: ["piet@mail.nl"], onderwerp },
      { naar: ["KEES@mail.nl"], onderwerp },
      { naar: ["anna@mail.nl"], onderwerp: "Een heel andere mail" },
    ];
    const res = await POST(req({ subject: onderwerp, body: "Hoi,\n\nDe app staat in de App Store.", audience: "users" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ recipients: 1, delivered: 1, overgeslagen: 2 });
    expect(aan()).toEqual(["anna@mail.nl"]);
    // alleen afgeleverde nieuwsbrieven van de laatste dagen tellen
    const q = h.queries[0] ?? "";
    expect(q).toContain("value->>'kind' = 'nieuwsbrief'");
    expect(q).toContain("value->>'delivered' = 'true'");
    expect(q).toContain("value->>'at' >=");
  });

  it("had iedereen hem al, dan verstuurt hij niets en zegt dat (geen 403)", async () => {
    requirePrincipal.mockResolvedValue(admin);
    h.users = [{ email: "piet@mail.nl", fullName: "Piet Bakker" }];
    h.log = [{ naar: ["piet@mail.nl"], onderwerp }];
    const res = await POST(req({ subject: onderwerp, body: "Hoi,\n\nDe app staat in de App Store.", audience: "users" }), { params: Promise.resolve({}) });
    expect(res.status).not.toBe(403);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(JSON.stringify(await res.json())).toContain("al");
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("de testmail aan jezelf gaat altijd, ook als je hem al had", async () => {
    requirePrincipal.mockResolvedValue(admin);
    sendMail.mockResolvedValue({ delivered: true });
    h.log = [{ naar: ["admin@zekerflex.com"], onderwerp }];
    const res = await POST(req({ subject: onderwerp, body: "Hoi,\n\nDe app staat in de App Store.", audience: "users", test: true }), { params: Promise.resolve({}) });
    expect(res.status).toBe(200);
    expect(aan()).toEqual(["admin@zekerflex.com"]);
    expect(h.queries).toEqual([]);
  });
});
