import { beforeEach, describe, expect, it, vi } from "vitest";

// De melding aan een werker nadat een beheerder zijn KVK-controle met de hand goedkeurde (16 dec 2026): één mail en één push in
// zijn eigen taal, "Je KVK-nummer is gecontroleerd en goedgekeurd. Je kunt nu klussen aannemen.", met een link naar de klussen.
// Niet naar een uitgeschakeld account, een testadres of iemand zonder werkersrol; een storing gooit nooit. Het aanroepen vanuit
// de goedkeuring (en dat een teruggedraaide goedkeuring niets meldt) staat in tests/kvk-handmatig.test.ts.

interface Gebruiker {
  email: string;
  fullName: string;
  disabledAt: Date | null;
  memberships: { role: string }[];
}
const h = vi.hoisted(() => ({
  gebruiker: null as unknown as Gebruiker | null,
  prismaFout: false,
  taal: "nl",
  mailFout: false,
  mails: [] as { to: string; subject: string; kind: string; text: string; html: string }[],
  pushes: [] as { ids: string[]; title: string; body: string; data: Record<string, string>; ttlSeconds: number }[],
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: async () => {
        if (h.prismaFout) throw new Error("db weg");
        return h.gebruiker;
      },
    },
  },
}));
vi.mock("@/lib/env", () => ({ env: { APP_BASE_URL: "https://zf.test" } }));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/mail", () => ({
  sendMail: async (m: { to: string; subject: string; kind: string; text: string; html: string }) => {
    if (h.mailFout) throw new Error("smtp weg");
    h.mails.push(m);
    return { id: "m", delivered: true, transport: "smtp" };
  },
}));
vi.mock("@/lib/mail/taal", () => ({ mailTaalVoorWerker: async () => h.taal }));
vi.mock("@/lib/notifications/localized-push", async () => {
  const { pushTeksten } = await import("@/lib/i18n/worker-push");
  return {
    sendLocalizedPush: async (ids: string[], build: (t: ReturnType<typeof pushTeksten>, locale: string) => { title: string; body: string; data: Record<string, string>; ttlSeconds: number }) => {
      h.pushes.push({ ids, ...build(pushTeksten(h.taal as never), h.taal) });
      return 1;
    },
  };
});

import { PUSH_SJABLOON_NL, WORKER_PUSH } from "@/lib/i18n/worker-push";
import { mailCategoryForKind } from "@/lib/mail/categories";
import { KVK_GOEDGEKEURD_MAIL, KVK_GOEDGEKEURD_PAD, kvkGoedgekeurdEmail, kvkGoedgekeurdTekst } from "@/lib/mail/werker/kvk-goedgekeurd";
import { pushSoortVan } from "@/lib/notifications/push-soort";
import { meldKvkGoedgekeurd } from "@/lib/kvk/goedgekeurd-melding";

const TALEN = ["nl", "en", "pl", "ro", "uk"] as const;
const werker = (extra: Partial<Gebruiker> = {}): Gebruiker => ({ email: "jan@werker.nl", fullName: "Jan de Vries", disabledAt: null, memberships: [{ role: "FREELANCER" }], ...extra });

beforeEach(() => {
  h.gebruiker = werker();
  h.prismaFout = false;
  h.taal = "nl";
  h.mailFout = false;
  h.mails = [];
  h.pushes = [];
});

describe("een werker wiens KVK-nummer is goedgekeurd", () => {
  it("krijgt één mail en één push, in het Nederlands, met een link naar de klussen", async () => {
    const uit = await meldKvkGoedgekeurd("u1");
    expect(uit).toEqual({ verstuurd: true, push: 1, mail: true });

    expect(h.mails).toHaveLength(1);
    const m = h.mails[0]!;
    expect(m.to).toBe("jan@werker.nl");
    expect(m.kind).toBe("kvk-goedgekeurd");
    expect(m.subject).toBe("Je KVK-nummer is goedgekeurd");
    expect(m.text).toContain("Hoi Jan,");
    expect(m.text).toContain("Je KVK-nummer is gecontroleerd en goedgekeurd. Je kunt nu klussen aannemen.");
    expect(m.text).toContain("https://zf.test/dashboard/klussen");
    expect(m.html).toContain('href="https://zf.test/dashboard/klussen"');

    expect(h.pushes).toHaveLength(1);
    expect(h.pushes[0]).toMatchObject({
      ids: ["u1"],
      title: WORKER_PUSH.nl.kvkOkTitle,
      body: WORKER_PUSH.nl.kvkOkBody,
      data: { url: KVK_GOEDGEKEURD_PAD, tag: "kvk-goedgekeurd" },
    });
    expect(KVK_GOEDGEKEURD_PAD).toBe("/dashboard/klussen");
  });

  it("leest alles in zijn eigen app-taal: Pools, en Engels voor een machinetaal", async () => {
    h.taal = "pl";
    await meldKvkGoedgekeurd("u1");
    expect(h.mails[0]!.subject).toBe(KVK_GOEDGEKEURD_MAIL.pl.subject);
    expect(h.mails[0]!.text).toContain("Cześć Jan,");
    expect(h.pushes[0]!.title).toBe(WORKER_PUSH.pl.kvkOkTitle);
    expect(h.pushes[0]!.title).not.toBe(WORKER_PUSH.nl.kvkOkTitle);

    h.mails = [];
    h.taal = "de";
    await meldKvkGoedgekeurd("u1");
    expect(h.mails[0]!.subject).toBe(KVK_GOEDGEKEURD_MAIL.en.subject);
  });

  it("krijgt niets als het account is uitgeschakeld, een testadres heeft of geen werker is", async () => {
    h.gebruiker = werker({ disabledAt: new Date("2026-12-10T10:00:00+01:00") });
    expect(await meldKvkGoedgekeurd("u1")).toEqual({ verstuurd: false, reden: "uitgeschakeld" });

    h.gebruiker = werker({ email: "jan@werker.test" });
    expect(await meldKvkGoedgekeurd("u1")).toEqual({ verstuurd: false, reden: "testadres" });

    h.gebruiker = werker({ memberships: [{ role: "HQ_ADMIN" }] });
    expect(await meldKvkGoedgekeurd("u1")).toEqual({ verstuurd: false, reden: "geen-werker" });

    h.gebruiker = null;
    expect(await meldKvkGoedgekeurd("u1")).toEqual({ verstuurd: false, reden: "geen-werker" });

    expect(h.mails).toHaveLength(0);
    expect(h.pushes).toHaveLength(0);
  });

  it("een storing gooit nooit: een mail die niet weg kan laat de push toch gaan", async () => {
    h.mailFout = true;
    const uit = await meldKvkGoedgekeurd("u1");
    expect(uit).toEqual({ verstuurd: true, push: 1, mail: false });
    expect(h.pushes).toHaveLength(1);

    h.prismaFout = true;
    expect(await meldKvkGoedgekeurd("u1")).toEqual({ verstuurd: false, reden: "fout" });
  });
});

describe("de teksten en de soort", () => {
  it("de mail bestaat in vijf talen, compleet en zonder open plaatshouders behalve de naam", () => {
    for (const taal of TALEN) {
      const t = KVK_GOEDGEKEURD_MAIL[taal];
      for (const [k, v] of Object.entries(t)) {
        expect(v.trim().length, `${taal}.${k}`).toBeGreaterThan(3);
        expect(v.replace("{naam}", ""), `${taal}.${k}`).not.toMatch(/\{\w+\}|undefined/);
      }
      expect(t.hoi, taal).toContain("{naam}");
      expect(t.subject, taal).toContain("KVK");
      if (taal !== "nl") expect(t.subject, taal).not.toBe(KVK_GOEDGEKEURD_MAIL.nl.subject);
    }
    expect(kvkGoedgekeurdTekst("fr")).toBe(KVK_GOEDGEKEURD_MAIL.en);
  });

  it("de naam in de mail wordt veilig gemaakt", () => {
    const m = kvkGoedgekeurdEmail("<script>alert(1)</script> Piet", "https://zf.test/", "nl");
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&lt;script&gt;");
    expect(m.text).toContain("https://zf.test/dashboard/klussen");
  });

  it("de push heeft in alle vijf talen een titel en tekst, en het Nederlandse sjabloon voor de machinetalen is gelijk", () => {
    for (const taal of TALEN) {
      expect(WORKER_PUSH[taal].kvkOkTitle.trim().length, taal).toBeGreaterThan(3);
      expect(WORKER_PUSH[taal].kvkOkBody.trim().length, taal).toBeGreaterThan(3);
      if (taal !== "nl") expect(WORKER_PUSH[taal].kvkOkBody, taal).not.toBe(WORKER_PUSH.nl.kvkOkBody);
    }
    expect(PUSH_SJABLOON_NL.kvkOkTitle).toBe(WORKER_PUSH.nl.kvkOkTitle);
    expect(PUSH_SJABLOON_NL.kvkOkBody).toBe(WORKER_PUSH.nl.kvkOkBody);
  });

  it("de mail is een noodzakelijke accountmail en de push gaat altijd door", () => {
    expect(mailCategoryForKind("kvk-goedgekeurd")).toBe("essential");
    expect(pushSoortVan({ tag: "kvk-goedgekeurd" })).toBe("altijd");
    expect(pushSoortVan({ tag: "kvk-goedgekeurd-u1" })).toBe("altijd");
  });
});
