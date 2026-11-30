import { kvGet, kvSet } from "@/lib/storage/kv";
import { isBekendVia, type BekendVia } from "@/lib/profile/bekend-via";

// KV "werker-bekend-via:<userId>" (AVG: in ERASABLE_KV_PREFIXES). Leeg = niets ingevuld; wissen bewaart een lege tekst.
const sleutel = (userId: string) => `werker-bekend-via:${userId}`;

export async function leesBekendVia(userId: string): Promise<BekendVia | null> {
  const v = await kvGet<unknown>(sleutel(userId));
  return isBekendVia(v) ? v : null;
}

export async function bewaarBekendVia(userId: string, invoer: BekendVia | null): Promise<BekendVia | null> {
  await kvSet(sleutel(userId), invoer ?? "");
  return invoer;
}
