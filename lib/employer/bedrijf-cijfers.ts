import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { CounterOffer } from "@/lib/offers/store";
import { isTestklus } from "@/lib/shifts/testklus";
import { isEigenTestKlus, type EigenTest } from "@/lib/admin/eigen-test-kern";
import {
  GEEN_CIJFERS,
  gemiddeldeBetaalDagen,
  gemiddeldeReactieDagen,
  jaarTerug,
  keuzePercentage,
  type BedrijfCijfers,
  type CijferFactuur,
  type CijferKlus,
} from "@/lib/employer/bedrijf-cijfers-kern";

// ---------------------------------------------------------------------------
// Gemeten cijfers over één bedrijf voor het blok "Over {bedrijf}" op de kluspagina van de werker (9 dec 2026). De rekenregels en de
// eerlijkheidsregel (minstens 3 metingen, anders geen cijfer) staan in lib/employer/bedrijf-cijfers-kern.ts. Hier alleen het
// ophalen, strikt voor dit ene bedrijf:
//   - klussen   : twee gebundelde queries op de klussen en facturen van dit bedrijf, nooit van het hele platform;
//   - reacties  : de lijst van lib/offers/store.ts (KV) die de pagina al laadt, gefilterd op de klussen van dit bedrijf (zie
//                 AGENTS.md: die lijst bevat álle bedrijven). Geen extra KV-aanroep;
//   - testklussen: klussen van een testbedrijf of een testklus tellen niet mee, met dezelfde regel als de rest van het platform
//                 (isTestklus, lib/shifts/testklus.ts; zonderTestklussen() in lib/shifts/testklus-db.ts zoekt dezelfde klussen
//                 platformbreed op, hier is het goedkoper om alleen de klussen van dit bedrijf te toetsen).
// Elke bron vangt zijn eigen fout af: bij een storing geeft die bron null en blijft de oude, algemene zin staan.
// ---------------------------------------------------------------------------

export interface BedrijfCijfersInvoer {
  tenantId: string;
  /** naam van het bedrijf (een bedrijf dat "Test …" heet, telt als testbedrijf) */
  bedrijf: string;
  /** de reactielijst van de pagina (listCounterOffers): al opgehaald of nog onderweg */
  offers: Promise<readonly CounterOffer[]> | readonly CounterOffer[];
  eigenTest: EigenTest | null;
  nu?: Date;
}

export async function bedrijfCijfers(inv: BedrijfCijfersInvoer): Promise<BedrijfCijfers> {
  try {
    const nu = inv.nu ?? new Date();
    const sinds = jaarTerug(nu);
    const echt = (titel: string, createdAt: Date) =>
      !isTestklus({ title: titel, bedrijf: inv.bedrijf, eigenTest: isEigenTestKlus(inv.eigenTest, { tenantId: inv.tenantId, createdAt }) });

    const [klussen, facturen, reacties] = await Promise.all([laadKlussen(inv.tenantId, sinds, echt), laadFacturen(inv.tenantId, sinds, echt), laadReacties(inv.offers, inv.tenantId)]);

    return {
      reageertDagen: klussen && reacties ? gemiddeldeReactieDagen(reacties, new Set(klussen.map((k) => k.id)), sinds) : null,
      kiestProcent: klussen ? keuzePercentage(klussen, nu, sinds) : null,
      betaaltDagen: facturen ? gemiddeldeBetaalDagen(facturen, sinds) : null,
    };
  } catch (err) {
    logger.warn("bedrijfscijfers: berekenen mislukt", { tenantId: inv.tenantId, error: err instanceof Error ? err.message : String(err) });
    return GEEN_CIJFERS;
  }
}

/** Alle klussen van dit bedrijf vanaf `sinds` (ook komende: reacties op een komende klus tellen mee voor de antwoordtijd). */
async function laadKlussen(tenantId: string, sinds: Date, echt: (titel: string, createdAt: Date) => boolean): Promise<CijferKlus[] | null> {
  try {
    const rows = await prisma.shift.findMany({
      where: { branch: { tenantId }, startsAt: { gte: sinds }, status: { not: "DRAFT" } },
      select: { id: true, title: true, createdAt: true, startsAt: true, status: true, _count: { select: { assignments: true } } },
      orderBy: { startsAt: "desc" },
      take: 2000,
    });
    return rows.filter((r) => echt(r.title, r.createdAt)).map((r) => ({ id: r.id, startsAt: r.startsAt, status: r.status, toegewezen: r._count.assignments }));
  } catch (err) {
    logger.warn("bedrijfscijfers: klussen ophalen mislukt", { tenantId, error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

/**
 * Betaalde facturen die het bedrijf zelf moet betalen: de factuur voor de gewerkte uren, de platformkosten en de uitzendfactuur.
 * Niet de boetefacturen (andere procedure) en niet de domeinfacturen (die zijn bij het afrekenen al betaald). Een factuur van € 0
 * is bij het uitgeven al "betaald" en zegt niets over betalen.
 */
async function laadFacturen(tenantId: string, sinds: Date, echt: (titel: string, createdAt: Date) => boolean): Promise<CijferFactuur[] | null> {
  try {
    const rows = await prisma.invoice.findMany({
      where: {
        recipientTenantId: tenantId,
        type: { in: ["SELF_BILL_FREELANCER", "PLATFORM_FEE", "UITZEND_FEE"] },
        status: "PAID",
        totalCents: { gt: 0 },
        issuedAt: { not: null },
        paidAt: { gte: sinds },
      },
      select: {
        issuedAt: true,
        paidAt: true,
        timesheet: { select: { assignment: { select: { shift: { select: { title: true, createdAt: true } } } } } },
      },
      orderBy: { paidAt: "desc" },
      take: 2000,
    });
    return rows
      .filter((r) => {
        // een factuur zonder klus erachter wordt op het bedrijf beoordeeld (een testbedrijf telt nooit mee)
        const klus = r.timesheet?.assignment.shift;
        return klus ? echt(klus.title, klus.createdAt) : echt("", r.issuedAt ?? new Date(0));
      })
      .map((r) => ({ issuedAt: r.issuedAt, paidAt: r.paidAt }));
  } catch (err) {
    logger.warn("bedrijfscijfers: facturen ophalen mislukt", { tenantId, error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

async function laadReacties(offers: BedrijfCijfersInvoer["offers"], tenantId: string): Promise<readonly CounterOffer[] | null> {
  try {
    return await offers;
  } catch (err) {
    logger.warn("bedrijfscijfers: reacties lezen mislukt", { tenantId, error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}
