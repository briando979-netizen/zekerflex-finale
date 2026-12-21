import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { FLAG_REGISTRY } from "@/lib/flags";
import { buildPlatformFeeInvoice } from "@/lib/billing/self-billing";
import { SPOED_TOESLAG_CENTS, SPOED_TOESLAG_REGEL, SPOED_TOESLAG_VLAG, spoedBovenaan, spoedToeslagVoor, type SpoedOproep } from "@/lib/spoed/regels";

// Spoedtoeslag (21 dec 2026): een vast bedrag per werker die door een spoedoproep met toeslag is ingepland.
const NU = new Date("2026-12-21T10:00:00+00:00");

function oproep(over: Partial<SpoedOproep> = {}): SpoedOproep {
  return {
    shiftId: "s1",
    tenantId: "t1",
    gestartDoor: "u-baas",
    at: new Date(NU.getTime() - 3_600_000).toISOString(),
    verloopt: new Date(NU.getTime() + 3_600_000).toISOString(),
    radiusKm: 25,
    kanalen: ["push"],
    ontvangers: [
      { userId: "w-ja", naam: "Sanne", km: 3, via: ["push"], at: NU.toISOString(), antwoord: "ja", uitkomst: "ingepland" },
      { userId: "w-nee", naam: "Tom", km: 4, via: ["push"], at: NU.toISOString(), antwoord: "nee" },
      { userId: "w-wacht", naam: "Ali", km: 5, via: ["push"], at: NU.toISOString(), antwoord: "ja", uitkomst: "wacht op goedkeuring bedrijf" },
      { userId: "w-stil", naam: "Eva", km: 6, via: ["push"], at: NU.toISOString() },
    ],
    toeslagCents: SPOED_TOESLAG_CENTS,
    ...over,
  };
}

describe("spoedtoeslag: voor wie", () => {
  it("alleen de werker die door de oproep is ingepland", () => {
    const o = oproep();
    expect(spoedToeslagVoor(o, "w-ja")).toBe(1_500);
    expect(spoedToeslagVoor(o, "w-nee")).toBe(0);
    expect(spoedToeslagVoor(o, "w-wacht")).toBe(0);
    expect(spoedToeslagVoor(o, "w-stil")).toBe(0);
    expect(spoedToeslagVoor(o, "iemand-anders")).toBe(0);
  });

  it("een oproep zonder akkoord op de toeslag (vlag stond uit) kost niets", () => {
    const { toeslagCents: _weg, ...gratis } = oproep();
    expect(spoedToeslagVoor(gratis, "w-ja")).toBe(0);
    expect(spoedToeslagVoor(null, "w-ja")).toBe(0);
  });

  it("het bedrag is wat het bedrijf bij het versturen zag, ook als de prijs later verandert", () => {
    expect(spoedToeslagVoor(oproep({ toeslagCents: 1_000 }), "w-ja")).toBe(1_000);
  });
});

describe("spoedtoeslag: bovenaan bij werkers", () => {
  it("alleen zolang een oproep met toeslag open staat", () => {
    expect(spoedBovenaan(oproep(), NU)).toBe(true);
    expect(spoedBovenaan(oproep({ gestopt: NU.toISOString() }), NU)).toBe(false);
    expect(spoedBovenaan(oproep({ verloopt: new Date(NU.getTime() - 1).toISOString() }), NU)).toBe(false);
    const { toeslagCents: _weg, ...gratis } = oproep();
    expect(spoedBovenaan(gratis, NU)).toBe(false);
    expect(spoedBovenaan(null, NU)).toBe(false);
  });
});

describe("spoedtoeslag: op de factuur", () => {
  const basis = {
    timesheetId: "ts1",
    billableMinutes: 240,
    recipientTenantId: "t1",
    recipientCountry: "NL",
    recipientVatValidForReverseCharge: false,
    platformTenantId: "zf",
    shiftTitle: "Shift @ Café",
    invoiceNumber: "PF-1",
    platformFeePerHourCents: 350,
  };

  it("zonder toeslag verandert de factuur niet", () => {
    const f = buildPlatformFeeInvoice(basis);
    expect(f.lines).toHaveLength(1);
    expect(f.subtotalCents).toBe(1_400);
  });

  it("met toeslag: een eigen regel, met dezelfde btw als de platformkosten", () => {
    const f = buildPlatformFeeInvoice({ ...basis, extraRegels: [{ description: SPOED_TOESLAG_REGEL, amountCents: 1_500 }] });
    expect(f.lines).toHaveLength(2);
    expect(f.lines[1]).toMatchObject({ amountCents: 1_500, unitPriceCents: 1_500 });
    expect(f.lines[1]?.description).toContain("Spoedtoeslag");
    expect(f.subtotalCents).toBe(2_900);
    expect(f.vatCents).toBe(Math.round(2_900 * f.vatRate));
    expect(f.totalCents).toBe(f.subtotalCents + f.vatCents);
  });

  it("een regel van € 0 komt niet op de factuur", () => {
    expect(buildPlatformFeeInvoice({ ...basis, extraRegels: [{ description: SPOED_TOESLAG_REGEL, amountCents: 0 }] }).lines).toHaveLength(1);
  });
});

describe("spoedtoeslag: de vlag", () => {
  it("staat geregistreerd en standaard uit", () => {
    expect(FLAG_REGISTRY.find((f) => f.key === SPOED_TOESLAG_VLAG)?.default).toBe(false);
  });
});
