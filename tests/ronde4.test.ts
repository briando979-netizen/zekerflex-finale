import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BASIS_LOCALES } from "@/lib/i18n/config";
import { FREELANCER_DICTS } from "@/lib/i18n/freelancer";
import { detectSeries, extraDagen } from "@/lib/shifts/series";

// Ronde 4 (9 dec 2026): "+N dagen" telt de EXTRA dagen, de rij "hoge kans", ook op deze dagen, vaardigheden, de tariefuitleg
// bij freelance, zoeken op Mijn klussen en Uren, en "bedrijf als favoriet" in het ⋯-menu. De teksten zelf: tests/ronde3.test.ts.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

describe("+N dagen op de kluskaart", () => {
  it("N = het aantal extra dagen (totaal − 1); één dag of geen reeks: geen label", () => {
    expect(extraDagen(null)).toBe(0);
    expect(extraDagen(undefined)).toBe(0);
    expect(extraDagen({ total: 1 })).toBe(0);
    expect(extraDagen({ total: 2 })).toBe(1);
    expect(extraDagen({ total: 5 })).toBe(4);
  });

  it("een reeks van twee dagen geeft '+1 dag', niet '+2 dagen'", () => {
    const basis = { title: "Bediening", branchId: "b1", positions: 1, taken: 0 };
    const reeks = detectSeries([
      { ...basis, id: "a", startsAt: new Date("2026-12-10T08:00:00Z") },
      { ...basis, id: "b", startsAt: new Date("2026-12-11T08:00:00Z") },
    ]);
    const s = reeks.get("a");
    expect(s?.total).toBe(2);
    expect(FREELANCER_DICTS.nl.card.plusDays(extraDagen(s))).toBe("+1 dag");
    expect(FREELANCER_DICTS.en.card.plusDays(extraDagen(s))).toBe("+1 day");
  });

  it("enkelvoud en meervoud in elke taal", () => {
    for (const taal of BASIS_LOCALES) {
      const p = FREELANCER_DICTS[taal].card.plusDays;
      expect(p(1), taal).toContain("+1");
      expect(p(3), taal).toContain("+3");
    }
    expect(FREELANCER_DICTS.nl.card.plusDays(3)).toBe("+3 dagen");
    expect(FREELANCER_DICTS.pl.card.plusDays(1)).toBe("+1 dzień");
    expect(FREELANCER_DICTS.ro.card.plusDays(1)).toBe("+1 zi");
    expect(FREELANCER_DICTS.ro.card.plusDays(20)).toBe("+20 de zile");
  });

  it("de kaart gebruikt extraDagen, niet het totaal", () => {
    const kaart = lees("components/app/ShiftCard.tsx");
    expect(kaart).toContain("extraDagen(shift.series) > 0 && <KlusChip>{c.plusDays(extraDagen(shift.series))}</KlusChip>");
    expect(kaart).not.toContain("c.plusDays(shift.series.total)");
  });
});

describe("klus-pagina", () => {
  const pagina = lees("app/dashboard/klussen/[shiftId]/page.tsx");

  it("ook op deze dagen, de vaardigheden (alleen als gevuld) en meer/minder bij de bedrijfstekst", () => {
    expect(pagina).toContain("{s.seriesDays.length > 1 && (");
    expect(pagina).toContain("{s.vaardigheden.length > 0 && (");
    expect(pagina).toContain("<UitklapTekst tekst={orgExtra.about}");
    const detail = lees("lib/dashboard/marketplace.ts");
    expect(detail).toContain("vaardigheden: true,");
    expect(detail).toContain("gereageerd: gereageerdOp.has(r.id),");
  });

  it("de tariefuitleg alleen bij freelance buiten de loonstrook; de bestaande uitleg bij uitzend blijft", () => {
    expect(pagina).toContain("{!agencyTerms && !isPayroll && <TariefInfoFreelance");
    expect(pagina).toContain("<UurloonInfo opbouw={uurloonOpbouw(");
  });

  it("de annuleerregel zegt dat het om kosteloos annuleren gaat", () => {
    expect(FREELANCER_DICTS.nl.detail.cancelUntil("vr 11 dec. 09:00")).toBe("Kosteloos annuleren kan tot: vr 11 dec. 09:00");
    expect(FREELANCER_DICTS.en.detail.cancelUntil("x")).toContain("free of charge");
    expect(FREELANCER_DICTS.nl.detail.cancelPassed("x")).toContain("Kosteloos");
  });

  it("bedrijf als favoriet in het ⋯-menu, met dezelfde volgactie als het hartje", () => {
    expect(pagina).toContain("favoriet={{ tenantId: s.clientTenantId, volgt: followsClient,");
    const menu = lees("components/app/ShiftMenu.tsx");
    expect(menu).toContain("useVolgen(");
    const knop = lees("components/app/FollowEmployerButton.tsx");
    expect(knop).toContain("export function useVolgen(");
    expect(knop).toContain('"/api/me/volgen"');
  });
});

describe("Ontdekken, Mijn klussen en Uren", () => {
  it("de rij 'hoge kans' alleen zonder zoekterm of filter, en geen tipkaart", () => {
    const view = lees("components/app/MarketplaceView.tsx");
    expect(view).toContain("{favorietRij && zoalsBegin && favorieten.length > 0 && (");
    expect(view).toContain(".filter((s) => s.favorietBijBedrijf && !s.busy && !s.testklus)");
    expect(view).not.toContain("TipBedrijfKaart");
  });

  it("zoeken op titel, bedrijf of plaats", () => {
    const mijn = lees("components/app/MyKlussenView.tsx");
    expect(mijn).toContain("`${it.shift.title} ${it.shift.company} ${it.shift.city}`.toLowerCase().includes(zoekterm)");
    const uren = lees("app/dashboard/uren/page.tsx");
    expect(uren).toContain('<form method="get" role="search"');
    expect(uren).toContain("`${i.shift.title} ${i.shift.company} ${i.shift.city}`.toLowerCase().includes(term)");
  });
});
