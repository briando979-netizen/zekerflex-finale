import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

// 27 dec 2026, eigenaar: zegt het bedrijf binnen een dag vóór aanvang af nadat iemand was uitgekozen, dan krijgt die kracht de
// hele klus betaald; na de eigen annuleringstermijn maar eerder dan een dag vooraf de helft. Zegt de kracht te laat af of komt
// hij niet opdagen, dan kan het bedrijf de helft claimen. Nooit bij uitzendwerk (artikel 7:650 BW).

const h = vi.hoisted(() => ({ partners: {} as Record<string, string> }));
vi.mock("@/lib/uitzend/partners", () => ({ leesUitzendPartners: async () => h.partners }));

import { klusWaardeCents, vergoedingBijAfzeggen, vergoedingCents } from "@/lib/claims/bedrijf-afzeggen";
import { PCT_WERKER_NO_SHOW, PCT_WERKER_TE_LAAT } from "@/lib/claims/policy";
import { vergoedingenGelden } from "@/lib/claims/zzp-klus";

const start = new Date("2027-01-15T09:00:00+01:00");
const uurVoor = (n: number) => new Date(start.getTime() - n * 3_600_000);
const bron = (p: string) => readFileSync(p, "utf8");

describe("wat de kracht krijgt als het bedrijf afzegt", () => {
  it("binnen de eigen annuleringstermijn is afzeggen kosteloos", () => {
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(72), annuleerUren: 24 })).toBe(0);
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(200), annuleerUren: 168 })).toBe(0);
  });

  it("na de termijn maar eerder dan een dag vooraf: de helft", () => {
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(48), annuleerUren: 72 })).toBe(50);
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(30), annuleerUren: 48 })).toBe(50);
  });

  it("binnen 24 uur vóór aanvang: de hele klus, ook als de termijn langer is", () => {
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(20), annuleerUren: 24 })).toBe(100);
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(24), annuleerUren: 24 })).toBe(100);
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(2), annuleerUren: 168 })).toBe(100);
  });

  it("zonder of met een kapotte termijn geldt de standaard van 24 uur", () => {
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(30), annuleerUren: null })).toBe(0);
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(30), annuleerUren: 5 })).toBe(0);
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(10), annuleerUren: undefined })).toBe(100);
  });

  it("na de start is het geen afzeggen vooraf (no-show of naar huis sturen)", () => {
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: uurVoor(-1), annuleerUren: 24 })).toBe(0);
    expect(vergoedingBijAfzeggen({ startsAt: start, afgezegdOp: start, annuleerUren: 24 })).toBe(0);
  });

  it("de waarde van een plek: uren min pauze maal het tarief", () => {
    const eind = new Date(start.getTime() + 8 * 3_600_000);
    expect(klusWaardeCents({ startsAt: start, endsAt: eind, breakMinutes: 30, hourlyRateCents: 1600 })).toBe(12_000);
    expect(vergoedingCents(12_000, 100)).toBe(12_000);
    expect(vergoedingCents(12_000, 50)).toBe(6_000);
    expect(vergoedingCents(12_001, 50)).toBe(6_001);
  });
});

describe("alleen bij een zzp-klus", () => {
  it("niet via een uitzendbureau, een uitzendpartner of in België", async () => {
    h.partners = { bureau1: "2026-11-21T00:00:00.000Z" };
    expect(await vergoedingenGelden({ viaUitzendbureau: false, tenantId: "t1", postalCode: "1011AB" })).toBe(true);
    expect(await vergoedingenGelden({ viaUitzendbureau: true, tenantId: "t1", postalCode: "1011AB" })).toBe(false);
    expect(await vergoedingenGelden({ viaUitzendbureau: false, tenantId: "bureau1", postalCode: "1011AB" })).toBe(false);
    expect(await vergoedingenGelden({ viaUitzendbureau: false, tenantId: "t1", postalCode: "BE-2000" })).toBe(false);
  });

  it("de werker en de no-show houden 50%", () => {
    expect(PCT_WERKER_TE_LAAT).toBe(50);
    expect(PCT_WERKER_NO_SHOW).toBe(50);
  });
});

describe("de regel zit op elke plek waar geld ontstaat", () => {
  it("het bedrijf annuleert: vanzelf een goedgekeurde claim en een factuur", () => {
    const s = bron("app/werkgever/diensten/[shiftId]/actions.ts");
    expect(s).toContain("vergoedingBijAfzeggen({ startsAt: shift.startsAt");
    expect(s).toContain("vergoedingenGelden(");
    expect(s).toContain('decideClaim(claim.id, "approved"');
    expect(s).toContain("issueClaimInvoice(goedgekeurd)");
    expect(s).toContain("existingClaimFor(shift.id");
    expect(s).not.toContain("kunnen 50% claimen");
  });

  it("het afzegscherm toont vooraf wat het kost", () => {
    const s = bron("components/app/EmployerShiftControls.tsx");
    for (const sleutel of ["c.cancelVol", "c.cancelHalf", "c.cancelUitzend"]) expect(s).toContain(sleutel);
  });

  it("geen claim op een uitzendkracht bij te laat afzeggen of een no-show", () => {
    expect(bron("app/api/me/assignments/[assignmentId]/cancel/route.ts")).toContain("vergoedingenGelden(");
    expect(bron("lib/claims/no-show-sweep.ts")).toContain("vergoedingenGelden(");
    expect(bron("app/api/me/claims/route.ts")).toContain("vergoedingenGelden(");
    expect(bron("app/dashboard/klussen/[shiftId]/page.tsx")).toContain("uitzend={agencyTerms}");
  });

  it("de overeenkomst legt de bedragen vast met dezelfde getallen", () => {
    const s = bron("lib/pdf/documents.ts");
    for (const c of ["PCT_BEDRIJF_NA_TERMIJN", "PCT_BEDRIJF_LAATSTE_DAG", "VOLLEDIG_BINNEN_UREN", "PCT_WERKER_TE_LAAT", "PCT_WERKER_NO_SHOW"]) {
      expect(s).toContain(`\${${c}}`);
    }
  });
});
