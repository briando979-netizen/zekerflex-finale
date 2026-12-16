import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// 16 dec 2026, een zzp'er uit Polen (eenmanszaak met een Pools EU-btw-nummer): de aanmelding zette bij een geldig btw-nummer ook het
// land (PL), maar het nummer later invullen bij Zakelijke gegevens (PUT /api/me/fiscal) zette alleen de vlag. Het land bleef NL:
// geen automatische matching (lib/matching/onderneming.ts) en 21% btw op de factuur in plaats van "btw verlegd". Nu zetten beide
// wegen dezelfde velden (lib/fiscal/btw-profiel.ts). Ook: het btw-nummer van de aanmelding telt op /dashboard/verificatie mee.

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  principal: { userId: "u1", grants: [] },
  vies: vi.fn(),
  updateMany: vi.fn(),
  update: vi.fn(),
  findUnique: vi.fn(),
  findFirst: vi.fn(),
}));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => h.kv.get(k) ?? null,
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, v),
}));
vi.mock("@/lib/auth", () => ({ requirePrincipal: async () => h.principal, requireRole: vi.fn() }));
vi.mock("@/lib/integrations/vies", () => ({ checkVies: (...a: unknown[]) => h.vies(...a) }));
vi.mock("@/lib/compliance/documents", () => ({ flagIbanChanged: vi.fn() }));
vi.mock("@/lib/fiscal/iban-bevestiging", () => ({ bevestigIbanWijziging: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    freelancerProfile: {
      updateMany: (...a: unknown[]) => h.updateMany(...a),
      update: (...a: unknown[]) => h.update(...a),
      findUnique: (...a: unknown[]) => h.findUnique(...a),
      findFirst: (...a: unknown[]) => h.findFirst(...a),
    },
  },
}));

import { getFiscal } from "@/lib/fiscal/store";
import { FOUTEN } from "@/lib/i18n/fouten";
import { btwPlaatshouderKvk, btwProfielExtra, isPlaatshouderKvk, landVanVies, viesProfielVelden } from "@/lib/fiscal/btw-profiel";
import { voorEersteKlus, type GegevensStand } from "@/lib/onboarding/gegevens-mist";
import { btwGeldig, bedrijfOk } from "@/lib/fiscal/bedrijf-ok";
import { ondernemingGeldig, zzpGeschikt } from "@/lib/matching/onderneming";

const route = await import("@/app/api/me/fiscal/route");
const put = (body: unknown) => (route.PUT as (r: Request) => Promise<Response>)(new Request("http://localhost/api/me/fiscal", { method: "PUT", body: JSON.stringify(body) }));
const vies = (status: "valid" | "invalid" | "malformed" | "unavailable", vatNumber = "PL5260250995") => ({ vatNumber, countryCode: vatNumber.slice(0, 2), status, name: null, address: null });
const bron = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

beforeEach(() => {
  h.kv.clear();
  h.vies.mockReset();
  h.updateMany.mockReset();
  h.updateMany.mockResolvedValue({ count: 1 });
  h.update.mockReset();
  h.update.mockResolvedValue({});
  h.findUnique.mockReset();
  h.findUnique.mockResolvedValue({ kvkNumber: "pending-u1abcdef" });
  h.findFirst.mockReset();
  h.findFirst.mockResolvedValue(null);
});

describe("btwProfielExtra: wat er bij een geldig EU-btw-nummer op het profiel komt", () => {
  it("zonder echt KVK-nummer: het nummer, het land van het nummer en de plaatshouder-KVK", () => {
    expect(btwProfielExtra("pending-u1abcdef", { vatNumber: "PL5260250995", vatValid: true })).toEqual({ vatNumber: "PL5260250995", country: "PL", kvkNumber: "vat-PL5260250995" });
    expect(btwProfielExtra("vat-RO123456", { vatNumber: " ro 12345678 ", vatValid: true })).toEqual({ vatNumber: "RO12345678", country: "RO", kvkNumber: "vat-RO12345678" });
  });

  it("een Nederlands btw-nummer houdt NL", () => {
    expect(btwProfielExtra("pending-u1abcdef", { vatNumber: "NL123456789B01", vatValid: true })?.country).toBe("NL");
  });

  it("de VIES-codes van Griekenland (EL) en Noord-Ierland (XI) worden ISO (GR, GB)", () => {
    expect(landVanVies("EL")).toBe("GR");
    expect(landVanVies("xi")).toBe("GB");
    expect(landVanVies("PL")).toBe("PL");
    expect(btwProfielExtra("pending-u1", { vatNumber: "EL123456789", vatValid: true })?.country).toBe("GR");
  });

  it("met een echt KVK-nummer op het profiel verandert er niets bovenop de vlag", () => {
    expect(btwProfielExtra("12345678", { vatNumber: "PL5260250995", vatValid: true })).toBeNull();
  });

  it("een ongeldig, gewist of niet gecontroleerd nummer zet niets extra's (het land blijft)", () => {
    expect(btwProfielExtra("pending-u1", { vatNumber: "PL5260250995", vatValid: false })).toBeNull();
    expect(btwProfielExtra("pending-u1", { vatNumber: null, vatValid: false })).toBeNull();
    expect(btwProfielExtra("pending-u1", { vatNumber: null, vatValid: true })).toBeNull();
    expect(btwProfielExtra("vat-PL5260250995", { vatNumber: "", vatValid: false })).toBeNull();
  });

  it("plaatshouders worden herkend, een echt nummer niet", () => {
    expect(isPlaatshouderKvk("pending-u1abcdef")).toBe(true);
    expect(isPlaatshouderKvk("vat-PL5260250995")).toBe(true);
    expect(isPlaatshouderKvk("12345678")).toBe(false);
    expect(isPlaatshouderKvk(null)).toBe(false);
    expect(btwPlaatshouderKvk("PL5260250995")).toBe("vat-PL5260250995");
  });

  it("de aanmelding en het later invullen zetten dezelfde velden (viesProfielVelden)", () => {
    expect(viesProfielVelden({ vatNumber: "PL5260250995", countryCode: "PL", status: "valid" })).toEqual({ vatNumber: "PL5260250995", vatValid: true, country: "PL" });
    expect(viesProfielVelden({ vatNumber: "EL123456789", countryCode: "EL", status: "invalid" })).toEqual({ vatNumber: "EL123456789", vatValid: false, country: "GR" });
    const verify = bron("lib/onboarding/verify.ts");
    expect(verify).toContain("viesProfielVelden(vat)");
    expect(verify).toContain("btwPlaatshouderKvk(vat.vatNumber)");
  });

  it("met dat land is de onderneming geldig en rekent de factuur geen NL-btw", () => {
    // land NL (het oude gedrag): een geldig btw-nummer telt niet als onderneming, dus geen automatische matching
    expect(ondernemingGeldig({ kvkValid: false, vatValid: true, country: "NL" })).toBe(false);
    expect(zzpGeschikt({ kvkValid: false, vatValid: true, country: "NL" })).toBe(false);
    // land PL: wel
    expect(ondernemingGeldig({ kvkValid: false, vatValid: true, country: "PL" })).toBe(true);
    expect(zzpGeschikt({ kvkValid: false, vatValid: true, country: "PL" })).toBe(true);
  });
});

describe("PUT /api/me/fiscal: het btw-nummer later invullen zet ook het land", () => {
  it("een geldig Pools nummer: nummer, land PL en plaatshouder-KVK op het profiel", async () => {
    h.vies.mockResolvedValue(vies("valid"));
    const res = await put({ workerKind: "zzp", vatNumber: "pl 526-025-0995" });
    expect(res.status).toBe(200);
    expect(h.vies).toHaveBeenCalledWith("PL5260250995");
    expect(h.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { vatValid: true } });
    expect(h.update).toHaveBeenCalledWith({
      where: { userId: "u1" },
      data: { vatValid: true, vatNumber: "PL5260250995", country: "PL", kvkNumber: "vat-PL5260250995" },
    });
  });

  it("een Nederlands btw-nummer blijft NL", async () => {
    h.vies.mockResolvedValue(vies("valid", "NL123456789B01"));
    await put({ workerKind: "zzp", vatNumber: "NL123456789B01" });
    expect(h.update).toHaveBeenCalledWith({
      where: { userId: "u1" },
      data: { vatValid: true, vatNumber: "NL123456789B01", country: "NL", kvkNumber: "vat-NL123456789B01" },
    });
  });

  it("met een echt KVK-nummer op het profiel alleen de vlag, zoals altijd", async () => {
    h.findUnique.mockResolvedValue({ kvkNumber: "12345678" });
    h.vies.mockResolvedValue(vies("valid", "NL123456789B01"));
    const res = await put({ workerKind: "zzp", vatNumber: "NL123456789B01" });
    expect(res.status).toBe(200);
    expect(h.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { vatValid: true } });
    expect(h.update).not.toHaveBeenCalled();
  });

  it("een nummer dat al bij een ander account hoort: 409 met sleutel, en er wordt niets opgeslagen", async () => {
    h.findFirst.mockResolvedValue({ id: "p-ander" });
    h.vies.mockResolvedValue(vies("valid"));
    const res = await put({ workerKind: "zzp", vatNumber: "PL5260250995" });
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: { sleutel?: string } };
    expect(body.error.sleutel).toBe("fiscal.btwDubbel");
    expect(h.update).not.toHaveBeenCalled();
    expect((await getFiscal("u1")).vatNumber).toBeNull();
    expect(h.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ userId: { not: "u1" } }) }));
  });

  it("de melding bij een dubbel nummer staat in alle vijf talen", () => {
    expect(Object.keys(FOUTEN["fiscal.btwDubbel"] ?? {}).sort()).toEqual(["en", "nl", "pl", "ro", "uk"]);
  });

  it("een ongeldig nummer: vlag uit, niets extra's op het profiel", async () => {
    h.vies.mockResolvedValue(vies("invalid"));
    await put({ workerKind: "zzp", vatNumber: "PL5260250995" });
    expect(h.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { vatValid: false } });
    expect(h.update).not.toHaveBeenCalled();
  });

  it("het nummer wissen (zzp zonder btw-nummer): de vlag gaat uit, het land blijft staan", async () => {
    h.vies.mockResolvedValueOnce(vies("valid"));
    await put({ workerKind: "zzp", vatNumber: "PL5260250995" });
    h.update.mockClear();
    h.updateMany.mockClear();
    h.findUnique.mockResolvedValue({ kvkNumber: "vat-PL5260250995" });
    const res = await put({ workerKind: "zzp" });
    expect(res.status).toBe(200);
    expect(h.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { vatValid: false } });
    expect(h.update).not.toHaveBeenCalled();
    expect(await getFiscal("u1")).toMatchObject({ vatNumber: null, vatValid: false });
  });

  it("VIES onbereikbaar: het nummer is nog niet geldig; opnieuw invullen controleert opnieuw live en zet dan het land", async () => {
    h.vies.mockResolvedValueOnce(vies("unavailable"));
    const eerste = await put({ workerKind: "zzp", vatNumber: "PL5260250995" });
    expect(eerste.status).toBe(200);
    expect(h.updateMany).toHaveBeenLastCalledWith({ where: { userId: "u1" }, data: { vatValid: false } });
    expect(h.update).not.toHaveBeenCalled();
    expect(await getFiscal("u1")).toMatchObject({ vatNumber: "PL5260250995", vatValid: false, vatStatus: "unvalidated" });

    h.vies.mockResolvedValueOnce(vies("valid"));
    const tweede = await put({ workerKind: "zzp", vatNumber: "PL5260250995" });
    expect(tweede.status).toBe(200);
    expect(h.vies).toHaveBeenCalledTimes(2);
    expect(h.update).toHaveBeenCalledWith({
      where: { userId: "u1" },
      data: { vatValid: true, vatNumber: "PL5260250995", country: "PL", kvkNumber: "vat-PL5260250995" },
    });
  });

  it("een eerder geldig nummer zonder land wordt bij de volgende keer opslaan hersteld, ook als VIES even weg is", async () => {
    h.kv.set("fiscal:u1", { workerKind: "zzp", vatNumber: "PL5260250995", vatValid: true, vatStatus: "validated" });
    h.vies.mockResolvedValue(vies("unavailable"));
    const res = await put({ workerKind: "zzp", vatNumber: "PL5260250995" });
    expect(res.status).toBe(200);
    expect(h.update).toHaveBeenCalledWith({
      where: { userId: "u1" },
      data: { vatValid: true, vatNumber: "PL5260250995", country: "PL", kvkNumber: "vat-PL5260250995" },
    });
  });

  it("een storing bij het profiel blokkeert het opslaan niet", async () => {
    h.vies.mockResolvedValue(vies("valid"));
    h.update.mockRejectedValue(new Error("db weg"));
    const res = await put({ workerKind: "zzp", vatNumber: "PL5260250995" });
    expect(res.status).toBe(200);
    expect(await getFiscal("u1")).toMatchObject({ vatNumber: "PL5260250995", vatValid: true });
  });
});

describe("het btw-nummer van de aanmelding telt mee (alleen op het profiel)", () => {
  const stand = (over: Partial<GegevensStand> = {}): GegevensStand => ({ soort: "zzp", fiscaalIngevuld: false, contractGetekend: true, bedrijfOk: false, postcodeOk: true, ...over });

  it("een zzp'er met een geldig btw-nummer op het profiel mist vóór de eerste klus geen btw meer", () => {
    expect(voorEersteKlus(stand())).toEqual(["btw"]);
    expect(voorEersteKlus(stand({ bedrijfOk: true, btwGeldig: true }))).toEqual([]);
    expect(voorEersteKlus(stand({ soort: "flexwerker", bedrijfOk: true, btwGeldig: true }))).toEqual([]);
    // een btw-nummer zonder dat het bedrijf klopt (geen KVK, geen geldig nummer) is niet genoeg
    expect(voorEersteKlus(stand({ bedrijfOk: false, btwGeldig: true }))).toEqual(["btw"]);
  });

  it("btwGeldig en bedrijfOk (lib/fiscal/bedrijf-ok.ts) kijken naar profiel én fiscale gegevens", () => {
    expect(btwGeldig({ vatValid: true }, { vatValid: false })).toBe(true);
    expect(btwGeldig({ vatValid: false }, { vatValid: true })).toBe(true);
    expect(bedrijfOk({ kvkValid: false, vatValid: true }, { vatValid: false, korApplies: false })).toBe(true);
  });

  it("de verificatiepagina en de herinnering lezen het profiel ook (vatValid) en tonen het nummer van de aanmelding", () => {
    const pagina = bron("app/dashboard/verificatie/page.tsx");
    expect(pagina).toContain("vatValid: true }");
    expect(pagina).toContain("btwGeldig(bewaard, fiscal)");
    expect(pagina).toContain("fiscal.vatNumber ?? bewaard?.vatNumber ?? null");
    const herinnering = bron("lib/onboarding/herinnering-mist.ts");
    expect(herinnering).toContain("btwGeldig(profiel, fiscal)");
  });
});

describe("VIES onbereikbaar: de tekst belooft geen handmatige controle meer", () => {
  it("verify.ts zegt dat de werker het later opnieuw probeert bij Zakelijke gegevens", () => {
    const verify = bron("lib/onboarding/verify.ts");
    expect(verify).not.toContain("later handmatig");
    expect(verify).toContain("Probeer het later opnieuw bij Zakelijke gegevens.");
  });
});
