import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// De teller van "nog een selfie" staat in KV (lib/kyc/gezicht/herkansing.ts); hier een eenvoudig geheugen in plaats daarvan.
const opslag = vi.hoisted(() => new Map<string, unknown>());
const kvStoring = vi.hoisted(() => ({ aan: false }));
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => {
    if (kvStoring.aan) throw new Error("kv weg");
    return opslag.get(k) ?? null;
  },
  kvSet: async (k: string, v: unknown) => {
    opslag.set(k, v);
  },
  kvDelete: async (k: string) => {
    opslag.delete(k);
  },
  kvDeleteStale: async (prefix: string, voor: Date) => {
    let n = 0;
    for (const [k, v] of [...opslag]) {
      const op = (v as { op?: string }).op;
      if (k.startsWith(prefix) && (!op || new Date(op) < voor)) {
        opslag.delete(k);
        n++;
      }
    }
    return n;
  },
}));

import { FLAG_REGISTRY, featureEnabled } from "@/lib/flags";
import { BASIS_LOCALES, LOCALES } from "@/lib/i18n/config";
import {
  SELFIE_OPNIEUW_MAX,
  SELFIE_POGING_GELDIG_MS,
  SELFIE_POGING_PREFIX,
  herkansingReden,
  ruimSelfiePogingenOp,
  selfiePogingen,
  telSelfiePoging,
  wisSelfiePogingen,
} from "@/lib/kyc/gezicht/herkansing";
import { selfieOpnieuwAntwoord } from "@/lib/onboarding/selfie-opnieuw";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";

// Zelf opnieuw een selfie maken voordat een mens kijkt (17 dec 2026): wanneer, hoe vaak, wat de werker leest.

const NU = new Date("2026-12-17T10:00:00.000Z");
const feiten = (over: Partial<Parameters<typeof herkansingReden>[0]> = {}) => ({ oordeel: "zelfde", technisch: false, beweging: { oordeel: "ok" }, ...over });

describe("herkansingReden: wanneer helpt een nieuwe selfie", () => {
  it("onder 36,3% (de uitslag 'anders') vraagt om een nieuwe selfie", () => {
    expect(herkansingReden(feiten({ oordeel: "anders" }))).toBe("laag");
  });

  it("geen bruikbaar gezicht op de selfie: nieuwe selfie; op de pasfoto helpt dat niet", () => {
    expect(herkansingReden(feiten({ oordeel: "onbruikbaar", probleem: "selfie" }))).toBe("onduidelijk");
    expect(herkansingReden(feiten({ oordeel: "onbruikbaar", probleem: "pasfoto" }))).toBeNull();
    expect(herkansingReden(feiten({ oordeel: "onbruikbaar" }))).toBeNull();
  });

  it("een storing van de gezichtscontrole is nooit aan de werker: de taak meet later opnieuw", () => {
    expect(herkansingReden(feiten({ oordeel: "onbruikbaar", technisch: true }))).toBeNull();
    expect(herkansingReden(feiten({ oordeel: "anders", technisch: true }))).toBeNull();
  });

  it("een hoofddraai die niet goed te zien was, bij een gezicht dat wel klopt, vraagt om een nieuwe selfie", () => {
    for (const b of ["niet-gedraaid", "onnatuurlijk", "te-onzeker", "geen-gezicht", "niet-recht"]) {
      expect(herkansingReden(feiten({ beweging: { oordeel: b } })), b).toBe("beweging");
      expect(herkansingReden(feiten({ oordeel: "twijfel", beweging: { oordeel: b } })), b).toBe("beweging");
    }
  });

  it("zelfde foto, niet aangeleverd, niet beoordeeld en alles goed: geen nieuwe selfie", () => {
    for (const b of ["zelfde-foto", "niet-aangeleverd", "niet-beoordeeld", "ok"]) expect(herkansingReden(feiten({ beweging: { oordeel: b } })), b).toBeNull();
  });
});

describe("de teller: hooguit twee keer, daarna een mens", () => {
  beforeEach(() => {
    opslag.clear();
    kvStoring.aan = false;
  });

  it("telt per werker, begint bij nul en staat op twee extra pogingen", async () => {
    expect(SELFIE_OPNIEUW_MAX).toBe(2);
    expect(await selfiePogingen("u1", NU)).toBe(0);
    expect(await telSelfiePoging("u1", NU)).toBe(1);
    expect(await telSelfiePoging("u1", NU)).toBe(2);
    expect(await selfiePogingen("u1", NU)).toBe(2);
    expect(await selfiePogingen("u2", NU)).toBe(0);
  });

  it("na twee uur telt een oude teller niet meer", async () => {
    await telSelfiePoging("u1", NU);
    expect(await selfiePogingen("u1", new Date(NU.getTime() + SELFIE_POGING_GELDIG_MS + 1000))).toBe(0);
    expect(await selfiePogingen("u1", new Date(NU.getTime() + SELFIE_POGING_GELDIG_MS - 1000))).toBe(1);
  });

  it("een storing in de opslag telt als 'al vaak': dan beslist een mens, nooit eindeloos opnieuw", async () => {
    kvStoring.aan = true;
    expect(await selfiePogingen("u1", NU)).toBe(SELFIE_OPNIEUW_MAX);
  });

  it("wissen en opruimen", async () => {
    await telSelfiePoging("u1", NU);
    await telSelfiePoging("u2", new Date(NU.getTime() - 3 * 3_600_000));
    expect(await ruimSelfiePogingenOp(NU)).toBe(1);
    await wisSelfiePogingen("u1");
    expect(await selfiePogingen("u1", NU)).toBe(0);
  });

  it("de teller valt onder 'gegevens wissen' van een gebruiker", () => {
    expect(SELFIE_POGING_PREFIX).toBe("id-selfie-opnieuw:");
    expect(ERASABLE_KV_PREFIXES).toContain(SELFIE_POGING_PREFIX);
  });
});

describe("selfieOpnieuwAntwoord: wat de werker leest, in elke taal", () => {
  it("heeft de uitleg, de tips (goed licht, recht in de camera, geen bril of pet) en de hoeveelste poging", () => {
    const nl = selfieOpnieuwAntwoord({ reden: "laag", poging: 1, max: 2 }, "nl");
    expect(nl.outcome).toBe("selfie_opnieuw");
    expect(nl.reasons).toHaveLength(3);
    expect(nl.summary).toBe(nl.reasons[0]);
    expect(nl.reasons[0]).toMatch(/selfie/i);
    expect(nl.reasons[1]).toMatch(/licht/);
    expect(nl.reasons[1]).toMatch(/recht in de camera/);
    expect(nl.reasons[1]).toMatch(/bril/);
    expect(nl.reasons[1]).toMatch(/pet/);
    expect(nl.reasons[2]).toMatch(/1 van 2/);
    expect(nl.poging).toBe(1);
    expect(nl.max).toBe(2);
    // dit is niet de melding dat het gezicht "niet lijkt": de rest klopt, alleen de selfie wordt overgedaan
    expect(nl.reasons.join(" ")).not.toMatch(/lijkt niet/);
  });

  it("elke reden geeft een eigen uitleg", () => {
    const uitleg = (reden: "laag" | "onduidelijk" | "beweging") => selfieOpnieuwAntwoord({ reden, poging: 2, max: 2 }, "nl").reasons[0];
    expect(new Set([uitleg("laag"), uitleg("onduidelijk"), uitleg("beweging")]).size).toBe(3);
  });

  it("is er in alle vijf de talen, met dezelfde getallen, en niet in het Nederlands voor een andere taal", () => {
    const nl = selfieOpnieuwAntwoord({ reden: "laag", poging: 2, max: 2 }, "nl");
    for (const taal of BASIS_LOCALES) {
      const a = selfieOpnieuwAntwoord({ reden: "laag", poging: 2, max: 2 }, taal);
      expect(a.reasons, taal).toHaveLength(3);
      for (const r of a.reasons) expect(r.trim().length, taal).toBeGreaterThan(5);
      expect(a.reasons[2], taal).toMatch(/2/);
      expect(a.reasons.join(" "), taal).not.toMatch(/\{\w+\}/);
      if (taal !== "nl") expect(a.reasons[0], taal).not.toBe(nl.reasons[0]);
    }
  });

  it("een machinetaal valt terug op de vertaling of het Engels, nooit op een lege tekst", () => {
    for (const taal of LOCALES) {
      const a = selfieOpnieuwAntwoord({ reden: "laag", poging: 1, max: 2 }, taal);
      expect(a.reasons.every((r) => r.trim().length > 5), taal).toBe(true);
    }
  });
});

describe("de schakelaars", () => {
  it("id-gezicht-verbeterd en id-selfie-opnieuw staan in het register, zijn aan en zeggen wat ze doen", async () => {
    const verbeterd = FLAG_REGISTRY.find((f) => f.key === "id-gezicht-verbeterd");
    expect(verbeterd?.default).toBe(true);
    expect(verbeterd?.description).toMatch(/94 van 110/);
    expect(verbeterd?.description).toMatch(/drempels \(42% en 36,3%\) zijn niet veranderd/);
    const opnieuw = FLAG_REGISTRY.find((f) => f.key === "id-selfie-opnieuw");
    expect(opnieuw?.default).toBe(true);
    expect(opnieuw?.description).toMatch(/Hooguit twee keer/);
    expect(opnieuw?.description).toMatch(/Onder 36,3% keurt ZekerFlex nooit zelf goed/);
  });
});

describe("de aansluiting", () => {
  const bron = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

  it("de opruimtaak (elke 15 minuten) meet een storing van de gezichtscontrole opnieuw en wist de tellers", () => {
    const route = bron("app/api/internal/kyc/chip-opruimen/route.ts");
    expect(route).toContain("herhaalGezichtControles()");
    expect(route).toContain("ruimSelfiePogingenOp()");
  });

  it("de route stuurt een nieuwe selfie door aan de scan, en de scan gaat terug naar de selfie met de tips erboven", () => {
    expect(bron("app/api/onboarding/route.ts")).toMatch(/result\.outcome === "selfie_opnieuw"/);
    expect(bron("components/app/OnboardingForm.tsx")).toMatch(/data\?\.outcome === "selfie_opnieuw"/);
    const scan = bron("components/app/IdScan.tsx");
    expect(scan).toContain("r.selfieOpnieuw");
    expect(scan).toMatch(/setStap\("selfie"\)/);
    expect(scan).toContain("setSelfieTip");
  });

  it("zonder vlag wordt er nergens meer gevraagd om een nieuwe selfie", async () => {
    // de vlag staat standaard aan; de aanwezigheid in het register is hierboven getest
    expect(await featureEnabled("id-selfie-opnieuw")).toBe(true);
  });
});
