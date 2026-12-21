import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { FLAG_REGISTRY } from "@/lib/flags";
import {
  GEEN_WERKER_BRON,
  GEEN_WERKER_TEGOED_CENTS,
  GEEN_WERKER_VLAG,
  klusAfwijzing,
  rondGeenWerkerTegoed,
  verrekenTekst,
  type GeenWerkerAfhankelijkheden,
  type GeenWerkerMeting,
  type KlusFeit,
} from "@/lib/garantie/geen-werker";
import { applyPendingTenantCredits } from "@/lib/billing/credits";

// Geen werker gevonden bij de eerste klus: € 50 tegoed voor het bedrijf (21 dec 2026).
const NU = new Date("2026-12-21T03:20:00+00:00");
const uur = 3_600_000;

function klus(over: Partial<KlusFeit> = {}): KlusFeit {
  return {
    id: "s1",
    titel: "Afwasser zaterdag",
    tenantId: "t1",
    createdAt: new Date(NU.getTime() - 100 * uur),
    startsAt: new Date(NU.getTime() - 30 * uur),
    endsAt: new Date(NU.getTime() - 24 * uur),
    status: "OPEN",
    openbaar: true,
    inschrijvingen: 0,
    jaGezegd: 0,
    ...over,
  };
}

function nep(opts: { aan: boolean; klussen: KlusFeit[]; telt?: boolean; alGegeven?: string[] }) {
  const geboekt: { id: string; cents: number }[] = [];
  const bewaard: GeenWerkerMeting[] = [];
  const gegeven = new Set(opts.alGegeven ?? []);
  const d: GeenWerkerAfhankelijkheden = {
    aan: async () => opts.aan,
    eersteKlussen: async () => opts.klussen,
    bedrijfTelt: async () => opts.telt ?? true,
    alGegeven: async (tenantId) => gegeven.has(tenantId),
    boek: async (k, cents) => {
      if (gegeven.has(k.tenantId)) return false;
      gegeven.add(k.tenantId);
      geboekt.push({ id: k.id, cents });
      return true;
    },
    bewaar: async (m) => void bewaard.push(m),
  };
  return { d, geboekt, bewaard };
}

describe("geen werker gevonden: de regels per klus", () => {
  it("een eerste klus die openbaar stond, op tijd geplaatst is en waar niemand op kwam, komt in aanmerking", () => {
    expect(klusAfwijzing(klus(), NU)).toBeNull();
  });

  it("nog niet (ruim) voorbij: geen tegoed", () => {
    expect(klusAfwijzing(klus({ endsAt: new Date(NU.getTime() - 1 * uur) }), NU)).toBe("niet-voorbij");
    expect(klusAfwijzing(klus({ endsAt: new Date(NU.getTime() + 5 * uur) }), NU)).toBe("niet-voorbij");
  });

  it("ouder dan 14 dagen: geen terugwerkende kracht", () => {
    expect(klusAfwijzing(klus({ createdAt: new Date(NU.getTime() - 900 * uur), startsAt: new Date(NU.getTime() - 400 * uur), endsAt: new Date(NU.getTime() - 15 * 24 * uur) }), NU)).toBe("te-oud");
  });

  it("geannuleerd, concept of al ingevuld: geen tegoed", () => {
    for (const status of ["CANCELLED", "DRAFT", "COMPLETED", "FILLED", "IN_PROGRESS"]) {
      expect(klusAfwijzing(klus({ status }), NU)).toBe("niet-open-geweest");
    }
  });

  it("alleen voor een eigen groep zichtbaar: geen tegoed", () => {
    expect(klusAfwijzing(klus({ openbaar: false }), NU)).toBe("niet-openbaar");
  });

  it("minder dan 24 uur voor het begin geplaatst: geen tegoed", () => {
    const startsAt = new Date(NU.getTime() - 30 * uur);
    expect(klusAfwijzing(klus({ startsAt, createdAt: new Date(startsAt.getTime() - 23 * uur) }), NU)).toBe("te-laat-geplaatst");
    expect(klusAfwijzing(klus({ startsAt, createdAt: new Date(startsAt.getTime() - 24 * uur) }), NU)).toBeNull();
  });

  it("stond er ooit iemand op, of zei een werker ja: het bedrijf koos zelf niemand, dus geen tegoed", () => {
    expect(klusAfwijzing(klus({ inschrijvingen: 1 }), NU)).toBe("er-was-iemand");
    expect(klusAfwijzing(klus({ jaGezegd: 2 }), NU)).toBe("er-was-iemand");
  });
});

describe("geen werker gevonden: de nachtelijke ronde", () => {
  it("vlag uit: telt alleen en boekt niets", async () => {
    const { d, geboekt, bewaard } = nep({ aan: false, klussen: [klus()] });
    const m = await rondGeenWerkerTegoed(d, NU);
    expect(m).toMatchObject({ droog: true, bekeken: 1, inAanmerking: 1, geboekt: 0 });
    expect(geboekt).toEqual([]);
    expect(bewaard).toHaveLength(1);
  });

  it("vlag aan: boekt € 50, één keer per bedrijf (ook bij een reeks dagen)", async () => {
    const { d, geboekt } = nep({ aan: true, klussen: [klus({ id: "dag1" }), klus({ id: "dag2" }), klus({ id: "ander", tenantId: "t2" })] });
    const m = await rondGeenWerkerTegoed(d, NU);
    expect(geboekt).toEqual([
      { id: "dag1", cents: 5_000 },
      { id: "ander", cents: 5_000 },
    ]);
    expect(m.geboekt).toBe(2);
    expect(GEEN_WERKER_TEGOED_CENTS).toBe(5_000);
  });

  it("een bedrijf dat niet gecontroleerd is (of een eigen test) krijgt niets", async () => {
    const { d, geboekt } = nep({ aan: true, klussen: [klus()], telt: false });
    expect((await rondGeenWerkerTegoed(d, NU)).inAanmerking).toBe(0);
    expect(geboekt).toEqual([]);
  });

  it("een bedrijf dat het tegoed al kreeg, krijgt het niet nog eens", async () => {
    const { d, geboekt } = nep({ aan: true, klussen: [klus()], alGegeven: ["t1"] });
    expect((await rondGeenWerkerTegoed(d, NU)).inAanmerking).toBe(0);
    expect(geboekt).toEqual([]);
  });

  it("een klus die niet aan de regels voldoet, wordt overgeslagen", async () => {
    const { d, geboekt } = nep({ aan: true, klussen: [klus({ inschrijvingen: 1 })] });
    expect((await rondGeenWerkerTegoed(d, NU)).inAanmerking).toBe(0);
    expect(geboekt).toEqual([]);
  });
});

describe("geen werker gevonden: de factuurregel en de vlag", () => {
  it("de factuurregel noemt het tegoed bij de naam", () => {
    expect(verrekenTekst(["claim1"])).toBe("Verrekening eerdere annuleringsvergoeding (geen btw)");
    expect(verrekenTekst([`${GEEN_WERKER_BRON}s1`])).toContain("geen werker gevonden");
    expect(verrekenTekst([`${GEEN_WERKER_BRON}s1`])).not.toContain("annulering");
    expect(verrekenTekst(["claim1", `${GEEN_WERKER_BRON}s1`])).toContain("annuleringsvergoeding");
  });

  it("op de factuur gaat het tegoed eraf met de eigen tekst", async () => {
    const invoiceLineCreate = vi.fn().mockResolvedValue(undefined);
    const tx = {
      tenantCredit: {
        findMany: vi.fn().mockResolvedValue([{ id: "c1", amountCents: 5_000, reason: "x", sourceClaimId: `${GEEN_WERKER_BRON}s1` }]),
        update: vi.fn().mockResolvedValue(undefined),
        create: vi.fn().mockResolvedValue(undefined),
      },
      invoiceLine: { create: invoiceLineCreate },
      invoice: { update: vi.fn().mockResolvedValue(undefined) },
    };
    await applyPendingTenantCredits(tx as never, "t1", "inv1", 1_400);
    expect(invoiceLineCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ amountCents: -1_400, description: "Verrekening tegoed: geen werker gevonden bij je eerste klus (geen btw)" }),
    });
  });

  it("de vlag staat geregistreerd en standaard uit", () => {
    expect(FLAG_REGISTRY.find((f) => f.key === GEEN_WERKER_VLAG)?.default).toBe(false);
  });

  it("de nachtelijke taak roept de ronde aan en mislukt er niet door", () => {
    const route = readFileSync(path.join(process.cwd(), "app/api/internal/klussen/verlopen/route.ts"), "utf8");
    expect(route).toContain("rondGeenWerkerTegoed(echteGeenWerkerAfhankelijkheden()).catch(");
  });
});
