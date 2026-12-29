import { featureEnabled } from "@/lib/flags";
import { EERSTE_MAAND_GRATIS_VLAG, gratisMaandVoor } from "@/lib/billing/partnerdeal-vrij";
import { isLeadBedrijf } from "@/lib/sales-partners/store";
import type { GratisMaandStand } from "@/lib/billing/gratis-maand";

// ---------------------------------------------------------------------------
// De gratis-eerste-maand-stand van één bedrijf voor de weergave (29 dec 2026). Eén bron voor het plaatsformulier
// (app/werkgever/diensten/nieuw) én de klusdetailpagina (lib/dashboard/employer-shift.ts), zodat die twee schermen niet
// meer uit elkaar lopen: het klusdetailscherm toonde de volle € 3,50/uur terwijl in de gratis maand € 0 wordt gefactureerd
// (approve.ts), waardoor de ene klus "gratis" en de andere "kost geld" leek. De regel is dezelfde als op /klus-plaatsen:
// de vlag eerste-maand-gratis aan én geen lead-bedrijf van een verkoper (dat krijgt geen gratis maand). Een storing valt
// stil terug op de gewone prijs (null), zodat er nooit iets gratis wordt beloofd dat niet klopt.
// ---------------------------------------------------------------------------

/** start = begint bij de eerste goedgekeurde dienst · actief = loopt, met de laatste gratis dag · null = geen gratis maand. */
export async function gratisStandVoorBedrijf(tenantId: string, nu: Date = new Date()): Promise<GratisMaandStand> {
  const vlag = (await featureEnabled(EERSTE_MAAND_GRATIS_VLAG).catch(() => false)) && !(await isLeadBedrijf(tenantId).catch(() => false));
  return gratisMaandVoor(tenantId, vlag, nu);
}
