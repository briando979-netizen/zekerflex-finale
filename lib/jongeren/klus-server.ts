import { prisma } from "@/lib/prisma";
import { featureEnabled } from "@/lib/flags";
import { isUitzendPartnerTenant } from "@/lib/uitzend/partners";
import { klusVerklaring } from "@/lib/jongeren/klus";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { weekdagVan } from "@/lib/jongeren/schoolkalender";
import { JONGEREN_VLAG } from "@/lib/jongeren/vlag";
import type { GeschiktVanaf } from "@/lib/jongeren/regels";

/**
 * Wat het paneel "Geschikt voor jongeren" op de kluspagina van het bedrijf nodig heeft (7 dec 2026); null = niet tonen
 * (de vlag jongeren-werk staat uit, of de klus bestaat niet). `loondienst`: alleen dan kan de klus open voor jongeren.
 */
export async function jongerenPaneelStand(shiftId: string): Promise<{ vanaf: GeschiktVanaf; loondienst: boolean; opZondag: boolean } | null> {
  if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) return null;
  const shift = await prisma.shift.findUnique({ where: { id: shiftId }, select: { startsAt: true, viaUitzendbureau: true, branch: { select: { tenantId: true } } } }).catch(() => null);
  if (!shift) return null;
  const loondienst = shift.viaUitzendbureau || (await isUitzendPartnerTenant(shift.branch.tenantId).catch(() => false));
  return { vanaf: (await klusVerklaring(shiftId)).vanaf, loondienst, opZondag: weekdagVan(amsterdamDayKey(shift.startsAt)) === 0 };
}
