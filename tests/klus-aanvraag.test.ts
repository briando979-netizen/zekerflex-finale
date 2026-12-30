import { beforeEach, describe, expect, it, vi } from "vitest";
import { CITIES } from "@/lib/seo-cities";
import { SECTORS } from "@/lib/seo-sectors";
import { AANVRAAG_MAX, aanvraagOntbreekt, aanvraagSamenvatting, aanvraagTeksten, emailGeldig, schoneBron, telefoonGeldig } from "@/lib/klusconcept/aanvraag";

// "Liever zonder account? Wij zetten je klus voor je online" op /klus-plaatsen (27 nov 2026): een bedrijf laat alleen naam,
// bedrijf en telefoon of e-mail achter. Er komt niets online; het wordt een verkoopaanvraag en een mail aan sales@.
// De snelle aanvraag (22 dec 2026, "Personeel nodig? Laat je nummer achter") gebruikt dezelfde route, zonder klus en met `bron`.

const m = vi.hoisted(() => ({
  createLead: vi.fn(async (_lead: unknown) => ({ id: "l1" })),
  sendMail: vi.fn(async (_mail: unknown) => undefined),
  recordServerEvent: vi.fn(async (_event: unknown) => undefined),
  alertOwnerLater: vi.fn((_alert: unknown) => undefined),
  meldLater: vi.fn((_g: unknown) => undefined),
}));
vi.mock("@/lib/ops/alert", () => ({ alertOwnerLater: m.alertOwnerLater }));
vi.mock("@/lib/ops/melder", () => ({ meldLater: m.meldLater }));
vi.mock("@/lib/sales/leads", () => ({ createLead: m.createLead }));
vi.mock("@/lib/mail", () => ({ sendMail: m.sendMail, mailShell: (t: string, b: string) => `${t}${b}`, escapeHtml: (s: string) => s }));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: vi.fn(async () => ({ ok: true })), privateRateLimitIdentifier: (s: string) => s }));
vi.mock("@/lib/analytics/track", () => ({ recordServerEvent: m.recordServerEvent }));

const { POST } = await import("@/app/api/klus-plaatsen/aanvraag/route");

const klus = { functie: "Vakkenvuller", plaats: "Veendam", datum: "2026-12-03", van: "09:00", tot: "17:00", aantal: 2, tariefCents: 1620 };
const verzoek = (body: unknown, extra: Record<string, string> = {}) => {
  const tekst = JSON.stringify(body);
  return new Request("https://zekerflex.com/api/klus-plaatsen/aanvraag", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://zekerflex.com", "content-length": String(tekst.length), ...extra },
    body: tekst,
  });
};

describe("aanvraag: controle en samenvatting (puur)", () => {
  it("naam, bedrijf en telefoon óf e-mail zijn genoeg", () => {
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "06 12345678", email: "" })).toBeNull();
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "", email: "anna@bakkerij.nl" })).toBeNull();
    expect(aanvraagOntbreekt({ naam: "", bedrijf: "Bakkerij", telefoon: "0612345678", email: "" })?.veld).toBe("naam");
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: " ", telefoon: "0612345678", email: "" })?.veld).toBe("bedrijf");
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "", email: "" })?.veld).toBe("contact");
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "123", email: "" })?.tekst).toContain("telefoonnummer klopt niet");
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "", email: "anna@" })?.tekst).toContain("e-mailadres klopt niet");
  });

  it("telefoon en e-mail", () => {
    expect(telefoonGeldig("+31 6 1234 5678")).toBe(true);
    expect(telefoonGeldig("0598-123456")).toBe(true);
    expect(telefoonGeldig("bel me")).toBe(false);
    expect(emailGeldig("a@b.nl")).toBe(true);
    expect(emailGeldig("a b@c.nl")).toBe(false);
  });

  it("de klus in een paar regels, lege onderdelen vallen weg", () => {
    expect(aanvraagSamenvatting(klus)).toEqual([
      "Functie: Vakkenvuller",
      "Plaats: Veendam",
      "Wanneer: do 3 december 2026, 09:00–17:00",
      "Aantal mensen: 2",
      "Uurtarief: € 16,20",
    ]);
    expect(aanvraagSamenvatting({ functie: "", plaats: "", datum: "", van: "", tot: "", aantal: 0, tariefCents: 0 })).toEqual([]);
  });
});

describe("snelle aanvraag: de bron en de zinnen (puur)", () => {
  it("een snelle aanvraag heeft geen functie, plaats of datum nodig: naam, bedrijf en telefoon of e-mail zijn genoeg", () => {
    // dezelfde controle als de aanvraag bij een klus: niets losser, niets strenger
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "0612345678", email: "" })).toBeNull();
    expect(aanvraagOntbreekt({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "", email: "" })?.veld).toBe("contact");
    expect(aanvraagSamenvatting({ functie: "", plaats: "", datum: "", van: "", tot: "", aantal: 0, tariefCents: 0, omschrijving: "2 mensen bediening, zaterdag" })).toEqual([
      "Omschrijving: 2 mensen bediening, zaterdag",
    ]);
  });

  it("schoneBron: alleen een pad dat met / begint, zonder //, .., querystring, # of vreemde tekens, hooguit 120 tekens", () => {
    for (const goed of ["/", "/bedrijven", "/klus-plaatsen", "/personeel-inhuren/groningen", "/horeca-personeel-inhuren/den-haag"]) expect(schoneBron(goed), goed).toBe(goed);
    const fout: unknown[] = [
      "",
      "bedrijven",
      "//evil.example",
      "/a//b",
      "/a/../b",
      "/..",
      "/bedrijven?utm_source=x",
      "/bedrijven#top",
      "/bedrijven/",
      "https://evil.example/bedrijven",
      "/bedrijven jan",
      "/bedrijven\n",
      "/<script>",
      "/a\\b",
      "/%2e%2e/b",
      "/" + "a".repeat(AANVRAAG_MAX.bron),
      42,
      null,
      undefined,
      { pad: "/bedrijven" },
    ];
    for (const slecht of fout) expect(schoneBron(slecht), JSON.stringify(slecht)).toBeNull();
    // precies de grens: 120 tekens mag nog
    expect(schoneBron("/" + "a".repeat(AANVRAAG_MAX.bron - 1))).not.toBeNull();
  });

  it("elk pad waar de snelle aanvraag staat is een geldige bron (alle branches en steden)", () => {
    const paden = ["/bedrijven", "/klus-plaatsen", "/personeel-inhuren"];
    for (const c of CITIES) paden.push(`/personeel-inhuren/${c.slug}`);
    for (const s of SECTORS) {
      paden.push(`/${s.slug}`);
      for (const c of CITIES) paden.push(`/${s.slug}/${c.slug}`);
    }
    expect(paden.length).toBeGreaterThan(300);
    expect(paden.filter((p) => schoneBron(p) === null)).toEqual([]);
  });

  it("aanvraagTeksten: zonder bron precies zoals vóór de snelle aanvraag, met bron de pagina erin", () => {
    expect(aanvraagTeksten("Bakkerij", null)).toEqual({
      notitie: "Klus samengesteld op /klus-plaatsen; wil dat we hem samen online zetten (zonder account).",
      onderwerp: "Klus-aanvraag zonder account: Bakkerij",
      mailKop: "Klus-aanvraag zonder account",
      mailZin: "Bakkerij wil een klus online zetten en vraagt of wij contact opnemen.",
    });
    const t = aanvraagTeksten("Bakkerij", "/bedrijven");
    expect(t.notitie).toContain("/bedrijven");
    expect(t.notitie).not.toContain("Klus samengesteld");
    expect(t.onderwerp).toBe("Snelle aanvraag via /bedrijven: Bakkerij");
    expect(t.mailZin).toContain("/bedrijven");
  });
});

describe("POST /api/klus-plaatsen/aanvraag", () => {
  beforeEach(() => {
    m.createLead.mockClear();
    m.sendMail.mockClear();
    m.recordServerEvent.mockClear();
    m.alertOwnerLater.mockClear();
    m.meldLater.mockClear();
  });

  it("maakt een verkoopaanvraag en mailt sales@", async () => {
    const r = await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij De Korst", telefoon: "0612345678", email: "", klus }));
    expect(r.status).toBe(200);
    expect(m.createLead).toHaveBeenCalledTimes(1);
    expect(m.createLead.mock.calls[0]?.[0]).toMatchObject({ companyName: "Bakkerij De Korst", contactName: "Anna", contactPhone: "0612345678", city: "Veendam", source: "klus-aanvraag" });
    expect(m.sendMail).toHaveBeenCalledTimes(1);
    expect(m.sendMail.mock.calls[0]?.[0]).toMatchObject({ to: "sales@zekerflex.com", kind: "klus-aanvraag" });
  });

  it("stuurt meteen een push naar de beheerders (22 dec 2026): eigen sleutel per aanvraag, bedrijf, plaats en naam erin, nooit telefoon of e-mail", async () => {
    const r = await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij De Korst", telefoon: "0612345678", email: "", klus }));
    expect(r.status).toBe(200);
    expect(m.alertOwnerLater).toHaveBeenCalledTimes(1);
    const alert = m.alertOwnerLater.mock.calls[0]?.[0] as { key: string; title: string; detail: string; url: string };
    expect(alert.key).toBe("klus-aanvraag:l1");
    expect(alert.title).toBe("Nieuwe aanvraag van een bedrijf");
    expect(alert.detail).toContain("Bakkerij De Korst (Veendam) · Anna");
    expect(alert.detail).not.toContain("0612345678");
    expect(alert.url).toBe("/admin/sales");
    // eigen icoon: een klant mag niet tussen de serveralarmen (🚨) verdwijnen
    expect((alert as { icoon?: string }).icoon).toBe("💼");
    // en een melding via de melder van de eigenaar (WhatsApp/push, ook 's nachts), zonder telefoon of e-mail (30 dec)
    expect(m.meldLater).toHaveBeenCalledTimes(1);
    const g = m.meldLater.mock.calls[0]?.[0] as { soort: string; titel: string; url: string };
    expect(g.soort).toBe("aanvraag");
    expect(g.titel).toBe("Bedrijf vraagt personeel: Bakkerij De Korst (Veendam). Bel vandaag nog.");
    expect(g.titel).not.toContain("0612345678");
    expect(g.url).toBe("/admin/sales?weergave=leads&filter=NEW");
    // zonder verkoopaanvraag (createLead faalt) toch een push, met een eigen sleutel
    m.alertOwnerLater.mockClear();
    m.createLead.mockRejectedValueOnce(new Error("db weg"));
    expect((await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij De Korst", telefoon: "0612345678", email: "", bron: "/bedrijven" }))).status).toBe(200);
    expect(m.alertOwnerLater).toHaveBeenCalledTimes(1);
    expect((m.alertOwnerLater.mock.calls[0]?.[0] as { key: string }).key).toMatch(/^klus-aanvraag:\d+$/);
    expect((m.alertOwnerLater.mock.calls[0]?.[0] as { detail: string }).detail).toContain("Bakkerij De Korst · Anna");
  });

  it("zonder bron blijft alles zoals voor de snelle aanvraag: sourceUrl /klus-plaatsen, de oude notitie, mail en meting", async () => {
    const r = await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij De Korst", telefoon: "0612345678", klus }));
    expect(r.status).toBe(200);
    const lead = m.createLead.mock.calls[0]?.[0] as { sourceUrl: string; notes: string };
    expect(lead.sourceUrl).toBe("/klus-plaatsen");
    expect(lead.notes.split("\n")[0]).toBe("Klus samengesteld op /klus-plaatsen; wil dat we hem samen online zetten (zonder account).");
    expect(m.sendMail.mock.calls[0]?.[0]).toMatchObject({ subject: "Klus-aanvraag zonder account: Bakkerij De Korst" });
    expect(m.recordServerEvent).toHaveBeenCalledWith({ path: "/klus-plaatsen", label: "klus-aanvraag", meta: { functie: "Vakkenvuller" } });
  });

  it("snelle aanvraag zonder klusgegevens: wordt geaccepteerd, met de pagina als bron in lead, notitie, mail en meting", async () => {
    const r = await POST(
      verzoek({
        naam: "Anna",
        bedrijf: "Bakkerij De Korst",
        telefoon: "0612345678",
        bron: "/horeca-personeel-inhuren/groningen",
        klus: { functie: "Horeca", plaats: "Groningen", omschrijving: "2 mensen bediening, zaterdag" },
      }),
    );
    expect(r.status).toBe(200);
    expect(m.createLead).toHaveBeenCalledTimes(1);
    const lead = m.createLead.mock.calls[0]?.[0] as { sourceUrl: string; notes: string };
    expect(lead).toMatchObject({ companyName: "Bakkerij De Korst", contactName: "Anna", contactPhone: "0612345678", city: "Groningen", source: "klus-aanvraag" });
    expect(lead.sourceUrl).toBe("/horeca-personeel-inhuren/groningen");
    expect(lead.notes).toContain("/horeca-personeel-inhuren/groningen");
    expect(lead.notes).not.toContain("Klus samengesteld");
    expect(lead.notes).toContain("Omschrijving: 2 mensen bediening, zaterdag");
    const mail = m.sendMail.mock.calls[0]?.[0] as { subject: string; text: string; html: string };
    expect(mail.subject).toBe("Snelle aanvraag via /horeca-personeel-inhuren/groningen: Bakkerij De Korst");
    expect(mail.text).toContain("/horeca-personeel-inhuren/groningen");
    expect(mail.html).toContain("Pagina: /horeca-personeel-inhuren/groningen");
    // de meting: een eigen naam en het pad, en geen tekst die iemand intypte (geen naam, nummer of omschrijving)
    expect(m.recordServerEvent).toHaveBeenCalledTimes(1);
    const event = m.recordServerEvent.mock.calls[0]?.[0];
    expect(event).toEqual({ path: "/horeca-personeel-inhuren/groningen", label: "snelle-aanvraag", meta: { bron: "/horeca-personeel-inhuren/groningen", functie: "Horeca" } });
    expect(JSON.stringify(event)).not.toMatch(/Anna|0612345678|bediening/);
  });

  it("snelle aanvraag met alleen een e-mailadres en zonder klus-object: ook goed", async () => {
    const r = await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij", email: "Anna@Bakkerij.nl", bron: "/bedrijven" }));
    expect(r.status).toBe(200);
    expect(m.createLead.mock.calls[0]?.[0]).toMatchObject({ contactEmail: "anna@bakkerij.nl", sourceUrl: "/bedrijven" });
    expect(m.sendMail.mock.calls[0]?.[0]).toMatchObject({ replyTo: "anna@bakkerij.nl" });
  });

  it("snelle aanvraag zonder telefoon én e-mail: 422, niets aangemaakt", async () => {
    const r = await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij", telefoon: " ", email: "", bron: "/bedrijven", klus: { omschrijving: "2 mensen" } }));
    expect(r.status).toBe(422);
    expect(JSON.stringify(await r.json())).toContain("telefoonnummer of e-mailadres");
    expect(m.createLead).not.toHaveBeenCalled();
    expect(m.sendMail).not.toHaveBeenCalled();
    expect(m.recordServerEvent).not.toHaveBeenCalled();
    expect(m.alertOwnerLater).not.toHaveBeenCalled();
  });

  it("een ongeldige bron wordt genegeerd (niet geweigerd): het nummer komt binnen, met het oude gedrag en zonder de bron", async () => {
    const slecht: unknown[] = ["//evil.example/x", "https://evil.example", "/a?b=1", "/a/../b", "/<script>alert(1)</script>", "a".repeat(500), 42, { pad: "/bedrijven" }];
    for (const bron of slecht) {
      m.createLead.mockClear();
      m.sendMail.mockClear();
      m.recordServerEvent.mockClear();
      const r = await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "0612345678", bron, klus: { omschrijving: "2 mensen" } }));
      expect(r.status, JSON.stringify(bron)).toBe(200);
      const lead = m.createLead.mock.calls[0]?.[0] as { sourceUrl: string; notes: string };
      expect(lead.sourceUrl).toBe("/klus-plaatsen");
      expect(lead.notes.split("\n")[0]).toContain("Klus samengesteld op /klus-plaatsen");
      const mail = m.sendMail.mock.calls[0]?.[0] as { subject: string; text: string; html: string };
      expect(mail.subject).toBe("Klus-aanvraag zonder account: Bakkerij");
      expect(`${mail.text}${mail.html}`).not.toContain("evil.example");
      expect(m.recordServerEvent).toHaveBeenCalledWith({ path: "/klus-plaatsen", label: "klus-aanvraag", meta: { functie: "" } });
    }
  });

  it("zonder telefoon of e-mail: 422 met uitleg, niets aangemaakt", async () => {
    const r = await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "", email: "", klus }));
    expect(r.status).toBe(422);
    expect(JSON.stringify(await r.json())).toContain("telefoonnummer of e-mailadres");
    expect(m.createLead).not.toHaveBeenCalled();
  });

  it("een bot (verborgen veld) en een testadres maken geen aanvraag en geen mail", async () => {
    expect((await POST(verzoek({ naam: "Bot", bedrijf: "Bot BV", telefoon: "0612345678", extra: "x", klus }))).status).toBe(200);
    expect((await POST(verzoek({ naam: "Test", bedrijf: "Test BV", email: "proef@zekerflex.test", klus }))).status).toBe(200);
    expect(m.createLead).not.toHaveBeenCalled();
    expect(m.sendMail).not.toHaveBeenCalled();
  });

  it("de snelle aanvraag houdt het botveld en het testadres: geen aanvraag, geen mail, geen meting", async () => {
    expect((await POST(verzoek({ naam: "Bot", bedrijf: "Bot BV", telefoon: "0612345678", extra: "x", bron: "/bedrijven" }))).status).toBe(200);
    expect((await POST(verzoek({ naam: "Test", bedrijf: "Test BV", email: "proef@zekerflex.test", bron: "/bedrijven" }))).status).toBe(200);
    expect(m.createLead).not.toHaveBeenCalled();
    expect(m.sendMail).not.toHaveBeenCalled();
    expect(m.recordServerEvent).not.toHaveBeenCalled();
  });

  it("weigert een te grote body (422) en een post van een andere website", async () => {
    expect((await POST(verzoek({ naam: "Anna" }, { "content-length": "999999" }))).status).toBe(422);
    expect((await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "0612345678", klus }, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(verzoek({ naam: "Anna", bedrijf: "Bakkerij", telefoon: "0612345678", bron: "/bedrijven" }, { origin: "https://evil.example" }))).status).toBe(403);
    expect(m.createLead).not.toHaveBeenCalled();
  });
});
