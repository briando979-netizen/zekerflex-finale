import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// De machtiging om te factureren (16 dec 2026, voorwaarden art. 4): een werker kan hem intrekken en opnieuw geven. Zonder
// machtiging neemt hij geen NIEUWE klus aan en wordt hij niet automatisch gekoppeld; wat al gewerkt of aangenomen is, wordt
// gewoon gefactureerd en uitbetaald. De routes staan in tests/machtiging-routes.test.ts.

const h = vi.hoisted(() => ({
  kv: new Map<string, unknown>(),
  kvKapot: false,
  partners: {} as Record<string, string>,
  audits: [] as { category: string; action: string; severity?: string; actorUserId?: string | null; targetType?: string | null; targetId?: string | null }[],
}));

vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => {
    if (h.kvKapot) throw new Error("kv stuk");
    if (k === "systeem:uitzendpartners") return h.partners;
    return h.kv.has(k) ? structuredClone(h.kv.get(k)) : null;
  },
  kvSet: async (k: string, v: unknown) => void h.kv.set(k, structuredClone(v)),
}));
vi.mock("@/lib/audit", () => ({
  recordAudit: async (i: { category: string; action: string; severity?: string; actorUserId?: string | null; targetType?: string | null; targetId?: string | null }) => void h.audits.push(i),
}));
const freelancerProfileFindUnique = vi.fn();
const shiftFindUnique = vi.fn();
const shiftMatchUpsert = vi.fn();
const shiftAssignmentFindUnique = vi.fn();
vi.mock("@/lib/company/verified", () => ({ isTenantVerified: async () => true, assertMayPlaceShift: async () => ({ test: false }), UNVERIFIED_ASSIGN_MESSAGE: "x" }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    freelancerProfile: { findUnique: (...a: unknown[]) => freelancerProfileFindUnique(...a) },
    shift: { findUnique: (...a: unknown[]) => shiftFindUnique(...a) },
    shiftMatch: { upsert: (...a: unknown[]) => shiftMatchUpsert(...a) },
    shiftAssignment: { findUnique: (...a: unknown[]) => shiftAssignmentFindUnique(...a), findFirst: async () => null },
  },
}));
const payoutEligibility = vi.fn();
vi.mock("@/lib/fiscal/eligibility", () => ({ payoutEligibility: (...a: unknown[]) => payoutEligibility(...a) }));
vi.mock("@/lib/employer/relations", () => ({ isBlockedByAny: async () => false }));
const recordOfferResponse = vi.fn().mockResolvedValue({ status: "ACCEPTED", shiftFilled: false });
vi.mock("@/lib/notifications/dispatcher", () => ({ recordOfferResponse: (...a: unknown[]) => recordOfferResponse(...a) }));
vi.mock("@/lib/onboarding/werker-poort-server", () => ({ eisOnboardingVoorReageren: async () => undefined }));

import { applyToShift } from "@/lib/matching/apply";
import { isMatchEligibleWorker } from "@/lib/matching/geschikt";
import { buildReverseBillingInvoices } from "@/lib/billing/self-billing";
import { toErrorBody } from "@/lib/errors";
import { isWerkerNietKlaar } from "@/lib/fiscal/werker-niet-klaar";
import { FOUTEN } from "@/lib/i18n/fouten";
import { FREELANCER_DICTS, translateBlockReason } from "@/lib/i18n/freelancer";
import { reageerStap, reageerStapHref } from "@/lib/onboarding/laat-weten";
import { ERASABLE_KV_PREFIXES, keyBelongsTo } from "@/lib/privacy/user-kv";
import { APP_PAGES } from "@/lib/dev/app-pages.generated";
import { WERKER_PAGINAS } from "@/lib/ops/rondgang-werker";
import { alsMachtigingRecord, machtigingStand, naIntrekken, naOpnieuwGeven } from "@/lib/machtiging/kern";
import { geefMachtigingOpnieuw, leesMachtigingRecord, leesMachtigingStand, machtigingSleutel, trekMachtigingIn } from "@/lib/machtiging/store";
import { MACHTIGING_INGETROKKEN, eisMachtigingVoorReageren, machtigingIngetrokken } from "@/lib/machtiging/poort";
import { MACHTIGING_NL } from "@/lib/machtiging/teksten";
import { MACHTIGING_TALEN } from "@/lib/machtiging/teksten-talen";

const ROOT = process.cwd();
const lees = (p: string) => readFileSync(path.join(ROOT, p), "utf8").split("\r\n").join("\n");
const TALEN = ["nl", "en", "pl", "ro", "uk"] as const;
const NU = new Date("2026-12-16T09:00:00.000Z");
const LATER = new Date("2026-12-20T10:30:00.000Z");
const AANGEMELD = new Date("2026-03-01T10:00:00.000Z");

const profiel = { id: "fp1", kvkValid: false, isBlacklisted: false, matchingBlockedUntil: null, homeLatitude: 53.2, homeLongitude: 6.5, user: { kycStatus: "VERIFIED", email: "werker@example.test" } };
const klus = {
  id: "k1",
  status: "OPEN",
  startsAt: new Date(Date.now() + 86_400_000),
  endsAt: new Date(Date.now() + 90_000_000),
  breakMinutes: 0,
  positions: 1,
  viaUitzendbureau: false,
  visibility: "PUBLIC",
  title: "Magazijnmedewerker",
  createdAt: new Date(),
  branch: { tenantId: "bureau1", latitude: 53.21, longitude: 6.56, geofenceRadiusMeters: 150, tenant: { name: "Bureau Noord" } },
  _count: { assignments: 0 },
};

beforeEach(() => {
  h.kv.clear();
  h.kvKapot = false;
  h.partners = { bureau1: "2026-11-21T03:00:00.000Z" };
  h.audits.length = 0;
  (globalThis as { __zfUitzendPartners?: unknown }).__zfUitzendPartners = undefined;
});
afterEach(() => {
  vi.clearAllMocks();
});

describe("de stand van de machtiging (puur)", () => {
  it("een bewaarde waarde die geen record is, telt als geen record", () => {
    for (const v of [null, undefined, "ingetrokken", 3, [], {}, { stand: "kapot" }]) expect(alsMachtigingRecord(v), String(v)).toBeNull();
    expect(alsMachtigingRecord({ stand: "ingetrokken", ingetrokkenOp: "2026-12-16T09:00:00.000Z" })).toEqual({ stand: "ingetrokken", ingetrokkenOp: "2026-12-16T09:00:00.000Z", opnieuwGegevenOp: null });
    // een kapotte datum wordt niet vertrouwd
    expect(alsMachtigingRecord({ stand: "actief", opnieuwGegevenOp: "geen datum" })?.opnieuwGegevenOp).toBeNull();
  });

  it("standaard actief, sinds de aanmelding", () => {
    expect(machtigingStand(null, AANGEMELD)).toEqual({ actief: true, actiefSinds: AANGEMELD.toISOString(), ingetrokkenOp: null });
    expect(machtigingStand(null, null)).toEqual({ actief: true, actiefSinds: null, ingetrokkenOp: null });
  });

  it("ingetrokken: het moment van intrekken, niet actief", () => {
    const r = naIntrekken(null, NU);
    expect(r).toEqual({ stand: "ingetrokken", ingetrokkenOp: NU.toISOString(), opnieuwGegevenOp: null });
    expect(machtigingStand(r, AANGEMELD)).toEqual({ actief: false, actiefSinds: null, ingetrokkenOp: NU.toISOString() });
  });

  it("opnieuw gegeven: actief sinds dat moment, het eerdere intrekken blijft in het record", () => {
    const r = naOpnieuwGeven(naIntrekken(null, NU), LATER);
    expect(r).toEqual({ stand: "actief", ingetrokkenOp: NU.toISOString(), opnieuwGegevenOp: LATER.toISOString() });
    expect(machtigingStand(r, AANGEMELD)).toEqual({ actief: true, actiefSinds: LATER.toISOString(), ingetrokkenOp: null });
  });
});

describe("opslag en auditlog", () => {
  it("intrekken bewaart een record onder machtiging:<userId> en schrijft één auditregel", async () => {
    const r = await trekMachtigingIn("u1", NU);
    expect(r.stand).toBe("ingetrokken");
    expect(machtigingSleutel("u1")).toBe("machtiging:u1");
    expect(h.kv.get("machtiging:u1")).toEqual({ stand: "ingetrokken", ingetrokkenOp: NU.toISOString(), opnieuwGegevenOp: null });
    expect(h.audits).toHaveLength(1);
    expect(h.audits[0]).toMatchObject({ category: "AGREEMENT", action: "machtiging.ingetrokken", actorUserId: "u1", targetType: "user", targetId: "u1" });
  });

  it("nogmaals intrekken verandert niets en schrijft geen tweede auditregel", async () => {
    await trekMachtigingIn("u1", NU);
    const tweede = await trekMachtigingIn("u1", LATER);
    expect(tweede.ingetrokkenOp).toBe(NU.toISOString());
    expect(h.audits).toHaveLength(1);
  });

  it("opnieuw geven: actief, met een auditregel; nogmaals opnieuw geven doet niets", async () => {
    await trekMachtigingIn("u1", NU);
    const r = await geefMachtigingOpnieuw("u1", LATER);
    expect(r).toEqual({ stand: "actief", ingetrokkenOp: NU.toISOString(), opnieuwGegevenOp: LATER.toISOString() });
    expect(h.audits.map((a) => a.action)).toEqual(["machtiging.ingetrokken", "machtiging.opnieuw-gegeven"]);
    await geefMachtigingOpnieuw("u1", LATER);
    expect(h.audits).toHaveLength(2);
    expect(await leesMachtigingStand("u1", AANGEMELD)).toEqual({ actief: true, actiefSinds: LATER.toISOString(), ingetrokkenOp: null });
  });

  it("opnieuw geven zonder dat er iets was ingetrokken schrijft niets", async () => {
    await geefMachtigingOpnieuw("u1", LATER);
    expect(h.kv.size).toBe(0);
    expect(h.audits).toEqual([]);
    expect(await leesMachtigingRecord("u1")).toBeNull();
  });

  it("de sleutel is wisbaar met het account en hoort bij de eigen gebruiker", () => {
    expect(ERASABLE_KV_PREFIXES as readonly string[]).toContain("machtiging:");
    expect(keyBelongsTo(machtigingSleutel("u1"), "u1")).toBe(true);
    expect(keyBelongsTo(machtigingSleutel("u12"), "u1")).toBe(false);
  });
});

describe("de poort", () => {
  it("zonder record, na opnieuw geven en bij een andere gebruiker: niet ingetrokken", async () => {
    expect(await machtigingIngetrokken("u1")).toBe(false);
    await trekMachtigingIn("u1", NU);
    expect(await machtigingIngetrokken("u1")).toBe(true);
    expect(await machtigingIngetrokken("u2")).toBe(false);
    await geefMachtigingOpnieuw("u1", LATER);
    expect(await machtigingIngetrokken("u1")).toBe(false);
  });

  it("een storing in de KV sluit niets af", async () => {
    await trekMachtigingIn("u1", NU);
    h.kvKapot = true;
    expect(await machtigingIngetrokken("u1")).toBe(false);
    await expect(eisMachtigingVoorReageren("u1")).resolves.toBeUndefined();
  });

  it("een lege gebruiker is niet ingetrokken", async () => {
    expect(await machtigingIngetrokken("")).toBe(false);
  });

  it("de eis gooit 412 (geen 403) met de zin en de sleutel, gemerkt als 'de werker moet nog iets doen'", async () => {
    await trekMachtigingIn("u1", NU);
    const fout = await eisMachtigingVoorReageren("u1").catch((e: unknown) => e);
    const { status, body } = toErrorBody(fout);
    expect(status).toBe(412);
    expect(body.error).toMatchObject({ code: "PRECONDITION_FAILED", message: MACHTIGING_INGETROKKEN, sleutel: "machtiging.ingetrokken" });
    // een werkgever die zijn tegenbod accepteert leest een eigen, neutrale zin (lib/fiscal/werker-niet-klaar.ts)
    expect(isWerkerNietKlaar(fout)).toBe(true);
  });

  it("de zin is dezelfde in de poort, de foutenlijst en de klussenlijst", () => {
    expect(FOUTEN["machtiging.ingetrokken"]!.nl).toBe(MACHTIGING_INGETROKKEN);
    expect(FREELANCER_DICTS.nl.page.block.machtiging).toBe(MACHTIGING_INGETROKKEN);
    for (const taal of TALEN) expect(FREELANCER_DICTS[taal].page.block.machtiging, taal).toBe(FOUTEN["machtiging.ingetrokken"]![taal]);
    for (const taal of ["en", "pl", "ro", "uk"] as const) expect(translateBlockReason(MACHTIGING_INGETROKKEN, FREELANCER_DICTS[taal]), taal).toBe(FOUTEN["machtiging.ingetrokken"]![taal]);
  });
});

describe("een nieuwe klus aannemen zonder machtiging", () => {
  const opKlus = () => {
    freelancerProfileFindUnique.mockResolvedValue(profiel);
    payoutEligibility.mockResolvedValue({ ok: false, track: "invoice", reason: "Vul je KVK-nummer in.", sleutel: "elig.kvk" });
    shiftFindUnique.mockResolvedValue(klus);
    shiftAssignmentFindUnique.mockResolvedValue(null);
  };

  it("ingetrokken: 412 met de sleutel, en er wordt niets gelezen of vastgelegd", async () => {
    opKlus();
    await trekMachtigingIn("u1", NU);
    const fout = await applyToShift("u1", "k1").catch((e: unknown) => e);
    expect(toErrorBody(fout).status).toBe(412);
    expect(toErrorBody(fout).body.error.sleutel).toBe("machtiging.ingetrokken");
    expect(freelancerProfileFindUnique).not.toHaveBeenCalled();
    expect(recordOfferResponse).not.toHaveBeenCalled();
  });

  it("niet ingetrokken: de machtiging staat het aannemen niet in de weg (bij een klus van een uitzendpartner geen verdere eisen)", async () => {
    opKlus();
    const r = await applyToShift("u1", "k1");
    expect(r.status).toBe("ACCEPTED");
    expect(recordOfferResponse).toHaveBeenCalledTimes(1);
  });

  it("na opnieuw geven kan het weer", async () => {
    opKlus();
    await trekMachtigingIn("u1", NU);
    await geefMachtigingOpnieuw("u1", LATER);
    const r = await applyToShift("u1", "k1");
    expect(r.status).toBe("ACCEPTED");
  });

  it("het voorstel met een eigen tarief, het aanbod accepteren en de klussenlijst gebruiken dezelfde poort", () => {
    expect(lees("lib/matching/apply.ts")).toContain("await eisMachtigingVoorReageren(userId);");
    expect(lees("app/api/shifts/[shiftId]/offer/route.ts")).toContain("await eisMachtigingVoorReageren(principal.userId);");
    expect(lees("app/dashboard/klussen/actions.ts")).toContain("if (await machtigingIngetrokken(principal.userId)) return { ok: false, message: MACHTIGING_INGETROKKEN };");
    const markt = lees("lib/dashboard/marketplace.ts");
    expect(markt).toContain("machtigingIngetrokken(userId)");
    expect(markt).toContain("MACHTIGING_INGETROKKEN");
  });

  it("de melding in de klussenlijst heeft een eigen stap met een link naar de pagina Machtiging", () => {
    expect(reageerStap(MACHTIGING_INGETROKKEN)).toBe("machtiging");
    expect(reageerStapHref("machtiging")).toBe("/dashboard/machtiging");
    // de andere stappen zijn niet veranderd
    expect(reageerStap("Je kunt pas aannemen als je identiteit is geverifieerd.")).toBe("identiteit");
    expect(reageerStap("Je account kan momenteel geen diensten aannemen.")).toBe("anders");
    for (const taal of TALEN) {
      const b = FREELANCER_DICTS[taal].reageerBlok;
      for (const s of [b.machtigingTitel, b.machtiging, b.machtigingKnop]) expect(s.length, taal).toBeGreaterThan(3);
    }
    expect(lees("components/app/ReageerBlokSheet.tsx")).toContain("machtiging ? t.machtigingKnop");
  });
});

describe("automatische koppeling zonder machtiging", () => {
  const zzp = { userId: "u1", vatValid: true, kvkValid: true, country: "NL" };

  it("een werker met de machtiging krijgt klussen; zonder niet; weer wel na opnieuw geven", async () => {
    expect(await isMatchEligibleWorker(zzp, false)).toBe(true);
    await trekMachtigingIn("u1", NU);
    expect(await isMatchEligibleWorker(zzp, false)).toBe(false);
    expect(await isMatchEligibleWorker({ userId: "u2", vatValid: true, kvkValid: true, country: "NL" }, false)).toBe(true);
    await geefMachtigingOpnieuw("u1", LATER);
    expect(await isMatchEligibleWorker(zzp, false)).toBe(true);
  });

  it("ook bij een klus van een uitzendpartner (waar verder iedereen mag)", async () => {
    const nieuw = { userId: "u3", vatValid: false, kvkValid: false, country: "NL" };
    expect(await isMatchEligibleWorker(nieuw, true, true)).toBe(true);
    await trekMachtigingIn("u3", NU);
    expect(await isMatchEligibleWorker(nieuw, true, true)).toBe(false);
  });

  it("een storing in de KV houdt niemand buiten de matching", async () => {
    await trekMachtigingIn("u1", NU);
    h.kvKapot = true;
    expect(await isMatchEligibleWorker(zzp, false)).toBe(true);
  });
});

describe("wat al gewerkt of aangenomen is, wordt gewoon gefactureerd en uitbetaald", () => {
  it("niets in het factureren, de uren, de uitbetaling of de loonadministratie kijkt naar de machtiging", () => {
    const bestanden: string[] = [];
    const loop = (dir: string) => {
      for (const naam of readdirSync(path.join(ROOT, dir))) {
        const rel = `${dir}/${naam}`;
        if (statSync(path.join(ROOT, rel)).isDirectory()) loop(rel);
        else if (/\.tsx?$/.test(naam)) bestanden.push(rel);
      }
    };
    for (const dir of ["lib/billing", "lib/timesheets", "lib/payouts", "lib/payroll"]) loop(dir);
    expect(bestanden.length).toBeGreaterThan(10);
    for (const f of bestanden) expect(lees(f), f).not.toMatch(/lib\/machtiging|machtigingIngetrokken|eisMachtigingVoorReageren/);
  });

  it("de factuur van een al gewerkte klus is dezelfde, ook als de werker de machtiging introk", async () => {
    const invoer = {
      timesheetId: "cltimesheet0000000000000000",
      billableMinutes: 480,
      hourlyRateCents: 3000,
      freelancerId: "clfreelancer000000000000000",
      recipientTenantId: "cltenant00000000000000000000",
      platformTenantId: "clplatform0000000000000000000",
      shiftTitle: "Bediening",
      workedOn: new Date("2026-12-10T09:00:00Z"),
      freelancerInvoiceNumber: "ZF-SB-2026-000001",
      platformInvoiceNumber: "ZF-PF-2026-000001",
      freelancerCountry: "NL",
      recipientCountry: "NL",
      freelancerVatValid: true,
    };
    const voor = buildReverseBillingInvoices(invoer);
    await trekMachtigingIn("clfreelancer000000000000000", NU);
    expect(buildReverseBillingInvoices(invoer)).toEqual(voor);
    expect(voor.freelancerPayoutCents).toBe(29040);
  });
});

describe("het menu en de pagina", () => {
  it("het menu-item Machtiging gaat naar de pagina Machtiging, niet meer naar de uitbetalingen", () => {
    const menu = lees("app/dashboard/account/page.tsx");
    expect(menu).toContain('{ label: t.mandate, href: "/dashboard/machtiging" }');
    expect(menu).not.toContain('{ label: t.mandate, href: "/dashboard/uitbetalingen" }');
  });

  it("de menutekst is in elke taal de machtiging om te factureren en geen incassomachtiging", () => {
    expect(FREELANCER_DICTS.nl.acct.mandate).toBe("Machtiging");
    expect(FREELANCER_DICTS.en.acct.mandate).toBe("Invoicing authorisation");
    expect(FREELANCER_DICTS.pl.acct.mandate).toBe("Upoważnienie do wystawiania faktur");
    expect(FREELANCER_DICTS.ro.acct.mandate).toBe("Autorizare de facturare");
    expect(FREELANCER_DICTS.uk.acct.mandate).toBe("Доручення на виставлення рахунків");
    for (const taal of TALEN) expect(FREELANCER_DICTS[taal].acct.mandate, taal).not.toMatch(/direct debit|polecenia zapłaty|debitare|пряме списання/i);
  });

  it("de machinetalen krijgen de juiste menutekst via een verbetering op het gegenereerde bestand", () => {
    const talen = ["bg", "cs", "de", "el", "es", "fr", "hr", "hu", "it", "lt", "lv", "pt", "ru", "sk", "tr"];
    for (const l of talen) expect(lees(`lib/i18n/overrides/${l}.ts`), l).toMatch(/acct: \{ mandate: "[^"]{8,}" \}/);
  });

  it("de pagina bestaat, staat in de lijst van pagina's en in de rondgang", () => {
    expect(APP_PAGES.some((p) => p.route === "/dashboard/machtiging" && p.file === "app/dashboard/machtiging/page.tsx")).toBe(true);
    expect(WERKER_PAGINAS as readonly string[]).toContain("/dashboard/machtiging");
    const pagina = lees("app/dashboard/machtiging/page.tsx");
    expect(pagina).toContain("<PageHeader");
    expect(pagina).toContain("<MachtigingKaart");
    expect(pagina).toContain("getFreelancerDict()");
  });

  it("de kaart bevat geen vaste Nederlandse zinnen: alles komt uit de teksten van de taal", () => {
    const kaart = lees("components/app/MachtigingKaart.tsx");
    for (const sleutel of ["t.intrekKnop", "t.bevestigJa", "t.opnieuwKnop", "t.mislukt", "t.offline"]) expect(kaart, sleutel).toContain(sleutel);
    expect(kaart).toContain('"/api/me/machtiging"');
  });
});

describe("de teksten in vijf talen", () => {
  const sleutels = Object.keys(MACHTIGING_NL).sort();
  const plaats = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

  it("elke taal heeft dezelfde sleutels met dezelfde plaatshouders, en is echt vertaald", () => {
    for (const taal of TALEN) {
      const t = MACHTIGING_TALEN[taal] as Record<string, string>;
      expect(Object.keys(t).sort(), taal).toEqual(sleutels);
      for (const k of sleutels) {
        expect(String(t[k]).length, `${taal}.${k}`).toBeGreaterThan(1);
        expect(plaats(String(t[k])), `${taal}.${k}`).toBe(plaats((MACHTIGING_NL as Record<string, string>)[k]!));
        if (taal !== "nl" && k !== "locale" && (MACHTIGING_NL as Record<string, string>)[k]!.length > 25) expect(t[k], `${taal}.${k}`).not.toBe((MACHTIGING_NL as Record<string, string>)[k]);
      }
    }
  });

  it("de werker-app hangt de teksten per taal aan de pagina", () => {
    for (const taal of TALEN) expect(FREELANCER_DICTS[taal].machtiging, taal).toBe(MACHTIGING_TALEN[taal]);
  });

  it("de uitleg zegt wat de machtiging doet, dat klussen die al gewerkt zijn gewoon betaald worden, en hoe je een fout meldt", () => {
    for (const taal of TALEN) {
      const t = MACHTIGING_TALEN[taal];
      expect(t.uitleg, taal).toContain("ZekerFlex");
      expect(t.factuurInzien, taal).toContain("14");
      expect(t.factuurInzien, taal).toContain("info@zekerflex.com");
      expect(t.mailUitleg, taal).toContain("info@zekerflex.com");
    }
    expect(MACHTIGING_NL.gevolgIngetrokken).toContain("worden gewoon gefactureerd en uitbetaald");
  });
});

describe("de voorwaarden", () => {
  const gv = lees("app/(marketing)/voorwaarden/page.tsx");

  it("artikel 4: de volmacht is niet onherroepelijk en kan worden ingetrokken", () => {
    expect(gv).not.toContain("onherroepelijk");
    expect(gv).toContain("De Opdrachtnemer verleent ZekerFlex hiervoor een volmacht. De Opdrachtnemer kan die volmacht op elk moment intrekken, via zijn account (menu Machtiging) of per e-mail aan info@zekerflex.com.");
    expect(gv).toContain("Intrekking werkt voor nieuwe Opdrachten: voor Opdrachten die al zijn uitgevoerd of aangenomen blijft ZekerFlex factureren en uitbetalen.");
    expect(gv).toContain("Zonder volmacht kan de Opdrachtnemer geen nieuwe Opdrachten via het Platform aannemen.");
    expect(gv).toContain("binnen veertien (14) dagen via info@zekerflex.com als er iets niet klopt");
  });

  it("de rest van artikel 4 en de artikelen 4.1 tot en met 4.4 zijn gelijk gebleven", () => {
    expect(gv).toContain("ZekerFlex treedt op als kassier: ZekerFlex factureert namens de Opdrachtnemer aan de Opdrachtgever en zet de ontvangen betaling door aan de Opdrachtnemer (reverse billing).");
    expect(gv).toContain("binnen veertien (14) dagen na factuurdatum. De Opdrachtnemer betaalt niets voor het gebruik van het Platform.");
    for (const kop of ["4.1 Uitbetaalkeuze en factoring", "4.2 Akte van koop en cessie", "4.3 Incassokosten", "4.4 Facturatiemoment platformvergoeding"]) expect(gv, kop).toContain(`heading="${kop}"`);
  });
});
