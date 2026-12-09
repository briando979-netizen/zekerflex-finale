import { beforeEach, describe, expect, it, vi } from "vitest";

const kv = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void kv.set(k, v),
}));
const sent: { userIds: string[]; title: string; body: string; url: string }[] = [];
vi.mock("@/lib/notifications/push", () => ({
  sendUserPush: async (userIds: string[], p: { title: string; body: string; data: { url: string } }) => {
    sent.push({ userIds, title: p.title, body: p.body, url: p.data.url });
    return 1;
  },
}));
vi.mock("@/lib/i18n/worker-locale", () => ({ userLocales: async () => new Map<string, string>() }));
const alerts: string[] = [];
vi.mock("@/lib/ops/alert", () => ({ alertOwnerLater: (a: { title: string }) => void alerts.push(a.title) }));
vi.mock("@/lib/messaging/contacts", () => ({
  resolveShiftContact: async (shiftId: string) => ({ userId: "baas", name: "Baas", branch: "Grand Café", shiftTitle: `Bediening ${shiftId}` }),
}));

const geschil = {
  id: "d1",
  raisedById: "manager" as string | null,
  claimedMinutes: 480,
  proposedMinutes: 450,
  resolvedMinutes: 450 as number | null,
  timesheet: { id: "ts1", freelancer: { userId: "werker", user: { fullName: "Sanne" } }, assignment: { shiftId: "s1", shift: { title: "Bediening" } } },
};
vi.mock("@/lib/prisma", () => ({
  prisma: {
    dispute: { findUnique: async () => geschil },
    membership: { findMany: async () => [{ userId: "hq1" }, { userId: "hq2" }, { userId: "hq1" }] },
    shift: { findUnique: async () => ({ branch: { tenant: { name: "Grand Café BV" } } }) },
  },
}));

const p = await import("@/lib/notifications/afhandel-push");

beforeEach(() => {
  kv.clear();
  sent.length = 0;
  alerts.length = 0;
  geschil.raisedById = "manager";
});

describe("meldingen rond de afhandeling", () => {
  it("akkoord met een correctie: het bedrijf hoort dat het kan goedkeuren, ZekerFlex niet", async () => {
    await p.pushCorrectieAntwoord("d1", true);
    expect(sent).toEqual([{ userIds: ["manager"], title: "✅ Sanne is akkoord met de correctie", body: "Bediening: 7,5 uur. Je kunt de uren nu goedkeuren.", url: "/werkgever/uren" }]);
    expect(alerts).toEqual([]);
  });

  it("niet akkoord: het bedrijf én ZekerFlex horen het", async () => {
    await p.pushCorrectieAntwoord("d1", false);
    expect(sent[0]?.title).toBe("Sanne is het niet eens met de correctie");
    expect(sent[0]?.body).toContain("8 → 7,5 uur");
    expect(alerts).toEqual(["Urencorrectie afgewezen door de werker"]);
  });

  it("controle aangevraagd: de werker één keer, in het Nederlands zonder opgeslagen taal", async () => {
    await p.pushControleAangevraagd("d1");
    await p.pushControleAangevraagd("d1");
    expect(sent.map((s) => `${s.userIds[0]}:${s.title}`)).toEqual(["werker:Je uren worden gecontroleerd"]);
    expect(alerts).toEqual(["Controle aangevraagd op uren"]);
  });

  it("uitslag: de werker altijd, het bedrijf niet als het de uitslag zelf gaf", async () => {
    await p.pushGeschilUitspraak("d1", "manager");
    expect(sent.map((s) => s.userIds[0])).toEqual(["werker"]);
    sent.length = 0;
    await p.pushGeschilUitspraak("d1", "admin");
    expect(sent.map((s) => s.userIds[0])).toEqual(["werker", "manager"]);
    expect(sent[1]?.body).toBe("Bediening: vastgesteld op 7,5 uur. Je kunt ze nu goedkeuren.");
  });

  it("een geschil zonder indiener gaat naar de contactpersoon van de klus", async () => {
    geschil.raisedById = null;
    await p.pushCorrectieAntwoord("d1", true);
    expect(sent[0]?.userIds).toEqual(["baas"]);
  });

  it("uitbetaling: overgemaakt en mislukt elk één keer per betaling", async () => {
    await p.pushUitbetaald("werker", "pay1", 13_500);
    await p.pushUitbetaald("werker", "pay1", 13_500);
    await p.pushUitbetalingMislukt("werker", "pay2");
    await p.pushUitbetalingMislukt("werker", "pay2");
    expect(sent.map((s) => s.title)).toEqual(["💶 Je geld is overgemaakt", "Je uitbetaling is vertraagd"]);
    expect(sent[0]?.body).toBe("€ 135,00 is onderweg naar je rekening.");
  });

  it("factuur: alle beheerders van het bedrijf, zonder dubbelen", async () => {
    await p.pushFactuurKlaar("tnt", "ZF-2026-0001", 2_800);
    expect(sent).toEqual([{ userIds: ["hq1", "hq2"], title: "🧾 Nieuwe factuur ZF-2026-0001", body: "€ 28,00. Je vindt hem bij Facturen.", url: "/werkgever/facturen" }]);
  });

  it("reactie op een klus: het tegenbod staat er alleen bij als het tarief afwijkt", async () => {
    await p.pushReactieOpKlus("s1", "Sanne", 1_800, 1_800);
    await p.pushReactieOpKlus("s2", "Tim", 2_000, 1_800);
    expect(sent[0]?.body).toBe("Bediening s1. Bekijk de reactie en kies.");
    expect(sent[1]?.body).toBe("Bediening s2: tegenbod van € 20,00 per uur. Bekijk de reactie en kies.");
    expect(sent[1]?.url).toBe("/werkgever/diensten/s2");
  });

  it("beoordeling: de werker ziet de naam van het bedrijf, het bedrijf de naam van de werker", async () => {
    await p.pushBeoordelingOntvangen({ subjectType: "freelancer", subjectId: "werker", authorName: "Piet Manager", rating: 5, shiftId: "s1" });
    await p.pushBeoordelingOntvangen({ subjectType: "company", subjectId: "tnt", authorName: "Sanne", rating: 4, shiftId: "s1", shiftTitle: "Bediening" });
    expect(sent[0]).toMatchObject({ userIds: ["werker"], title: "⭐ Nieuwe beoordeling", body: "Grand Café BV gaf je 5 van de 5 sterren." });
    expect(sent[1]).toMatchObject({ userIds: ["hq1", "hq2"], title: "⭐ Nieuwe beoordeling van Sanne", body: "4 van de 5 sterren voor Bediening." });
  });

  it("niemand meer te benaderen: één keer per klus", async () => {
    await p.pushNiemandGevonden("s1");
    await p.pushNiemandGevonden("s1");
    expect(sent.map((s) => s.title)).toEqual(["Nog niemand gevonden voor Bediening s1"]);
  });

  it("een storing in de melding gooit nooit", async () => {
    await expect(p.pushIngecheckt("bestaat-niet", new Date("2026-12-09T17:00:00+01:00"))).resolves.toBeUndefined();
  });
});
