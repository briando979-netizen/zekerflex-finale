import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

// Het KVK-nummer op Belasting & werkvorm (4 dec 2026, lib/kvk/werker-controle.ts): een nieuw nummer komt op het profiel en gaat
// naar de KVK-dienst; lukt dat niet, dan de keuze "met de hand". Een bekend nummer kost geen token, een nummer van een ander
// account laat het profiel met rust.

const h = vi.hoisted(() => ({
  profiel: null as { id: string; kvkNumber: string; kvkValid: boolean; companyRegistrationId: string | null } | null,
  ander: null as { id: string } | null,
  updates: [] as Record<string, unknown>[],
  registreer: vi.fn(),
  rlOk: true,
  wacht: null as { kvkNumber: string } | null,
  gezetInWacht: [] as string[],
  verzoek: null as { kvkNumber: string; reden: string; op: string } | null,
  verzoekGewist: 0,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    freelancerProfile: {
      findUnique: async () => (h.profiel ? { ...h.profiel } : null),
      findFirst: async () => h.ander,
      update: async ({ data }: { data: Record<string, unknown> }) => {
        h.updates.push(data);
        if (h.profiel) Object.assign(h.profiel, data);
        return h.profiel;
      },
    },
  },
}));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/rate-limit", () => ({ fixedWindow: async () => ({ ok: h.rlOk }) }));
vi.mock("@/lib/company/registration", () => ({ registerFreelancerCompany: h.registreer }));
vi.mock("@/lib/kvk/tegoed", () => ({ kvkLimietVan: (err: unknown) => (err as { limiet?: { soort: string } }).limiet ?? null }));
vi.mock("@/lib/kvk/tegoed-opslag", () => ({
  kvkWachtVan: async () => h.wacht,
  kvkOpgegevenVan: async () => null,
  wisKvkWacht: async () => undefined,
  zetKvkWacht: async (_s: string, _id: string, nummer: string) => void h.gezetInWacht.push(nummer),
}));
vi.mock("@/lib/kvk/verzoek-server", () => ({
  kvkVerzoekVan: async () => h.verzoek,
  wisKvkVerzoek: async () => {
    h.verzoekGewist += 1;
    h.verzoek = null;
  },
}));

import { controleerKvkVanWerker, kvkStandVanWerker } from "@/lib/kvk/werker-controle";

beforeEach(() => {
  h.profiel = { id: "fp1", kvkNumber: "11111111", kvkValid: true, companyRegistrationId: "reg1" };
  h.ander = null;
  h.updates.length = 0;
  h.registreer.mockReset();
  h.rlOk = true;
  h.wacht = null;
  h.gezetInWacht.length = 0;
  h.verzoek = null;
  h.verzoekGewist = 0;
});

describe("controleerKvkVanWerker", () => {
  it("geen 8 cijfers of geen profiel: niets", async () => {
    expect(await controleerKvkVanWerker("w1", "1234")).toBeNull();
    h.profiel = null;
    expect(await controleerKvkVanWerker("w1", "22222222")).toBeNull();
    expect(h.registreer).not.toHaveBeenCalled();
  });

  it("het nummer staat al op het profiel: alleen de stand, geen token", async () => {
    expect(await controleerKvkVanWerker("w1", "1111 1111")).toEqual({ stand: "geldig" });
    expect(h.registreer).not.toHaveBeenCalled();
    expect(h.updates).toHaveLength(0);
  });

  it("nummer van een ander account: dubbel, het profiel blijft zoals het was", async () => {
    h.ander = { id: "fp2" };
    expect(await controleerKvkVanWerker("w1", "22222222")).toEqual({ stand: "mislukt", reden: "dubbel", nummer: "22222222" });
    expect(h.updates).toHaveLength(0);
    expect(h.registreer).not.toHaveBeenCalled();
  });

  it("nieuw nummer: eerst ongecontroleerd op het profiel, dan de controle; geslaagd = geldig", async () => {
    h.registreer.mockResolvedValue({ kvkValid: true });
    expect(await controleerKvkVanWerker("w1", "22222222")).toEqual({ stand: "geldig" });
    expect(h.updates[0]).toEqual({ kvkNumber: "22222222", kvkValid: false, kvkVerifiedAt: null, companyRegistrationId: null });
    expect(h.registreer).toHaveBeenCalledWith({ freelancerProfileId: "fp1", kvkNumber: "22222222", allowInactive: true });
  });

  it("tegoed op: in de wacht en de reden tegoed (het nummer staat wel op het profiel, zodat Beheer het ziet)", async () => {
    h.registreer.mockRejectedValue(Object.assign(new Error("op"), { limiet: { soort: "tegoed" } }));
    expect(await controleerKvkVanWerker("w1", "22222222")).toEqual({ stand: "mislukt", reden: "tegoed", nummer: "22222222" });
    expect(h.gezetInWacht).toEqual(["22222222"]);
    expect(h.profiel?.kvkNumber).toBe("22222222");
  });

  it("niet gevonden en ingeschreven-maar-niet-actief: niet-gevonden", async () => {
    h.registreer.mockRejectedValue(AppError.notFound("weg"));
    expect(await controleerKvkVanWerker("w1", "22222222")).toMatchObject({ reden: "niet-gevonden" });
    h.registreer.mockResolvedValue({ kvkValid: false });
    expect(await controleerKvkVanWerker("w1", "33333333")).toMatchObject({ reden: "niet-gevonden" });
  });

  it("te vaak een nieuw nummer: geen vraag aan de KVK-dienst, wel de keuze met de hand", async () => {
    h.rlOk = false;
    expect(await controleerKvkVanWerker("w1", "22222222")).toEqual({ stand: "mislukt", reden: "storing", nummer: "22222222" });
    expect(h.registreer).not.toHaveBeenCalled();
  });

  it("een verzoek voor het vorige nummer vervalt", async () => {
    h.verzoek = { kvkNumber: "11111111", reden: "tegoed", op: "2026-12-04T09:00:00Z" };
    h.registreer.mockResolvedValue({ kvkValid: false });
    await controleerKvkVanWerker("w1", "22222222");
    expect(h.verzoekGewist).toBeGreaterThan(0);
  });
});

describe("kvkStandVanWerker", () => {
  it("met de hand aangevraagd", async () => {
    h.profiel = { id: "fp1", kvkNumber: "22222222", kvkValid: false, companyRegistrationId: null };
    h.verzoek = { kvkNumber: "22222222", reden: "tegoed", op: "2026-12-04T09:00:00Z" };
    expect(await kvkStandVanWerker("w1", "22222222")).toEqual({ stand: "handmatig", nummer: "22222222" });
  });

  it("wacht op de herkansing: tegoed", async () => {
    h.profiel = { id: "fp1", kvkNumber: "22222222", kvkValid: false, companyRegistrationId: null };
    h.wacht = { kvkNumber: "22222222" };
    expect(await kvkStandVanWerker("w1", "22222222")).toEqual({ stand: "mislukt", reden: "tegoed", nummer: "22222222" });
  });
});
