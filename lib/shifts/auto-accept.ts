import { kvDelete, kvGet, kvSet } from "@/lib/storage/kv";

// ---------------------------------------------------------------------------
// "Favorieten automatisch accepteren" per klus (20 nov 2026, naar YoungOnes): zet het bedrijf dit vinkje bij het
// plaatsen, dan staat een favoriete werker die reageert tegen het geplaatste tarief meteen ingepland
// (lib/pools/vaste-schil.ts). Geen migratie: één KV-rij per klus, "klus-autoaccept:<shiftId>" = { aan: true }.
// Sinds 9 dec 2026 kan het bedrijf bij het bewerken ook één groep kiezen ({ aan: true, poolId }): dan gaan alleen de leden van
// die groep vanzelf. Een oude rij zonder poolId = alle favorieten, zoals altijd.
// Geen gegeven van een persoon, dus niet in ERASABLE_KV_PREFIXES.
// ---------------------------------------------------------------------------

export const klusAutoAcceptSleutel = (shiftId: string) => `klus-autoaccept:${shiftId}`;

export interface KlusAutoAcceptInstelling {
  aan: boolean;
  /** null = alle favorieten van het bedrijf; anders alleen de leden van deze groep (FavoritePool) */
  poolId: string | null;
}

export async function zetKlusAutoAccept(shiftId: string, aan: boolean, poolId: string | null = null): Promise<void> {
  if (aan) await kvSet(klusAutoAcceptSleutel(shiftId), { aan: true, sinds: new Date().toISOString(), ...(poolId ? { poolId } : {}) });
  else await kvDelete(klusAutoAcceptSleutel(shiftId));
}

export async function klusAutoAcceptInstelling(shiftId: string): Promise<KlusAutoAcceptInstelling> {
  const rij = await kvGet<{ aan?: unknown; poolId?: unknown }>(klusAutoAcceptSleutel(shiftId)).catch(() => null);
  const aan = Boolean(rij && rij.aan === true);
  return { aan, poolId: aan && typeof rij?.poolId === "string" && rij.poolId ? rij.poolId : null };
}

export async function klusAutoAccept(shiftId: string): Promise<boolean> {
  return (await klusAutoAcceptInstelling(shiftId)).aan;
}
