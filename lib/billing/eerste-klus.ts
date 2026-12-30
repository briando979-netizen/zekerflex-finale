import { featureEnabled } from "@/lib/flags";
import { isLeadBedrijf } from "@/lib/sales-partners/store";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

// ---------------------------------------------------------------------------
// "Eerste klus gratis" (30 dec 2026, eigenaar: "stop met de gratis maand, alleen de eerste klus gratis"). In plaats van de
// eerste 30 dagen zonder platformkosten (lib/billing/partnerdeal-vrij.ts, nu standaard uit) is voortaan alleen de allereerste
// klus van een bedrijf zonder platformkosten: alle uren van alle werkers op die ene klus. Vanaf de tweede klus gelden de
// gewone € 3,50/uur. De eerste klus is de klus (Shift) met de oudste createdAt van het bedrijf (over al zijn vestigingen).
// Een lead-bedrijf van een verkoper (€ 30 per lead) krijgt deze korting niet, net als bij de oude gratis maand. Een storing
// valt stil terug op "niet gratis" (gewone platformkosten): een goedkeuring of het plaatsformulier hangt er nooit op.
//   - approve.ts (lib/timesheets/approve.ts): is de dienst van deze klus de eerste klus? dan € 0 platformkosten.
//   - de klusdetailpagina (lib/dashboard/employer-shift.ts): toont € 0 voor de eerste klus.
//   - het plaatsformulier (app/werkgever/diensten/nieuw): toont € 0 als het bedrijf nog geen klus heeft (deze wordt de eerste).
// ---------------------------------------------------------------------------

/** De vlag (lib/flags) voor "eerste klus gratis"; standaard aan. Uit = elk bedrijf betaalt vanaf de eerste klus platformkosten. */
export const EERSTE_KLUS_GRATIS_VLAG = "eerste-klus-gratis";

/** Op de factuurregel van een € 0-factuur bij de eerste klus. */
export const EERSTE_KLUS_FEE_REDEN = "eerste klus: deze eerste klus zonder platformkosten";

/** Staat de regeling aan voor dit bedrijf? (vlag aan én geen lead van een verkoper). Faalt stil naar false. */
async function regelingAan(tenantId: string): Promise<boolean> {
  const vlag = await featureEnabled(EERSTE_KLUS_GRATIS_VLAG).catch(() => false);
  if (!vlag) return false;
  return !(await isLeadBedrijf(tenantId).catch(() => false));
}

/** De klus (Shift) met de oudste createdAt van dit bedrijf, of null. */
async function eersteKlusId(tenantId: string): Promise<string | null> {
  const eerste = await prisma.shift.findFirst({
    where: { branch: { tenantId } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  return eerste?.id ?? null;
}

/**
 * Is deze klus (shift) de allereerste klus van het bedrijf? Voor het goedkeuren van uren (approve.ts) en de klusdetailpagina.
 * Een storing of een ontbrekende klus: false (gewone platformkosten).
 */
export async function eersteKlusZonderFee(tenantId: string, shiftId: string): Promise<boolean> {
  try {
    if (!shiftId || !(await regelingAan(tenantId))) return false;
    return (await eersteKlusId(tenantId)) === shiftId;
  } catch (err) {
    logger.warn("eerste klus gratis: niet te bepalen, gewone platformkosten", { tenantId, error: (err as Error).message });
    return false;
  }
}

/**
 * Zou een nieuw te plaatsen klus gratis zijn? Voor het plaatsformulier: ja zolang het bedrijf nog geen enkele klus heeft
 * (de nieuwe wordt dan de eerste). Een storing: false (het formulier toont dan de gewone prijs en belooft niets).
 */
export async function nieuweKlusZonderFee(tenantId: string): Promise<boolean> {
  try {
    if (!(await regelingAan(tenantId))) return false;
    return (await prisma.shift.count({ where: { branch: { tenantId } } })) === 0;
  } catch (err) {
    logger.warn("eerste klus gratis: aantal klussen niet te lezen, gewone platformkosten", { tenantId, error: (err as Error).message });
    return false;
  }
}
