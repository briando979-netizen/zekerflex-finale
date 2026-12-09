import { kvGet, kvGetMany, kvSet } from "@/lib/storage/kv";
import { PUSH_SOORTEN, schoonVoorkeuren, soortAan, type PushSoort, type PushSoortOfAltijd, type PushVoorkeuren } from "@/lib/notifications/push-soort";

// ---------------------------------------------------------------------------
// De pushvoorkeuren per soort van een werker (9 dec 2026, ronde 2), in de KV onder "push-voorkeur:<userId>" (in
// ERASABLE_KV_PREFIXES). Alleen wat hij uit zette telt; een soort die er niet in staat, staat aan. Geen migratie.
// Fail-open: lukt het lezen niet, dan gaat de melding gewoon (liever een melding te veel dan een klus of uitbetaling missen).
// ---------------------------------------------------------------------------

const sleutel = (userId: string) => `push-voorkeur:${userId}`;

/** De voorkeuren van één werker, voor het accountscherm; alles aan als er niets staat. */
export async function leesPushVoorkeuren(userId: string): Promise<Record<PushSoort, boolean>> {
  const opgeslagen = schoonVoorkeuren(await kvGet<unknown>(sleutel(userId)));
  return Object.fromEntries(PUSH_SOORTEN.map((s) => [s, opgeslagen[s] !== false])) as Record<PushSoort, boolean>;
}

/** Alleen de meegestuurde soorten veranderen (onbekende sleutels vallen weg); de rest blijft zoals hij was. Geeft de nieuwe stand. */
export async function zetPushVoorkeuren(userId: string, wijziging: unknown): Promise<Record<PushSoort, boolean>> {
  const nu = schoonVoorkeuren(await kvGet<unknown>(sleutel(userId)));
  const samen: PushVoorkeuren = { ...nu, ...schoonVoorkeuren(wijziging) };
  await kvSet(sleutel(userId), { ...samen, at: new Date().toISOString() });
  return Object.fromEntries(PUSH_SOORTEN.map((s) => [s, samen[s] !== false])) as Record<PushSoort, boolean>;
}

/**
 * Wie van deze werkers deze soort uit zette (die krijgen hem niet). "altijd" of een storing: niemand (fail-open).
 */
export async function pushUitgezetVoor(userIds: readonly string[], soort: PushSoortOfAltijd): Promise<Set<string>> {
  const uit = new Set<string>();
  if (soort === "altijd" || !userIds.length) return uit;
  try {
    const rijen = await kvGetMany<unknown>([...new Set(userIds)].map(sleutel));
    for (const id of userIds) {
      const v = rijen.get(sleutel(id));
      if (v !== undefined && !soortAan(schoonVoorkeuren(v), soort)) uit.add(id);
    }
  } catch {
    return new Set();
  }
  return uit;
}
