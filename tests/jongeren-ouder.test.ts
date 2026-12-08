import { beforeEach, describe, expect, it, vi } from "vitest";

// Toestemming van een ouder of voogd (lib/jongeren/ouder.ts en ouder-kern.ts): aanvragen, de mail, bevestigen met de code
// uit de link en weer intrekken. De database, de KV en de mail zijn nagebootst; adressen zijn .test.

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  birthDate: "2013-01-15" as string | null,
  mails: [] as { to: string; subject: string; text: string; bewaarTekst?: string }[],
  audits: [] as string[],
}));

vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: async () => ({ fullName: "Sam Jansen", email: "sam@voorbeeld.test" }) } } }));
vi.mock("@/lib/env", () => ({ env: { APP_BASE_URL: "https://zekerflex.test/" } }));
vi.mock("@/lib/mail", () => ({
  sendMail: async (m: { to: string; subject: string; text: string; bewaarTekst?: string }) => {
    h.mails.push(m);
    return { id: "m1" };
  },
}));
vi.mock("@/lib/audit", () => ({
  recordAudit: async (a: { action: string }) => {
    h.audits.push(a.action);
  },
}));
vi.mock("@/lib/fiscal/store", () => ({ getFiscal: async () => ({ birthDate: h.birthDate }) }));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => h.kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => {
    h.kv.set(k, v);
  },
  kvDelete: async (k: string) => {
    h.kv.delete(k);
  },
}));

import { bevestigOuder, leesVoorOuder, ouderStand, trekOuderToestemmingIn, vraagOuderToestemming } from "@/lib/jongeren/ouder";
import { controleerOuder, leesOuderToestemming, linkBruikbaar, regelsVoorOuder, toestemmingGeldt } from "@/lib/jongeren/ouder-kern";
import { ouderSleutel } from "@/lib/jongeren/vlag";

const NU = new Date("2027-03-01T10:00:00+01:00");
const USER = "user_abc12345";
const codeUitMail = () => /\/ouder#([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)/.exec(h.mails.at(-1)?.text ?? "");
const foutVan = async (p: Promise<unknown>) => p.then(() => null, (e: { status?: number }) => e.status ?? 0);

beforeEach(() => {
  h.kv.clear();
  h.mails.length = 0;
  h.audits.length = 0;
  h.birthDate = "2013-01-15";
});

describe("de regels (puur)", () => {
  it("controleert wat de jongere invult", () => {
    expect(controleerOuder("Jan", "ouder@voorbeeld.test", "sam@voorbeeld.test")).not.toBeNull();
    expect(controleerOuder("Jan Jansen", "geen-adres", "sam@voorbeeld.test")).not.toBeNull();
    expect(controleerOuder("Jan Jansen", "SAM@voorbeeld.test", "sam@voorbeeld.test")).not.toBeNull();
    expect(controleerOuder("Jan Jansen", "ouder@voorbeeld.test", "sam@voorbeeld.test")).toBeNull();
    expect(controleerOuder("Anne-Marie van 't Hof", "ouder@voorbeeld.test", "sam@voorbeeld.test")).toBeNull();
    // geen link, geen extra regel en geen lap tekst in de aanhef van de mail
    expect(controleerOuder("Jan Jansen\nKlik op https://kwaad.test", "ouder@voorbeeld.test", "sam@voorbeeld.test")).not.toBeNull();
    expect(controleerOuder("Jan http://kwaad.test", "ouder@voorbeeld.test", "sam@voorbeeld.test")).not.toBeNull();
    expect(controleerOuder("Jan " + "a".repeat(90), "ouder@voorbeeld.test", "sam@voorbeeld.test")).not.toBeNull();
  });
  it("een link is 14 dagen bruikbaar, en niet meer na bevestigen of intrekken", () => {
    const t = leesOuderToestemming({ naam: "Jan Jansen", email: "o@v.test", codeHash: "x", gevraagd: "2027-03-01T09:00:00.000Z" });
    expect(t).not.toBeNull();
    expect(linkBruikbaar(t, new Date("2027-03-14T09:00:00.000Z"))).toBe(true);
    expect(linkBruikbaar(t, new Date("2027-03-16T09:00:00.000Z"))).toBe(false);
    expect(linkBruikbaar({ ...t!, bevestigd: "2027-03-02T09:00:00.000Z" }, NU)).toBe(false);
    expect(toestemmingGeldt(t)).toBe(false);
    expect(toestemmingGeldt({ ...t!, bevestigd: "2027-03-02T09:00:00.000Z" })).toBe(true);
    expect(toestemmingGeldt({ ...t!, bevestigd: "2027-03-02T09:00:00.000Z", ingetrokken: "2027-03-03T09:00:00.000Z" })).toBe(false);
    expect(leesOuderToestemming({ naam: "x" })).toBeNull();
  });
  it("de uitleg voor de ouder noemt de echte grenzen", () => {
    expect(regelsVoorOuder("13-14").join(" ")).toContain("Niet op een schooldag");
    expect(regelsVoorOuder("15").join(" ")).toContain("hooguit 2 uur");
    expect(regelsVoorOuder("13-14").join(" ")).not.toContain("20:00");
    expect(regelsVoorOuder("13-14").join(" ")).toContain("hooguit 7 uur");
    expect(regelsVoorOuder("15").join(" ")).toContain("hooguit 8 uur");
  });
});

describe("aanvragen", () => {
  it("alleen voor 13, 14 en 15 jaar", async () => {
    h.birthDate = "2010-01-01";
    expect((await ouderStand(USER, NU)).status).toBe("niet-nodig");
    expect(await foutVan(vraagOuderToestemming(USER, "Jan Jansen", "ouder@voorbeeld.test", NU))).toBe(412);
    h.birthDate = null;
    expect((await ouderStand(USER, NU)).status).toBe("niet-nodig");
  });
  it("stuurt één mail met de regels en een link met de code achter het hekje; bewaart alleen de hash", async () => {
    expect((await ouderStand(USER, NU)).status).toBe("geen");
    const stand = await vraagOuderToestemming(USER, "Jan Jansen", "Ouder@Voorbeeld.test", NU);
    expect(stand).toEqual({ status: "gevraagd", naam: "Jan Jansen", email: "o…@voorbeeld.test" });
    expect(h.mails).toHaveLength(1);
    expect(h.mails[0]?.to).toBe("ouder@voorbeeld.test");
    expect(h.mails[0]?.text).toContain("Niet op een schooldag");
    const m = codeUitMail();
    expect(m?.[1]).toBe(USER);
    expect(JSON.stringify(h.kv.get(ouderSleutel(USER)))).not.toContain(m?.[2] ?? "geen-code");
    expect(h.audits).toEqual(["jongeren.ouder.gevraagd"]);
    // in de eigen postbus komt de mail zonder de code
    expect(h.mails[0]?.bewaarTekst).toContain("Niet op een schooldag");
    expect(h.mails[0]?.bewaarTekst).not.toContain(m?.[2] ?? "geen-code");
    expect(h.mails[0]?.bewaarTekst).not.toContain("/ouder#");
  });
  it("weigert het eigen adres van de jongere", async () => {
    expect(await foutVan(vraagOuderToestemming(USER, "Jan Jansen", "sam@voorbeeld.test", NU))).toBe(422);
    expect(h.mails).toHaveLength(0);
  });
});

describe("de ouder", () => {
  async function gevraagd() {
    await vraagOuderToestemming(USER, "Jan Jansen", "ouder@voorbeeld.test", NU);
    return codeUitMail()?.[2] ?? "";
  }
  it("een verkeerde code geeft niets", async () => {
    await gevraagd();
    expect(await leesVoorOuder(USER, "x".repeat(32), NU)).toBeNull();
    expect(await foutVan(bevestigOuder(USER, "x".repeat(32), "Jan Jansen", null, NU))).toBe(404);
    expect(await leesVoorOuder("../../etc", "x".repeat(32), NU)).toBeNull();
  });
  it("leest, bevestigt met naam, en daarna geldt de toestemming", async () => {
    const code = await gevraagd();
    const voor = await leesVoorOuder(USER, code, NU);
    expect(voor?.status).toBe("open");
    expect(voor?.voornaam).toBe("Sam");
    expect(await foutVan(bevestigOuder(USER, code, "Jan", null, NU))).toBe(422);
    expect((await bevestigOuder(USER, code, "Jan Jansen", "203.0.113.5", NU)).status).toBe("bevestigd");
    expect((await ouderStand(USER, NU)).status).toBe("bevestigd");
    expect(toestemmingGeldt(leesOuderToestemming(h.kv.get(ouderSleutel(USER))))).toBe(true);
    // twee keer bevestigen kan niet, en een nieuwe aanvraag ook niet
    expect(await foutVan(bevestigOuder(USER, code, "Jan Jansen", null, NU))).toBe(409);
    expect(await foutVan(vraagOuderToestemming(USER, "Piet Pieters", "ander@voorbeeld.test", NU))).toBe(409);
  });
  it("een verlopen link bevestigt niet meer", async () => {
    const code = await gevraagd();
    const later = new Date(NU.getTime() + 15 * 86_400_000);
    expect((await leesVoorOuder(USER, code, later))?.status).toBe("verlopen");
    expect(await foutVan(bevestigOuder(USER, code, "Jan Jansen", null, later))).toBe(409);
    expect((await ouderStand(USER, later)).status).toBe("verlopen");
  });
  it("intrekken met dezelfde link: de toestemming geldt niet meer en de jongere kan hem niet zelf terugzetten", async () => {
    const code = await gevraagd();
    await bevestigOuder(USER, code, "Jan Jansen", null, NU);
    expect((await trekOuderToestemmingIn(USER, code, null, NU)).status).toBe("ingetrokken");
    expect(toestemmingGeldt(leesOuderToestemming(h.kv.get(ouderSleutel(USER))))).toBe(false);
    expect(h.audits).toContain("jongeren.ouder.ingetrokken");
    expect(await foutVan(vraagOuderToestemming(USER, "Piet Pieters", "ander@voorbeeld.test", NU))).toBe(409);
  });
});
