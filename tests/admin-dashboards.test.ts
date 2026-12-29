import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Beheer → Dashboards bekijken (29 dec 2026): de lijst van dashboards, de voorbeeldgegevens en de kijkstand van /partner.
// vitest leest geen JSX (AGENTS.md): de regels zelf staan in pure bestanden, van de pagina wordt de broncode bekeken.

import { DASHBOARD_KAARTEN, VERVALLEN_BEDRIJFSDASHBOARDS } from "@/lib/admin/dashboards";
import { ADMIN_HUBS } from "@/lib/admin/nav";
import { DASHBOARDS } from "@/lib/medewerkers/rechten";
import { kijkKeuze } from "@/lib/sales-partners/kijkstand";
import { MODEL_C } from "@/lib/sales-partners/model";
import { PARTNER_TEKSTEN } from "@/lib/sales-partners/teksten";
import { voorbeeldOverzicht } from "@/lib/sales-partners/voorbeeld";

const APP = join(process.cwd(), "app");
describe("de lijst van dashboards", () => {
  it("elk adres bestaat als pagina", () => {
    for (const k of DASHBOARD_KAARTEN) expect(existsSync(join(APP, ...k.adres.split("/").filter(Boolean), "page.tsx")), k.adres).toBe(true);
  });

  it("elke omgeving met een eigen indeling en elk medewerkersdashboard staat erin", () => {
    const adressen = DASHBOARD_KAARTEN.map((k) => k.adres);
    const omgevingen = readdirSync(APP, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("(") && d.name !== "admin" && existsSync(join(APP, d.name, "layout.tsx")))
      .map((d) => `/${d.name}`);
    for (const omgeving of omgevingen) {
      // klantenservice opent binnen het beheer
      const gezocht = omgeving === "/klantenservice" ? "/admin/klantenservice-inbox" : omgeving;
      expect(adressen.some((a) => a === gezocht || a.startsWith(`${gezocht}/`)), omgeving).toBe(true);
    }
    for (const d of DASHBOARDS) expect(DASHBOARD_KAARTEN.map((k) => k.id), d.id).toContain(d.id);
  });

  it("de vervallen bedrijfsdashboards hebben geen pagina en geen knop", () => {
    expect(VERVALLEN_BEDRIJFSDASHBOARDS).toEqual(["Rijschool", "Horeca", "Website", "Webshop"]);
    for (const map of ["rijschool", "horeca", "website", "webshop"]) expect(existsSync(join(APP, "werkgever", map)), map).toBe(false);
  });

  it("de pagina staat in dezelfde hub als Medewerkers & rechten", () => {
    const hub = ADMIN_HUBS.find((h) => h.pages.some((p) => p.href === "/admin/dashboards"));
    expect(hub?.pages.map((p) => p.href)).toContain("/admin/medewerkers");
  });
});

describe("voorbeeldgegevens", () => {
  const v = voorbeeldOverzicht(new Date("2026-12-29T12:00:00+01:00"));

  it("heeft elke status en alleen verzonnen namen en adressen", () => {
    expect(new Set(v.rijen.map((r) => r.uitkomst.status))).toEqual(new Set(["geregistreerd", "aangemeld", "actief", "afgewezen"]));
    for (const { bedrijf } of v.rijen) {
      expect(bedrijf.bedrijfsnaam).toMatch(/^Voorbeeld /);
      expect(bedrijf.email).toMatch(/\.test$/);
    }
  });

  it("rekent met model C: alleen het bedrijf vanaf 8 uur levert de bonus op", () => {
    for (const { bedrijf, uitkomst } of v.rijen) {
      expect(bedrijf.model).toBe("C");
      expect(uitkomst.verdiendCents).toBe(uitkomst.minuten >= MODEL_C.naGewerkteUren * 60 ? MODEL_C.bonusCents : 0);
    }
    expect(v.kpi.verdiendCents).toBe(MODEL_C.bonusCents);
    expect(v.rijen.some((r) => r.uitkomst.status === "actief" && r.uitkomst.verdiendCents === 0)).toBe(true);
  });
});

describe("wie ziet wat op /partner", () => {
  const basis = { ingelogd: "a", beheerder: false, verkoper: false, gevraagd: undefined, verkopers: ["v1"] };

  it("een ander dan de beheerder kan nooit meekijken", () => {
    expect(kijkKeuze({ ...basis, gevraagd: "v1" })).toEqual({ soort: "geen" });
    expect(kijkKeuze({ ...basis, verkoper: true, gevraagd: "v1" })).toEqual({ soort: "eigen" });
    expect(kijkKeuze({ ...basis, ingelogd: null, beheerder: true })).toEqual({ soort: "geen" });
  });

  it("de beheerder krijgt het voorbeeld, een echte verkoper alleen als die bestaat", () => {
    const baas = { ...basis, beheerder: true };
    expect(kijkKeuze(baas)).toEqual({ soort: "voorbeeld" });
    expect(kijkKeuze({ ...baas, gevraagd: "v1" })).toEqual({ soort: "verkoper", id: "v1" });
    expect(kijkKeuze({ ...baas, gevraagd: "onbekend" })).toEqual({ soort: "voorbeeld" });
  });
});

describe("de kijkstand op de pagina's", () => {
  const partner = readFileSync(join(APP, "partner", "page.tsx"), "utf8").replace(/\r\n/g, "\n");

  it("de balk, de keuzelijst en de uitgeschakelde knoppen hangen allemaal aan het meekijken", () => {
    expect(partner).toContain('const kijken = keuze.soort !== "eigen";');
    expect(partner).toContain("{kijken && (");
    expect(partner).toContain("<BedrijfRegistreren texts={tx.formulier} />\n        )}");
    expect(partner).toContain('{u.status === "geregistreerd" && !kijken && (\n                        <UitnodigKnop');
    expect(partner).toContain("<fieldset disabled");
    expect(partner).toContain('action={kijken ? "/api/admin/sales-partners/export" : "/api/partner/export"}');
    for (const taal of ["nl", "en"] as const) {
      const k = PARTNER_TEKSTEN[taal].kijk;
      expect(k.balkVerkoper).toContain("{naam}");
      expect(k.registrerenUit.length).toBeGreaterThan(10);
      expect(k.uitnodigenUit.length).toBeGreaterThan(3);
    }
  });

  it("alleen een echte verkoper bekijken komt in het auditspoor, zonder naam", () => {
    expect(partner).toContain("if (bekeken) {\n    await recordAudit({");
    expect(partner).toContain('summary: "Beheerder bekeek het partnerdashboard van een verkoper (alleen-lezen)",');
    expect(partner).toContain('hasRole(principal, "PLATFORM_ADMIN")');
  });

  it("de beheerpagina is strikt voor platformbeheerders", () => {
    const pagina = readFileSync(join(APP, "admin", "dashboards", "page.tsx"), "utf8");
    expect(pagina).toContain('!hasRole(principal, "PLATFORM_ADMIN")');
    expect(pagina).not.toContain("window.alert");
  });
});
