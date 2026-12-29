import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

// Account en beoordelingen van de werker (9 dec 2026): de nieuwe teksten in vijf talen (lib/i18n/account-extra.ts), de pure
// telling achter "Vorige opdrachtgevers" (lib/worker/vorige-opdrachtgevers.ts), het cookie van het feestdagenthema en de
// winterperiode waarin de schakelaar staat. De schermen zelf worden als tekst gelezen (er draait hier geen browser).

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/profile/store", () => ({ getUserProfileExtra: async () => ({}), getOrgProfileExtra: async () => ({}) }));
vi.mock("@/lib/reviews/store", () => ({ reviewSummary: async () => ({ average: 0, count: 0, distribution: {}, recent: [] }) }));

import { ACCOUNT_EXTRA_TEKSTEN, type AccountExtraTeksten } from "@/lib/i18n/account-extra";
import { BASIS_LOCALES, LOCALES } from "@/lib/i18n/config";
import { vulIn } from "@/lib/i18n/vul-in";
import { groepeerVorigeOpdrachtgevers, type VorigeKlusRij } from "@/lib/worker/vorige-opdrachtgevers";
import { FEESTTHEMA_UIT, feestthemaAan } from "@/lib/theme/config";
import { winterActief } from "@/lib/thema/winter";

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

describe("de teksten van Account en beoordelingen", () => {
  const sleutels = Object.keys(ACCOUNT_EXTRA_TEKSTEN.nl) as (keyof AccountExtraTeksten)[];

  it("elke taal heeft elke tekst (een machinetaal valt terug op het Engels)", () => {
    for (const taal of LOCALES) {
      const t = ACCOUNT_EXTRA_TEKSTEN[taal];
      for (const k of sleutels) {
        const waarde = t[k];
        if (Array.isArray(waarde)) {
          expect(waarde.length, `${taal}.${k}`).toBe(ACCOUNT_EXTRA_TEKSTEN.nl.hoeRegels.length);
          for (const regel of waarde) expect(regel.trim().length, `${taal}.${k}`).toBeGreaterThan(0);
        } else {
          expect(waarde.trim().length, `${taal}.${k}`).toBeGreaterThan(0);
        }
      }
    }
    expect(ACCOUNT_EXTRA_TEKSTEN.de).toBe(ACCOUNT_EXTRA_TEKSTEN.en);
  });

  it("Pools, Roemeens en Oekraïens zijn echt vertaald, niet het Engels met een andere naam", () => {
    for (const taal of ["pl", "ro", "uk"] as const) {
      for (const k of sleutels) expect(ACCOUNT_EXTRA_TEKSTEN[taal][k], `${taal}.${k}`).not.toEqual(ACCOUNT_EXTRA_TEKSTEN.en[k]);
    }
  });

  it("de plaatshouders staan in elke taal en worden ingevuld", () => {
    for (const taal of BASIS_LOCALES) {
      const t = ACCOUNT_EXTRA_TEKSTEN[taal];
      expect(t.vorigeRij, taal).toContain("{n}");
      expect(t.klussen, taal).toContain("{n}");
      expect(t.toonMeer, taal).toContain("{n}");
      expect(t.laatst, taal).toContain("{datum}");
    }
    expect(vulIn(ACCOUNT_EXTRA_TEKSTEN.nl.vorigeRij, { n: 3 })).toBe("Vorige opdrachtgevers (3)");
    expect(vulIn(ACCOUNT_EXTRA_TEKSTEN.nl.toonMeer, { n: 7 })).toBe("Toon er nog 7");
    expect(vulIn(ACCOUNT_EXTRA_TEKSTEN.en.laatst, { datum: "9 Dec 2026" })).toBe("Last: 9 Dec 2026");
  });
});

describe("Vorige opdrachtgevers: wie telt mee", () => {
  const NU = new Date("2026-12-09T12:00:00+01:00");
  const dag = (n: number) => new Date(NU.getTime() - n * 86_400_000);
  function rij(p: { tenantId: string; naam: string; dagen: number; soort?: "gewerkt" | "geannuleerd" | "geenUren" }): VorigeKlusRij {
    return {
      cancelledAt: p.soort === "geannuleerd" ? dag(p.dagen + 1) : null,
      timesheet: p.soort === "geenUren" ? null : { status: "APPROVED", actualStart: dag(p.dagen), billableMinutes: 480 },
      shift: { endsAt: dag(p.dagen), branch: { tenantId: p.tenantId, tenant: { name: p.naam } } },
    };
  }

  it("elk bedrijf één keer, met het aantal klussen en de laatste, nieuwste eerst", () => {
    const uit = groepeerVorigeOpdrachtgevers(
      [rij({ tenantId: "a", naam: "Bakkerij Zon", dagen: 10 }), rij({ tenantId: "b", naam: "Café Noord", dagen: 1 }), rij({ tenantId: "a", naam: "Bakkerij Zon", dagen: 3 })],
      NU,
    );
    expect(uit.map((v) => v.naam)).toEqual(["Café Noord", "Bakkerij Zon"]);
    expect(uit[1]?.aantal).toBe(2);
    expect(uit[1]?.laatst.getTime()).toBe(dag(3).getTime());
    expect(uit[0]?.aantal).toBe(1);
  });

  it("een geannuleerde klus, een klus zonder uren of check-in en een klus in de toekomst tellen niet mee", () => {
    const uit = groepeerVorigeOpdrachtgevers(
      [
        rij({ tenantId: "a", naam: "Geannuleerd BV", dagen: 4, soort: "geannuleerd" }),
        rij({ tenantId: "b", naam: "Zonder Uren BV", dagen: 4, soort: "geenUren" }),
        rij({ tenantId: "c", naam: "Toekomst BV", dagen: -2 }),
        rij({ tenantId: "d", naam: "Gewerkt BV", dagen: 4 }),
      ],
      NU,
    );
    expect(uit.map((v) => v.naam)).toEqual(["Gewerkt BV"]);
  });

  it("een bedrijf zonder naam valt weg, een naam wordt opgeschoond, en niemand gewerkt geeft een lege lijst", () => {
    expect(groepeerVorigeOpdrachtgevers([rij({ tenantId: "a", naam: "   ", dagen: 2 })], NU)).toEqual([]);
    expect(groepeerVorigeOpdrachtgevers([rij({ tenantId: "a", naam: "  Hotel Oost ", dagen: 2 })], NU).map((v) => v.naam)).toEqual(["Hotel Oost"]);
    expect(groepeerVorigeOpdrachtgevers([], NU)).toEqual([]);
  });
});

describe("het feestdagenthema", () => {
  it("staat standaard aan; alleen het cookie `uit` zet het uit", () => {
    expect(feestthemaAan(undefined)).toBe(true);
    expect(feestthemaAan(null)).toBe(true);
    expect(feestthemaAan("aan")).toBe(true);
    expect(feestthemaAan("")).toBe(true);
    expect(feestthemaAan(FEESTTHEMA_UIT)).toBe(false);
    expect(FEESTTHEMA_UIT).toBe("uit");
  });

  it("de winterperiode loopt van 25 november tot en met 31 december (29 dec 2026: op 1 januari vanzelf weg), op de Amsterdamse dag", () => {
    expect(winterActief(new Date("2026-11-24T23:30:00+01:00"))).toBe(false);
    expect(winterActief(new Date("2026-11-25T00:30:00+01:00"))).toBe(true);
    expect(winterActief(new Date("2026-12-09T12:00:00+01:00"))).toBe(true);
    expect(winterActief(new Date("2026-12-31T23:30:00+01:00"))).toBe(true);
    // middernacht in Amsterdam is 23:00 UTC: dan is het al nieuwjaar
    expect(winterActief(new Date("2027-01-01T00:30:00+01:00"))).toBe(false);
    expect(winterActief(new Date("2026-12-31T23:30:00Z"))).toBe(false);
    expect(winterActief(new Date("2027-01-06T12:00:00+01:00"))).toBe(false);
    expect(winterActief(new Date("2026-07-01T12:00:00+02:00"))).toBe(false);
    // en volgend jaar vanzelf weer terug
    expect(winterActief(new Date("2027-11-25T09:00:00+01:00"))).toBe(true);
  });

  it("het icoon in het tabblad volgt de winterperiode: met muts in public/icon-winter.svg, zonder in public/icon.svg", () => {
    // een vast app/icon.svg wint van de instelling in de layout en zou de muts het hele jaar laten staan
    expect(existsSync(path.join(process.cwd(), "app/icon.svg"))).toBe(false);
    expect(lees("public/icon-winter.svg")).toContain("#DC2626");
    expect(lees("public/icon.svg")).not.toContain("#DC2626");
    expect(lees("public/icon.svg")).toContain("<svg");
    const layout = lees("app/layout.tsx");
    expect(layout).toContain('winterActief() ? "/icon-winter.svg" : "/icon.svg"');
    expect(layout).toContain("export async function generateMetadata()");
    expect(layout).not.toContain("export const metadata");
  });

  it("de layout leest de keuze, de shell toont de sneeuw alleen als hij aan staat, en de schakelaar staat alleen in de winter", () => {
    expect(lees("lib/theme/server.ts")).toContain("FEESTTHEMA_COOKIE");
    const layout = lees("app/dashboard/layout.tsx");
    expect(layout).toContain("const feestthema = await getFeestthemaAan();");
    expect(layout).toContain("feestthema={feestthema}");
    const shell = lees("components/app/FreelancerShell.tsx");
    expect(shell).toContain("{feestthema && <WinterSneeuw />}");
    expect(shell).toContain("feestthema = true,");
    const account = lees("app/dashboard/account/page.tsx");
    expect(account.indexOf("{winterActief() && (")).toBeGreaterThan(-1);
    expect(account.indexOf("{winterActief() && (")).toBeLessThan(account.indexOf("<FeestThemaRij"));
  });
});

describe("de pagina's Vorige opdrachtgevers en Mijn beoordelingen", () => {
  it("de lijst is een clientcomponent die lokaal filtert en eerst vijf toont; de pagina haalt de gegevens op de server", () => {
    const lijst = lees("components/app/VorigeOpdrachtgevers.tsx");
    expect(lijst.startsWith('"use client"')).toBe(true);
    expect(lijst).toContain("const EERST = 5;");
    expect(lijst).toMatch(/<label htmlFor=\{zoekId\}/);
    expect(lijst).not.toMatch(/from ["']@\/lib\/(prisma|worker\/vorige-opdrachtgevers)["']/);
    const pagina = lees("app/dashboard/account/opdrachtgevers/page.tsx");
    expect(pagina).toContain("vorigeOpdrachtgevers(principal.userId)");
    expect(pagina).toContain('timeZone: "Europe/Amsterdam"');
  });

  it("een beoordeling toont de datum met jaar, het bedrijf van de klus en een knop naar de klus; de uitleg is een uitklapblok", () => {
    const s = lees("app/dashboard/beoordelingen/page.tsx");
    expect(s).toContain('year: "numeric", timeZone: "Europe/Amsterdam"');
    expect(s).toContain("prisma.shift");
    expect(s).toContain("id: { in: klusIds }");
    expect(s).toContain("href={`/dashboard/klussen/${r.shiftId}`}");
    expect(s).toContain("{ex.bekijkKlus}");
    expect(s).toContain("<details");
    expect(s).toContain("{ex.hoeTitel}");
    // het bedrijf gaat voor de persoonsnaam van de beoordelaar; zonder klus blijft die naam staan
    expect(s).toContain("klus?.bedrijf.trim() || r.authorName");
  });
});
