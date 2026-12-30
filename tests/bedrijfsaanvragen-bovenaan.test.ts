import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
vi.mock("@/lib/prisma", () => ({ prisma: { salesLead: { findMany: (...a: unknown[]) => findMany(...a) } } }));

import { belLink, bedrijfsaanvragenLijst, statusTekst, wachtOpAntwoord } from "@/lib/sales/bedrijfsaanvragen";

// 30 dec 2026: de push zei "het nummer staat in Beheer → Sales", maar de lijst daar toonde 200 leads op status; de honderden
// leads van de zoekmotor kwamen eerst en de enige echte aanvraag stond er nooit tussen. Nu een eigen blok bovenaan.
describe("aanvragen van bedrijven bovenaan Beheer → Sales", () => {
  it("haalt alleen de eigen aanvragen op, nieuwste eerst, los van de grens van 200", async () => {
    const nu = Date.parse("2026-12-30T12:00:00+01:00");
    findMany.mockResolvedValueOnce([
      {
        id: "l1",
        companyName: "Testbedrijf BV",
        contactName: "Test Persoon",
        contactPhone: "+31 20 123 4567",
        contactEmail: "test@bedrijf.test",
        city: null,
        status: "SENT",
        notes: "4 mensen",
        createdAt: new Date("2026-12-24T14:25:00+01:00"),
      },
    ]);
    const lijst = await bedrijfsaanvragenLijst(nu);
    const vraag = findMany.mock.calls[0]?.[0] as { where: { source: { in: string[] }; status?: unknown }; orderBy: unknown };
    expect(vraag.where.source.in).toEqual(["klus-aanvraag", "demo-request"]);
    expect(vraag.where.status).toBeUndefined();
    expect(vraag.orderBy).toEqual({ createdAt: "desc" });
    expect(lijst?.[0]).toMatchObject({ bedrijf: "Testbedrijf BV", telefoon: "+31 20 123 4567", status: "SENT" });
  });

  it("geeft null als de database niet antwoordt, geen lege lijst", async () => {
    findMany.mockRejectedValueOnce(new Error("weg"));
    expect(await bedrijfsaanvragenLijst()).toBeNull();
  });

  it("maakt van een nummer een link om te bellen", () => {
    expect(belLink("+31 20 123 4567")).toBe("tel:+31201234567");
    expect(belLink("06-12345678")).toBe("tel:0612345678");
    expect(belLink("")).toBeNull();
    expect(belLink(null)).toBeNull();
    expect(belLink("geen")).toBeNull();
  });

  it("zegt in gewone taal waar de aanvraag staat", () => {
    expect(statusTekst("NEW")).toBe("Nog niet beantwoord");
    expect(statusTekst("SENT")).toBe("Gemaild, nog geen antwoord");
    expect(statusTekst("constructor")).toBe("constructor");
    expect(wachtOpAntwoord("NEW")).toBe(true);
    expect(wachtOpAntwoord("SENT")).toBe(false);
  });

  it("staat bovenaan de pagina, vóór de cijfers", () => {
    const pagina = readFileSync("app/admin/sales/page.tsx", "utf8");
    const blok = pagina.indexOf("<Aanvragen aanvragen={aanvragen} />");
    expect(blok).toBeGreaterThan(-1);
    expect(blok).toBeLessThan(pagina.indexOf("<KpiStrip"));
    expect(pagina).toContain("bedrijfsaanvragenLijst()");
  });
});
