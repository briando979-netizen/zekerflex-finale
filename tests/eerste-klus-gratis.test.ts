import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

// 30 dec 2026 (eigenaar): "stop met de gratis maand, alleen de eerste klus gratis". De allereerste klus van een bedrijf is
// zonder platformkosten; vanaf de tweede klus de gewone € 3,50/uur. Een lead van een verkoper krijgt de korting niet.

const h = vi.hoisted(() => ({ vlag: true, lead: false, eersteId: "sh1" as string | null, aantal: 0 }));
vi.mock("@/lib/flags", () => ({ featureEnabled: async () => h.vlag }));
vi.mock("@/lib/sales-partners/store", () => ({ isLeadBedrijf: async () => h.lead }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    shift: {
      findFirst: async () => (h.eersteId ? { id: h.eersteId } : null),
      count: async () => h.aantal,
    },
  },
}));
vi.mock("@/lib/logger", () => ({ logger: { warn: () => undefined } }));

import { eersteKlusZonderFee, nieuweKlusZonderFee, EERSTE_KLUS_GRATIS_VLAG, EERSTE_KLUS_FEE_REDEN } from "@/lib/billing/eerste-klus";

beforeEach(() => {
  h.vlag = true;
  h.lead = false;
  h.eersteId = "sh1";
  h.aantal = 0;
});

describe("eerste klus gratis", () => {
  it("de allereerste klus van het bedrijf is gratis, een latere niet", async () => {
    expect(await eersteKlusZonderFee("t1", "sh1")).toBe(true);
    expect(await eersteKlusZonderFee("t1", "sh2")).toBe(false);
  });

  it("vlag uit of een lead-bedrijf van een verkoper: nooit gratis", async () => {
    h.vlag = false;
    expect(await eersteKlusZonderFee("t1", "sh1")).toBe(false);
    h.vlag = true;
    h.lead = true;
    expect(await eersteKlusZonderFee("t1", "sh1")).toBe(false);
    expect(await nieuweKlusZonderFee("t1")).toBe(false);
  });

  it("zonder shiftId of zonder enige klus: niet gratis", async () => {
    expect(await eersteKlusZonderFee("t1", "")).toBe(false);
    h.eersteId = null;
    expect(await eersteKlusZonderFee("t1", "sh1")).toBe(false);
  });

  it("een nieuw te plaatsen klus is gratis zolang het bedrijf nog geen klus heeft", async () => {
    h.aantal = 0;
    expect(await nieuweKlusZonderFee("t1")).toBe(true);
    h.aantal = 2;
    expect(await nieuweKlusZonderFee("t1")).toBe(false);
  });

  it("de vlag en de factuurreden staan vast", () => {
    expect(EERSTE_KLUS_GRATIS_VLAG).toBe("eerste-klus-gratis");
    expect(EERSTE_KLUS_FEE_REDEN).toContain("eerste klus");
  });

  it("wordt bij het goedkeuren in beide fee-sporen toegepast, met de reden op de € 0-factuur", () => {
    const approve = readFileSync(path.join(process.cwd(), "lib/timesheets/approve.ts"), "utf8");
    expect(approve.match(/await eersteKlusZonderFee\(ts\.branch\.tenantId, ts\.assignment\.shiftId\)/g)).toHaveLength(2);
    expect(approve.match(/platformFeeReden: EERSTE_KLUS_FEE_REDEN/g)).toHaveLength(2);
  });
});
