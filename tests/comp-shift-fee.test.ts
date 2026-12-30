import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GratisMaandStand } from "@/lib/billing/gratis-maand";

// De pagina van een dienst toont de bemiddelingsfee: € 3,50 per uur, of € 0 voor een kosteloos bedrijf (lib/billing/comp) én
// in de gratis eerste maand (lib/billing/gratis-stand) — gelijk aan wat approve.ts echt factureert. 29 dec 2026: tot dan toonde
// dit scherm altijd € 3,50, ook tijdens de gratis maand waarin € 0 wordt gefactureerd (tegenstrijdig met het plaatsformulier).

// De gratis-maand-stand komt uit een gedeelde helper met een eigen vlag- en lead-cache; die mocken we zodat de test de stand
// per geval kan zetten zonder die caches.
const h = vi.hoisted(() => ({ stand: null as GratisMaandStand, eersteKlus: false }));
vi.mock("@/lib/billing/gratis-stand", () => ({ gratisStandVoorBedrijf: async () => h.stand }));
// de eerste-klus-stand komt uit een gedeelde helper met prisma + vlag; mocken zodat de test de stand per geval zet (30 dec 2026)
vi.mock("@/lib/billing/eerste-klus", () => ({ eersteKlusZonderFee: async () => h.eersteKlus }));

const store = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => structuredClone(store.get(k) ?? null),
  kvSet: async (k: string, v: unknown) => void store.set(k, structuredClone(v)),
}));
vi.mock("@/lib/audit", () => ({ recordAudit: async () => undefined }));
vi.mock("@/lib/dashboard/employer", () => ({ resolveEmployerScope: async () => ({ tenantIds: ["t-test"], branchIds: null }) }));
vi.mock("@/lib/offers/store", () => ({ listCounterOffers: async () => [] }));
vi.mock("@/lib/replacements/store", () => ({ listReplacementRequests: async () => [] }));
vi.mock("@/lib/profile/store", () => ({ getUserAvatars: async () => ({}) }));
vi.mock("@/lib/reviews/store", () => ({ reviewSummary: async () => ({ average: 0, count: 0 }) }));
vi.mock("@/lib/pools/store", () => ({ poolsInvitedToShift: async () => [] }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    shift: {
      findFirst: async () => ({
        id: "sh1",
        title: "Magazijn",
        description: null,
        startsAt: new Date("2026-11-03T07:00:00Z"),
        endsAt: new Date("2026-11-03T15:30:00Z"),
        breakMinutes: 30,
        hourlyRateCents: 1800,
        positions: 2,
        status: "OPEN",
        visibility: "PUBLIC",
        requiredSkill: null,
        branch: { id: "b1", name: "Hal 1", city: "Utrecht", tenantId: "t-test" },
        assignments: [],
        matches: [],
      }),
    },
    freelancerProfile: { findMany: async () => [] },
  },
}));

import { getEmployerShift } from "@/lib/dashboard/employer-shift";
import { setComp } from "@/lib/billing/comp";
import { env } from "@/lib/env";
import type { Principal } from "@/lib/auth";

const hq = { userId: "u-test", email: "t@x.nl", fullName: "Test", grants: [], memberships: [{ tenantId: "t-test", role: "HQ_ADMIN" }], managedBranchIds: [] } as unknown as Principal;

beforeEach(() => {
  store.clear();
  h.stand = null;
  h.eersteKlus = false;
});

describe("bemiddelingsfee op de pagina van een dienst", () => {
  it("is € 3,50 per gewerkt uur zonder gratis maand en zonder kosteloos account", async () => {
    const s = await getEmployerShift(hq, "sh1");
    expect(s?.hours).toBe(8);
    expect(s?.platformFeeCents).toBe(8 * env.PLATFORM_FEE_PER_HOUR_CENTS);
    expect(s?.platformFeeFree).toBe(false);
    expect(s?.platformFeeReden).toBe(null);
  });

  it("is € 0 in de gratis eerste maand, net als de factuur, met reden 'eerste-maand'", async () => {
    h.stand = { soort: "start" };
    const s = await getEmployerShift(hq, "sh1");
    expect(s?.platformFeeCents).toBe(0);
    expect(s?.platformFeeFree).toBe(true);
    expect(s?.platformFeeReden).toBe("eerste-maand");
    expect(s?.grossPerSeatCents).toBe(8 * 1800); // de flexwerker krijgt gewoon betaald
  });

  it("is € 0 voor de eerste klus van het bedrijf, met reden 'eerste-klus'", async () => {
    h.eersteKlus = true;
    const s = await getEmployerShift(hq, "sh1");
    expect(s?.platformFeeCents).toBe(0);
    expect(s?.platformFeeFree).toBe(true);
    expect(s?.platformFeeReden).toBe("eerste-klus");
    expect(s?.grossPerSeatCents).toBe(8 * 1800);
  });

  it("is € 0 voor een kosteloos bedrijf, met reden 'comp'", async () => {
    await setComp({ userId: "u-test", email: "t@x.nl", tenantIds: ["t-test"], on: true, reason: "", by: { userId: "admin", name: "Eigenaar" } });
    const s = await getEmployerShift(hq, "sh1");
    expect(s?.platformFeeCents).toBe(0);
    expect(s?.platformFeeFree).toBe(true);
    expect(s?.platformFeeReden).toBe("comp");
    expect(s?.grossPerSeatCents).toBe(8 * 1800);
  });
});
