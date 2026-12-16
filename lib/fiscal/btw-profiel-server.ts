import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { btwPlaatshouderKvk, btwProfielExtra, isPlaatshouderKvk } from "@/lib/fiscal/btw-profiel";

// De kant met de database van lib/fiscal/btw-profiel.ts, voor PUT /api/me/fiscal. Een storing mag het opslaan nooit tegenhouden.

/**
 * Hoort dit (geldige) btw-nummer al bij een ander account? Alleen als wij het nummer op dit profiel zouden zetten (een profiel
 * zonder echt KVK-nummer, zoals de onboarding in lib/onboarding/verify.ts); bij een storing: nee.
 */
export async function btwBijAnderAccount(userId: string, vatNumber: string): Promise<boolean> {
  try {
    const eigen = await prisma.freelancerProfile.findUnique({ where: { userId }, select: { kvkNumber: true } });
    if (!eigen || !isPlaatshouderKvk(eigen.kvkNumber)) return false;
    const anders = await prisma.freelancerProfile.findFirst({
      where: { userId: { not: userId }, OR: [{ vatNumber }, { kvkNumber: btwPlaatshouderKvk(vatNumber) }] },
      select: { id: true },
    });
    return Boolean(anders);
  } catch (err) {
    logger.warn("btw-nummer controleren bij andere accounts mislukt", { error: (err as Error).message });
    return false;
  }
}

/**
 * Zet het btw-nummer, het land en de plaatshouder-KVK op het profiel (btwProfielExtra), na het opslaan van de fiscale
 * gegevens. Doet niets zonder profiel of als er niets extra's te zetten is; gooit bij een databasefout (de route vangt dat op).
 */
export async function btwNaarProfiel(userId: string, f: { vatNumber: string | null; vatValid: boolean }): Promise<void> {
  const profiel = await prisma.freelancerProfile.findUnique({ where: { userId }, select: { kvkNumber: true } });
  if (!profiel) return;
  const extra = btwProfielExtra(profiel.kvkNumber, f);
  if (!extra) return;
  await prisma.freelancerProfile.update({ where: { userId }, data: { vatValid: f.vatValid, vatNumber: extra.vatNumber, country: extra.country, kvkNumber: extra.kvkNumber } });
}
