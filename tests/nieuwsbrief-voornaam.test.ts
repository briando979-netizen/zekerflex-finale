import { afterEach, describe, expect, it, vi } from "vitest";

// Beheer → Nieuwsbrief (25 dec 2026): {voornaam} in onderwerp of tekst wordt per ontvanger de eigen voornaam. Zonder
// bekende voornaam valt de plaatshouder weg ("Hoi {voornaam}," → "Hoi,"), nooit "Hoi ," zoals in de kerstmail.

const h = vi.hoisted(() => ({
  subs: [] as { email: string; status: string; token: string }[],
  users: [] as { email: string; fullName: string }[],
}));

vi.mock("@/lib/env", async () => {
  const actual = await vi.importActual<typeof import("@/lib/env")>("@/lib/env");
  return { env: { ...actual.env, AUTH_SECRET: "x".repeat(40), APP_BASE_URL: "https://www.zekerflex.com" } };
});
vi.mock("@/lib/admin/eigen-test", () => ({ leesEigenTest: async () => ({ tenants: {}, users: {} }) }));
vi.mock("@/lib/storage/kv", () => ({ kvGet: async () => null, kvSet: async () => undefined, kvListValues: async () => [] }));
vi.mock("@/lib/newsletter/store", async () => {
  const actual = await vi.importActual<typeof import("@/lib/newsletter/store")>("@/lib/newsletter/store");
  return { ...actual, listSubscribers: async () => h.subs, saveCampaign: async () => ({ id: "c1" }) };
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
    // het mail-log (lib/newsletter/al-ontvangen-db.ts): hier heeft nog niemand deze mail gehad
    $queryRaw: async () => [],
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

import { heeftVoornaamPlaatshouder, nieuwsbriefVoornaam, vulVoornaamIn } from "@/lib/newsletter/voornaam";
import { audienceTellingen, resolveAudience } from "@/lib/newsletter/audience";
import { POST } from "@/app/api/admin/nieuwsbrief/send/route";

afterEach(() => {
  vi.clearAllMocks();
  h.subs = [];
  h.users = [];
});

describe("nieuwsbriefVoornaam", () => {
  it("neemt het eerste woord en zet alles-klein of alles-hoofdletters netjes", () => {
    expect(nieuwsbriefVoornaam("Briando van Essen")).toBe("Briando");
    expect(nieuwsbriefVoornaam("  jan de vries ")).toBe("Jan");
    expect(nieuwsbriefVoornaam("ANNE-MARIE JANSEN")).toBe("Anne-Marie");
    expect(nieuwsbriefVoornaam("McKenzie Smit")).toBe("McKenzie");
    expect(nieuwsbriefVoornaam("Łukasz Nowak")).toBe("Łukasz");
    expect(nieuwsbriefVoornaam("Олена Шевченко")).toBe("Олена");
  });

  it("geen naam bij leeg, één letter, cijfers, een e-mailadres of iets wat op code lijkt", () => {
    for (const n of [null, undefined, "", "J", "jan123", "jan@mail.nl", "<b>Jan</b>", "https://x.nl"]) {
      expect(nieuwsbriefVoornaam(n)).toBeNull();
    }
  });
});

describe("vulVoornaamIn", () => {
  it("vult elke vorm van de plaatshouder in", () => {
    expect(vulVoornaamIn("Hoi {voornaam}, fijne dagen {Voornaam}!", "Sanne")).toBe("Hoi Sanne, fijne dagen Sanne!");
    expect(vulVoornaamIn("Hoi [naam], en [voornaam], en {naam}", "Sanne")).toBe("Hoi Sanne, en Sanne, en Sanne");
  });

  it("laat de plaatshouder netjes wegvallen zonder voornaam", () => {
    expect(vulVoornaamIn("Hoi {voornaam},\n\nFijne dagen!", null)).toBe("Hoi,\n\nFijne dagen!");
    expect(vulVoornaamIn("Hoi [naam],", null)).toBe("Hoi,");
    expect(vulVoornaamIn("Tekst\n{voornaam}, fijne dagen", null)).toBe("Tekst\nfijne dagen");
    expect(vulVoornaamIn("Fijne dagen, {voornaam}!", null)).toBe("Fijne dagen!");
    expect(vulVoornaamIn("Fijne feestdagen van ZekerFlex", null)).toBe("Fijne feestdagen van ZekerFlex");
  });

  it("herkent of er een plaatshouder in staat", () => {
    expect(heeftVoornaamPlaatshouder("Hoi {voornaam},")).toBe(true);
    expect(heeftVoornaamPlaatshouder("Hoi [naam],")).toBe(true);
    expect(heeftVoornaamPlaatshouder("Hoi,")).toBe(false);
  });
});

describe("de ontvangers krijgen hun voornaam mee", () => {
  it("abonnee met account, abonnee zonder account en accounthouder", async () => {
    h.subs = [
      { email: "jan@mail.nl", status: "confirmed", token: "t1" },
      { email: "los@mail.nl", status: "confirmed", token: "t2" },
    ];
    h.users = [
      { email: "Jan@Mail.nl", fullName: "jan de vries" },
      { email: "piet@mail.nl", fullName: "Piet Bakker" },
      { email: "nonaam@mail.nl", fullName: "" },
    ];
    const r = await resolveAudience("everyone");
    const per = Object.fromEntries(r.map((x) => [x.email, x.voornaam ?? null]));
    expect(per).toEqual({ "jan@mail.nl": "Jan", "los@mail.nl": null, "piet@mail.nl": "Piet", "nonaam@mail.nl": null });
    const t = await audienceTellingen();
    expect(t.aantal.everyone).toBe(4);
    expect(t.metVoornaam.everyone).toBe(2);
  });
});

function req(body: unknown) {
  return new Request("http://localhost/api/admin/nieuwsbrief/send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/admin/nieuwsbrief/send", () => {
  it("stuurt elke ontvanger zijn eigen voornaam, en laat hem weg als we hem niet kennen", async () => {
    requirePrincipal.mockResolvedValue({ userId: "a1", email: "admin@zekerflex.com", fullName: "Briando van Essen" });
    sendMail.mockResolvedValue({ delivered: true });
    h.users = [
      { email: "piet@mail.nl", fullName: "Piet Bakker" },
      { email: "nonaam@mail.nl", fullName: "" },
    ];
    const res = await POST(req({ subject: "Voor jou, {voornaam}", body: "Hoi {voornaam},\n\nFijne dagen!", audience: "users" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(200);
    const d = await res.json();
    expect(d).toMatchObject({ recipients: 2, delivered: 2, metVoornaam: 1 });
    const mails = Object.fromEntries(sendMail.mock.calls.map(([m]) => [(m as { to: string }).to, m as { subject: string; text: string; html: string }]));
    expect(mails["piet@mail.nl"]?.subject).toBe("Voor jou, Piet");
    expect(mails["piet@mail.nl"]?.text.startsWith("Hoi Piet,\n\nFijne dagen!")).toBe(true);
    expect(mails["nonaam@mail.nl"]?.subject).toBe("Voor jou");
    expect(mails["nonaam@mail.nl"]?.text.startsWith("Hoi,\n\nFijne dagen!")).toBe(true);
    for (const m of Object.values(mails)) expect(m.html).not.toMatch(/\{voornaam\}/);
  });

  it("de testmail gebruikt de voornaam van de beheerder zelf", async () => {
    requirePrincipal.mockResolvedValue({ userId: "a1", email: "admin@zekerflex.com", fullName: "Briando van Essen" });
    sendMail.mockResolvedValue({ delivered: true });
    const res = await POST(req({ subject: "Test", body: "Hoi {voornaam}, dit is een test.", audience: "everyone", test: true }), { params: Promise.resolve({}) });
    expect(res.status).toBe(200);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect((sendMail.mock.calls[0]?.[0] as { text: string }).text.startsWith("Hoi Briando, dit is een test.")).toBe(true);
  });
});
