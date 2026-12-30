import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Een geaccepteerde reactie, een aangepaste of geannuleerde klus en een claim zetten een bericht in de chat tussen het
// bedrijf en de werker. Klikte de platformbeheerder namens een bedrijf waar hij geen lid van is, dan kwam dat gesprek in
// de beheerdersinbox en zag het bedrijf het nooit (30 dec). chatNamensBedrijf kiest dan de contactpersoon van de klus.

const db = vi.hoisted(() => ({
  shift: { findUnique: vi.fn() },
  membership: { findFirst: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { chatNamensBedrijf } from "@/lib/messaging/contacts";

const KLUS = {
  title: "Promotiemedewerker",
  branch: { id: "b1", name: "Hoofdkantoor", tenantId: "t1", managers: [] },
};

describe("chatNamensBedrijf", () => {
  beforeEach(() => {
    db.shift.findUnique.mockReset().mockResolvedValue(KLUS);
    db.membership.findFirst.mockReset();
  });

  it("houdt degene die klikt als die bij het bedrijf hoort", async () => {
    db.membership.findFirst.mockResolvedValueOnce({ id: "m1" });
    expect(await chatNamensBedrijf("eigenaar", "s1")).toBe("eigenaar");
  });

  it("kiest de contactpersoon van het bedrijf als de beheerder namens het bedrijf klikt", async () => {
    db.membership.findFirst
      .mockResolvedValueOnce(null) // de beheerder is geen lid
      .mockResolvedValueOnce({ userId: "bedrijf-hq", user: { fullName: "Bedrijf" } }); // HQ_ADMIN van het bedrijf
    expect(await chatNamensBedrijf("beheerder", "s1")).toBe("bedrijf-hq");
  });

  it("valt terug op degene die klikt als het bedrijf niemand heeft om te bereiken", async () => {
    db.membership.findFirst.mockResolvedValue(null);
    expect(await chatNamensBedrijf("beheerder", "s1")).toBe("beheerder");
  });

  it("valt terug op degene die klikt als de database faalt (de actie zelf gaat gewoon door)", async () => {
    db.membership.findFirst.mockRejectedValueOnce(new Error("weg"));
    expect(await chatNamensBedrijf("beheerder", "s1")).toBe("beheerder");
  });

  it("valt terug op degene die klikt als de klus niet bestaat", async () => {
    db.shift.findUnique.mockResolvedValueOnce(null);
    expect(await chatNamensBedrijf("beheerder", "weg")).toBe("beheerder");
  });
});

describe("de chats van het bedrijf over een klus", () => {
  const bestanden = [
    "app/werkgever/diensten/[shiftId]/actions.ts",
    "app/api/werkgever/claims/[id]/route.ts",
    "app/api/werkgever/claims/[id]/decide-offer/route.ts",
  ];
  it.each(bestanden)("%s start het gesprek namens het bedrijf, niet namens wie er klikt", (pad) => {
    const code = readFileSync(pad, "utf8");
    expect(code).toContain("chatNamensBedrijf(");
    expect(code).not.toMatch(/ensureDirectThread\((p|principal)\.userId,/);
  });
});
