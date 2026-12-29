import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ADMIN_HUBS } from "@/lib/admin/nav";
import { HANDBOEK, KLANTENSERVICE_MENU, KLANTENSERVICE_ROL, LABELS, LABEL_NAMEN, TEAMS, geledenKort, gesprekId, initialen, isUitgesteld, leesGesprekId, leesGesprekMeta, leesMedewerkerSet } from "@/lib/klantenservice/model";
import { medewerkerMailTekst } from "@/lib/medewerkers/uitnodiging";

// De klantenservice-werkplek (12 dec 2026, eigenaar: "een eigen klantenservice-dashboard voor medewerkers met uitnodigingslinks"):
// de leesregels van de lijst en de meta per gesprek, het handboek en de uitnodigingsmail.

describe("wie medewerker is", () => {
  it("leest de lijst tolerant", () => {
    expect(leesMedewerkerSet({ u1: "2026-12-12T10:00:00.000Z", u2: 5, "": "x" })).toEqual({ u1: "2026-12-12T10:00:00.000Z" });
    expect(leesMedewerkerSet(null)).toEqual({});
    expect(leesMedewerkerSet([1])).toEqual({});
  });
});

describe("gesprekken in de inbox", () => {
  it("maakt en leest een gesprek-id per kanaal", () => {
    expect(gesprekId("mail", 4821)).toBe("mail:4821");
    expect(leesGesprekId("webchat:abc-DEF_123")).toEqual({ kanaal: "webchat", bronId: "abc-DEF_123" });
    expect(leesGesprekId("post:1")).toBeNull();
    expect(leesGesprekId("mail:")).toBeNull();
    expect(leesGesprekId("mail:a b")).toBeNull();
    expect(leesGesprekId(12)).toBeNull();
  });

  it("leest de meta tolerant en kent alleen bekende labels en teams", () => {
    const nu = "2026-12-12T12:00:00.000Z";
    const m = leesGesprekMeta({ toegewezenAan: "u1", team: "Facturen", labels: ["Spoed", "Onzin"], volgers: ["u1", 3], uitgesteldTot: "2026-12-13T08:00:00.000Z", notities: [{ door: "u1", doorNaam: "Jan", tekst: "Bellen", op: nu }, { tekst: "" }, null] }, nu);
    expect(m.toegewezenAan).toBe("u1");
    expect(m.team).toBe("Facturen");
    expect(m.labels).toEqual(["Spoed"]);
    expect(m.volgers).toEqual(["u1"]);
    expect(m.notities).toHaveLength(1);
    expect(m.geslotenOp).toBeNull();
    expect(leesGesprekMeta(null, nu)).toMatchObject({ toegewezenAan: null, team: null, labels: [], volgers: [], uitgesteldTot: null, geslotenOp: null, notities: [], bijgewerktOp: nu });
    expect(leesGesprekMeta({ team: "Marketing" }, nu).team).toBeNull();
  });

  it("weet of een gesprek is uitgesteld", () => {
    const nu = Date.parse("2026-12-12T12:00:00.000Z");
    const basis = leesGesprekMeta(null, new Date(nu).toISOString());
    expect(isUitgesteld({ ...basis, uitgesteldTot: "2026-12-12T13:00:00.000Z" }, nu)).toBe(true);
    expect(isUitgesteld({ ...basis, uitgesteldTot: "2026-12-12T11:00:00.000Z" }, nu)).toBe(false);
    expect(isUitgesteld(basis, nu)).toBe(false);
  });

  it("heeft labels met een kleur, Spoed in rood en Terugbelverzoek in groen, en vijf teams", () => {
    expect(LABELS.find((l) => l.naam === "Spoed")?.toon).toBe("rood");
    expect(LABELS.find((l) => l.naam === "Terugbelverzoek")?.toon).toBe("groen");
    expect(new Set(LABEL_NAMEN).size).toBe(LABEL_NAMEN.length);
    expect(TEAMS).toContain("Support");
    expect(TEAMS.length).toBeGreaterThanOrEqual(5);
  });

  it("schrijft tijden kort en initialen netjes", () => {
    const nu = Date.parse("2026-12-12T12:00:00.000Z");
    expect(geledenKort("2026-12-12T11:59:48.000Z", nu)).toBe("12 sec");
    expect(geledenKort("2026-12-12T11:58:00.000Z", nu)).toBe("2 min");
    expect(geledenKort("2026-12-12T09:00:00.000Z", nu)).toBe("3 u");
    expect(geledenKort("2026-12-11T10:00:00.000Z", nu)).toBe("gisteren");
    expect(geledenKort(null, nu)).toBe("");
    expect(initialen("Jan de Vries")).toBe("JV");
    expect(initialen("info@bakkerij.nl")).toBe("I");
    expect(initialen("  ")).toBe("?");
  });
});

describe("het handboek en het menu", () => {
  it("legt uit wat ZekerFlex is, geeft vier stappen, vaste antwoorden en wanneer je escaleert", () => {
    const titels = HANDBOEK.map((d) => d.titel);
    expect(titels[0]).toBe("Wat is ZekerFlex");
    expect(titels.some((t) => t.includes("vier stappen"))).toBe(true);
    expect(HANDBOEK.find((d) => d.antwoorden)?.antwoorden?.length).toBeGreaterThanOrEqual(6);
    expect(titels.some((t) => t.toLowerCase().includes("escaleren"))).toBe(true);
    const alles = JSON.stringify(HANDBOEK);
    // de eigenaar wil nooit "zonder risico" beloven, en een gratis maand staat niet in het handboek als belofte
    expect(alles).toContain("'Zonder risico'");
    expect(alles).not.toMatch(/eerste maand (gratis|geen platformkosten)/i);
  });

  it("begint met de inbox en eindigt met het handboek", () => {
    expect(KLANTENSERVICE_MENU[0]?.href).toBe("/klantenservice");
    expect(KLANTENSERVICE_MENU[KLANTENSERVICE_MENU.length - 1]?.href).toBe("/klantenservice/handboek");
  });
});

describe("de uitnodigingsmail aan een klantenservicemedewerker", () => {
  it("zonder account: link, geldigheid en wat de rol is", () => {
    const m = medewerkerMailTekst(KLANTENSERVICE_ROL, { naam: "Sanne", url: "https://zekerflex.com/uitnodiging/klantenservice?token=x", heeftAccount: false });
    expect(m.subject).toBe("Uitnodiging: klantenservicemedewerker voor ZekerFlex");
    expect(m.text).toContain("Hoi Sanne,");
    expect(m.text).toContain("https://zekerflex.com/uitnodiging/klantenservice?token=x");
    expect(m.text).toContain("14 dagen geldig");
    expect(m.text).toContain("info@zekerflex.com");
    expect(m.knop).toBe("Account maken en starten");
  });
  it("met account: wijst naar inloggen en de werkplek", () => {
    const m = medewerkerMailTekst(KLANTENSERVICE_ROL, { naam: "", url: "https://zekerflex.com/login?callbackUrl=%2Fklantenservice", heeftAccount: true });
    expect(m.text).toContain("Hoi,");
    expect(m.text).toContain("Log in");
    expect(m.knop).toBe("Naar mijn werkplek");
  });
});

// 13 dec 2026 (eigenaar: "jij bepaalt"): antwoorden in de chat van de app vanuit de inbox, via een eigen deur voor
// medewerkers. De gewone chatrechten (isPlatformAdmin) blijven onaangeroerd; de inbox verwijst niet meer naar Beheer → Berichten.
describe("de chat in de app vanuit de inbox", () => {
  it("heeft een eigen deur die alleen medewerkers binnenlaat en niets aan de chatrechten verandert", () => {
    const route = readFileSync("app/api/klantenservice/app/route.ts", "utf8");
    expect(route).toContain("withAuth(");
    expect(route).toContain("eisKlantenservice(principal)");
    for (const actie of ["antwoord", "sluiten", "heropenen", "teruggeven"]) expect(route).toContain(`z.literal("${actie}")`);
    const server = readFileSync("lib/klantenservice/app-chat-server.ts", "utf8");
    expect(server).toContain("supportMedewerkerSchrijft(");
    expect(server).toContain("notifyNewMessage(");
    expect(server).not.toMatch(/(isPlatformAdmin|canAccess)\(/);
  });

  it("de inbox antwoordt zelf in de app-chat en stuurt niet meer naar Beheer → Berichten", () => {
    const inbox = readFileSync("components/klantenservice/Inbox.tsx", "utf8");
    expect(inbox).toContain('"/api/klantenservice/app"');
    expect(inbox).not.toContain("Beheer → Berichten");
  });
});

// 29 dec 2026 (eigenaar: "zorg dat de klantenservice geen apart iets is maar binnen admin een plaats krijgt"): dezelfde inbox
// als pagina in het beheer.
describe("de inbox in het beheer", () => {
  const pagina = readFileSync("app/admin/klantenservice-inbox/page.tsx", "utf8");
  const inbox = readFileSync("components/klantenservice/Inbox.tsx", "utf8");

  it("is het eerste item van het onderdeel Klantenservice", () => {
    expect(ADMIN_HUBS.find((h) => h.id === "klantenservice")?.pages[0]).toEqual({ href: "/admin/klantenservice-inbox", label: "Inbox" });
    expect(readFileSync("app/admin/klantenservice-team/page.tsx", "utf8")).toContain('href="/admin/klantenservice-inbox"');
  });

  it("is alleen voor platformbeheerders en toont dezelfde inbox, ingebed en zonder iframe", () => {
    expect(pagina).toContain('hasRole(principal, "PLATFORM_ADMIN")');
    expect(pagina).toMatch(/<Inbox [^\n]* ingebed \/>/);
    expect(pagina).not.toContain("<iframe");
  });

  it("vult ingebed het vlak en laat de eigen knoppen Beheer en Uitloggen weg", () => {
    expect(inbox).toContain("ingebed = false");
    expect(inbox).toContain('ingebed ? "h-full" : "h-screen"');
    expect(inbox).toContain("ik.beheer && !ingebed");
    expect(inbox).toMatch(/\{!ingebed && \([\s\S]*href="\/uitloggen"/);
    expect(inbox).not.toMatch(/<Link[^>]*href="\/uitloggen"/);
  });
});
