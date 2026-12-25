import { prisma } from "@/lib/prisma";
import { AL_ONTVANGEN_DAGEN, sleutelsVanLog } from "@/lib/newsletter/al-ontvangen";

/** Wie de afgelopen dagen een nieuwsbrief met een van deze onderwerpen afgeleverd kreeg (sleutels van ontvangenSleutel).
 *  Leest alleen adres en onderwerp uit het mail-log ("mail-sent:", lib/mail/store.ts), niet de hele mail. */
export async function alOntvangen(onderwerpen: readonly string[], nu: Date = new Date()): Promise<Set<string>> {
  const gezocht = new Set(onderwerpen.map((o) => o.trim()));
  if (gezocht.size === 0) return new Set();
  const vanaf = new Date(nu.getTime() - AL_ONTVANGEN_DAGEN * 24 * 60 * 60 * 1000).toISOString();
  const rijen = await prisma.$queryRaw<{ naar: unknown; onderwerp: string | null }[]>`
    SELECT value->'to' AS naar, value->>'subject' AS onderwerp
    FROM "KeyValueStore"
    WHERE key LIKE 'mail-sent:%'
      AND value->>'kind' = 'nieuwsbrief'
      AND value->>'delivered' = 'true'
      AND value->>'at' >= ${vanaf}`;
  const uit = new Set<string>();
  for (const rij of rijen) {
    if (!rij.onderwerp || !gezocht.has(rij.onderwerp.trim())) continue;
    for (const s of sleutelsVanLog(rij)) uit.add(s);
  }
  return uit;
}
