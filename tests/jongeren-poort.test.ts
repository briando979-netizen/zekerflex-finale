import { beforeEach, describe, expect, it, vi } from "vitest";

// De poort voor jongeren onder de 18 (lib/jongeren/poort.ts): wie mag er op welke dienst. De database, de vlag en de KV
// zijn nagebootst; de regels zelf (uren, tijden) staan in tests/jongeren-regels.test.ts.

const h = vi.hoisted(() => ({
  vlag: false,
  partner: false,
  birthDate: null as string | null,
  kv: new Map<string, unknown>(),
  shift: null as null | { id: string; startsAt: Date; endsAt: Date; breakMinutes: number; viaUitzendbureau: boolean; branch: { tenantId: string } },
  andere: [] as { shift: { startsAt: Date; endsAt: Date; breakMinutes: number } }[],
  opKlus: [] as { freelancerId: string; freelancer: { userId: string } }[],
  kapot: null as null | "profiel" | "kv" | "fiscal",
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    freelancerProfile: {
      findUnique: async () => {
        if (h.kapot === "profiel") throw new Error("database weg");
        return { userId: "u1" };
      },
    },
    shift: { findUnique: async () => h.shift },
    // wie staat er op deze klus (shiftId is dan een tekst), of: de andere diensten van één werker
    shiftAssignment: { findMany: async (a: { where: { shiftId?: unknown } }) => (typeof a.where.shiftId === "string" ? h.opKlus : h.andere) },
  },
}));
vi.mock("@/lib/flags", () => ({ featureEnabled: async () => h.vlag }));
vi.mock("@/lib/fiscal/store", () => ({
  getFiscal: async () => {
    if (h.kapot === "fiscal") throw new Error("kv weg");
    return { birthDate: h.birthDate };
  },
}));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => {
    if (h.kapot === "kv") throw new Error("kv weg");
    return h.kv.get(k) ?? null;
  },
  kvSet: async () => undefined, kvDelete: async () => undefined,
}));
vi.mock("@/lib/uitzend/partners", () => ({ isUitzendPartnerTenant: async () => h.partner }));

import { prisma } from "@/lib/prisma";
import { eisJongerenRegels, jongerenDieNietPassen } from "@/lib/jongeren/poort";
import { jongerenKlusSleutel } from "@/lib/jongeren/klus";
import { ouderSleutel } from "@/lib/jongeren/vlag";

const W = "+01:00";
/** woensdag 10 maart 2027, 16:00–18:00: een schooldag */
const naSchool = () => ({ id: "s1", startsAt: new Date(`2027-03-10T16:00:00${W}`), endsAt: new Date(`2027-03-10T18:00:00${W}`), breakMinutes: 0, viaUitzendbureau: true, branch: { tenantId: "t1" } });
const sleutelVan = async () => {
  try {
    await eisJongerenRegels(prisma, "f1", "s1");
    return null;
  } catch (e) {
    return (e as { sleutel?: string; status?: number }).sleutel ?? "fout-zonder-sleutel";
  }
};
const ouderOk = { naam: "Ouder Voorbeeld", email: "ouder@voorbeeld.test", codeHash: "x", gevraagd: "2027-01-01T10:00:00.000Z", bevestigd: "2027-01-02T10:00:00.000Z", bevestigdNaam: "Ouder Voorbeeld" };

beforeEach(() => {
  h.vlag = true;
  h.partner = false;
  h.birthDate = "2011-05-01"; // 15 jaar op 10 maart 2027 (13 en 14 mogen op een schooldag niet bij een bedrijf werken)
  h.kv.clear();
  h.shift = naSchool();
  h.andere = [];
  h.opKlus = [];
  h.kapot = null;
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`2027-03-01T10:00:00${W}`));
});

describe("wie 18 of ouder is, of zonder geboortedatum, merkt niets", () => {
  it("een volwassene mag, ook met de vlag uit en op een gewone klus", async () => {
    h.vlag = false;
    h.birthDate = "1990-05-01";
    h.shift = { ...naSchool(), viaUitzendbureau: false };
    expect(await sleutelVan()).toBeNull();
  });
  it("geen geboortedatum bekend (een ouder account): geen extra regel", async () => {
    h.birthDate = null;
    expect(await sleutelVan()).toBeNull();
  });
  it("de leeftijd telt op de dag van de dienst: op zijn 18e verjaardag is hij volwassen", async () => {
    h.vlag = false;
    h.birthDate = "2009-03-10";
    expect(await sleutelVan()).toBeNull();
    h.birthDate = "2009-03-11";
    expect(await sleutelVan()).toBe("apply.jong.vanaf18");
  });
});

describe("onder de 18", () => {
  it("vlag uit: vanaf 18 jaar, zoals altijd", async () => {
    h.vlag = false;
    expect(await sleutelVan()).toBe("apply.jong.vanaf18");
  });
  it("jonger dan 13: nooit", async () => {
    h.birthDate = "2015-06-01";
    expect(await sleutelVan()).toBe("apply.jong.teJong");
  });
  it("alleen in loondienst: een gewone klus voor zelfstandigen niet, een klus van een uitzendpartner wel", async () => {
    h.kv.set(ouderSleutel("u1"), ouderOk);
    h.kv.set(jongerenKlusSleutel("s1"), { vanaf: 13, door: "w1", sinds: "2027-01-01T00:00:00.000Z" });
    h.shift = { ...naSchool(), viaUitzendbureau: false };
    expect(await sleutelVan()).toBe("apply.jong.loondienst");
    h.partner = true;
    expect(await sleutelVan()).toBeNull();
  });
  it("onder de 16 eerst toestemming van een ouder; een ingetrokken toestemming telt niet", async () => {
    h.kv.set(jongerenKlusSleutel("s1"), { vanaf: 13, door: "w1", sinds: "2027-01-01T00:00:00.000Z" });
    expect(await sleutelVan()).toBe("apply.jong.ouder");
    h.kv.set(ouderSleutel("u1"), { ...ouderOk, bevestigd: null });
    expect(await sleutelVan()).toBe("apply.jong.ouder");
    h.kv.set(ouderSleutel("u1"), { ...ouderOk, ingetrokken: "2027-02-01T10:00:00.000Z" });
    expect(await sleutelVan()).toBe("apply.jong.ouder");
    h.kv.set(ouderSleutel("u1"), ouderOk);
    expect(await sleutelVan()).toBeNull();
  });
  it("16 en 17 hebben geen ouder nodig, wel een dienst die geschikt is verklaard", async () => {
    h.birthDate = "2010-06-01"; // 16 jaar
    expect(await sleutelVan()).toBe("apply.jong.nietGeschikt");
    h.kv.set(jongerenKlusSleutel("s1"), { vanaf: 16, door: "w1", sinds: "2027-01-01T00:00:00.000Z" });
    expect(await sleutelVan()).toBeNull();
  });
  it("wie nu nog 15 is maar op de dag van de dienst 16: toch eerst de ouder", async () => {
    h.birthDate = "2011-03-05"; // 15 op 1 maart 2027, 16 op 10 maart
    h.kv.set(jongerenKlusSleutel("s1"), { vanaf: 16, door: "w1", sinds: "2027-01-01T00:00:00.000Z" });
    expect(await sleutelVan()).toBe("apply.jong.ouder");
    h.kv.set(ouderSleutel("u1"), ouderOk);
    expect(await sleutelVan()).toBeNull();
  });
  it("de andere diensten tellen mee: een derde uur op dezelfde schooldag mag niet", async () => {
    h.kv.set(ouderSleutel("u1"), ouderOk);
    h.kv.set(jongerenKlusSleutel("s1"), { vanaf: 13, door: "w1", sinds: "2027-01-01T00:00:00.000Z" });
    h.andere = [{ shift: { startsAt: new Date(`2027-03-10T14:30:00${W}`), endsAt: new Date(`2027-03-10T15:30:00${W}`), breakMinutes: 0 } }];
    expect(await sleutelVan()).toBe("apply.jong.schooldag");
  });
});

describe("storingen", () => {
  it("vlag aan: een leesfout is een weigering, geen vrije doorgang", async () => {
    h.kv.set(ouderSleutel("u1"), ouderOk);
    h.kv.set(jongerenKlusSleutel("s1"), { vanaf: 13, door: "w1", sinds: "2027-01-01T00:00:00.000Z" });
    for (const wat of ["profiel", "fiscal", "kv"] as const) {
      h.kapot = wat;
      expect(await sleutelVan()).toBe("apply.jong.storing");
    }
    h.kapot = null;
    expect(await sleutelVan()).toBeNull();
  });
  it("vlag uit: een leesfout laat het inplannen met rust, zoals het altijd ging", async () => {
    h.vlag = false;
    h.kapot = "profiel";
    expect(await sleutelVan()).toBeNull();
    h.kapot = "fiscal";
    expect(await sleutelVan()).toBeNull();
  });
});

describe("het bedrijf wijzigt een klus waar al een jongere op staat", () => {
  const tijden = (van: string, tot: string, pauze = 0) => ({ startsAt: new Date(`2027-03-10T${van}:00${W}`), endsAt: new Date(`2027-03-10T${tot}:00${W}`), breakMinutes: pauze });
  beforeEach(() => {
    h.opKlus = [{ freelancerId: "f1", freelancer: { userId: "u1" } }];
    h.kv.set(jongerenKlusSleutel("s1"), { vanaf: 13, door: "w1", sinds: "2027-01-01T00:00:00.000Z" });
  });
  it("dezelfde tijden passen; langer dan twee uur op een schooldag niet", async () => {
    expect(await jongerenDieNietPassen("s1", tijden("16:00", "18:00"))).toBe(0);
    expect(await jongerenDieNietPassen("s1", tijden("15:00", "18:30"))).toBe(1);
  });
  it("de leeftijd omhoog of weer alleen 18+: de jongere die er al op staat past niet meer", async () => {
    expect(await jongerenDieNietPassen("s1", tijden("16:00", "18:00"), 16)).toBe(1);
    expect(await jongerenDieNietPassen("s1", tijden("16:00", "18:00"), null)).toBe(1);
    expect(await jongerenDieNietPassen("s1", tijden("16:00", "18:00"), 13)).toBe(0);
  });
  it("alleen volwassenen op de klus, niemand op de klus of de vlag uit: niets te toetsen", async () => {
    h.birthDate = "1990-05-01";
    expect(await jongerenDieNietPassen("s1", tijden("01:00", "09:00"), null)).toBe(0);
    h.birthDate = "2011-05-01";
    h.opKlus = [];
    expect(await jongerenDieNietPassen("s1", tijden("01:00", "09:00"), null)).toBe(0);
    h.opKlus = [{ freelancerId: "f1", freelancer: { userId: "u1" } }];
    h.vlag = false;
    expect(await jongerenDieNietPassen("s1", tijden("01:00", "09:00"), null)).toBe(0);
  });
  it("een leesfout telt als 'past niet'", async () => {
    h.kapot = "fiscal";
    expect(await jongerenDieNietPassen("s1", tijden("16:00", "18:00"))).toBe(1);
  });
});
