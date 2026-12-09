import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { algemeneInfoRegels } from "@/lib/werkgever/algemene-info";
import { GEEN_CIJFERS, MIN_METINGEN } from "@/lib/employer/bedrijf-cijfers-kern";
import { KLUS_EXTRA_TEKSTEN, vulGetal, vulIn } from "@/lib/i18n/klus-extra";
import { nl } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";

// "Algemene info" op de beoordelingen van het eigen bedrijf (app/werkgever/reviews/page.tsx, 9 dec 2026): precies wat werkers bij een
// klus van dit bedrijf zien onder "Over {bedrijf}", met dezelfde cijfers (lib/employer/bedrijf-cijfers.ts) en dezelfde zinnen
// (lib/i18n/klus-extra.ts). Geen cijfer = een neutrale regel, nooit een verzonnen termijn.

type Opties = Parameters<typeof algemeneInfoRegels>[1];
const opties = (o: Partial<Opties> = {}): Opties => ({ taal: "nl", uitzendPartner: false, geenBetaaltermijn: nl.reviews.infoPayNoData, ...o });

describe("Algemene info op de beoordelingen", () => {
  it("toont precies de zinnen die werkers bij een klus zien, in dezelfde volgorde", () => {
    const r = algemeneInfoRegels({ reageertDagen: 2, kiestProcent: 67, betaaltDagen: 20 }, opties());
    expect(r).toEqual([
      { icoon: "🙂", tekst: "Kiest bij 67% van de geplaatste klussen iemand uit" },
      { icoon: "🐖", tekst: "Betaalt facturen gemiddeld binnen 20 dagen" },
    ]);
    expect(r[1]?.tekst).toBe(vulGetal("nl", KLUS_EXTRA_TEKSTEN.nl.cijfers.betaalt, 20));
    expect(algemeneInfoRegels({ ...GEEN_CIJFERS, betaaltDagen: 1 }, opties())[0]?.tekst).toBe("Betaalt facturen gemiddeld binnen 1 dag");
    expect(algemeneInfoRegels({ ...GEEN_CIJFERS, betaaltDagen: 5 }, opties({ taal: "en" }))[0]?.tekst).toBe("Pays invoices within 5 days on average");
  });

  it("zonder cijfer een neutrale regel voor de betaaltermijn, nooit een getal; kiezen valt dan weg", () => {
    const r = algemeneInfoRegels(GEEN_CIJFERS, opties());
    expect(r).toEqual([{ icoon: "🐖", tekst: vulIn(nl.reviews.infoPayNoData, { n: MIN_METINGEN }), leeg: true }]);
    expect(r[0]?.tekst).toContain(`${MIN_METINGEN} betaalde facturen`);
    expect(r[0]?.tekst).not.toContain("{n}");
  });

  it("een uitzendpartner krijgt geen betaalregel: bij zijn klussen ziet de werker die niet (loon via het bureau)", () => {
    expect(algemeneInfoRegels({ reageertDagen: null, kiestProcent: 50, betaaltDagen: 9 }, opties({ uitzendPartner: true }))).toEqual([
      { icoon: "🙂", tekst: "Kiest bij 50% van de geplaatste klussen iemand uit" },
    ]);
    expect(algemeneInfoRegels(GEEN_CIJFERS, opties({ uitzendPartner: true }))).toEqual([]);
  });

  it("de antwoordtijd staat er niet: die vraagt de reactielijst van het hele platform", () => {
    expect(algemeneInfoRegels({ reageertDagen: 2, kiestProcent: null, betaaltDagen: null }, opties()).map((r) => r.icoon)).toEqual(["🐖"]);
  });

  it("de teksten staan in het Nederlands en het Engels, met dezelfde plaatshouders", () => {
    for (const d of [nl, en]) {
      expect(d.reviews.infoTitle.trim()).not.toBe("");
      expect(d.reviews.infoSubtitle).toContain("{bedrijf}");
      expect(d.reviews.infoPayNoData).toContain("{n}");
    }
  });

  it("de pagina rekent met bedrijfCijfers, zonder de reactielijst uit KV", () => {
    const p = readFileSync(path.join(process.cwd(), "app/werkgever/reviews/page.tsx"), "utf8");
    expect(p).toContain('bedrijfCijfers({ tenantId, bedrijf: tenant?.name ?? "", offers: [], eigenTest })');
    expect(p).not.toContain("listCounterOffers");
    expect(p).toContain("algemeneInfoRegels(info.cijfers");
  });
});
