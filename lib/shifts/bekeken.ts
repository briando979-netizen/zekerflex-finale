import { kvGet, kvGetMany, kvSetIfAbsent, kvVervangAlsVeld } from "@/lib/storage/kv";

// ---------------------------------------------------------------------------
// "N werkers hebben je klus bekeken" (29 nov 2026, eigenaar: laat bedrijven zien hoeveel werkers hun klus zien, zoals
// YoungOnes). Telt elke werker één keer per klus, als hij de klus opent (app/dashboard/klussen/[shiftId]).
//   klus-bekeken:<userId>:<shiftId>   dat deze werker hem al zag; per gebruiker, dus in ERASABLE_KV_PREFIXES (AVG)
//   klus-bekeken-n:<shiftId>          alleen het aantal, zonder wie; dat blijft staan als een account weggaat
// Het bedrijf ziet alleen het getal. Ophogen gaat met compare-and-swap, zodat twee werkers tegelijk er twee maken.
// ---------------------------------------------------------------------------

const DOOR = "klus-bekeken:";
const TELLER = "klus-bekeken-n:";

export const bekekenDoorSleutel = (userId: string, shiftId: string): string => `${DOOR}${userId}:${shiftId}`;
export const bekekenTellerSleutel = (shiftId: string): string => `${TELLER}${shiftId}`;

interface Teller {
  n?: unknown;
}

const aantal = (t: Teller | null | undefined): number => (typeof t?.n === "number" && Number.isFinite(t.n) && t.n > 0 ? Math.floor(t.n) : 0);

/** Werker opende de klus: telt hem mee als het de eerste keer is. Geeft true als het aantal omhoog ging. */
export async function registreerBekeken(userId: string, shiftId: string, now = new Date()): Promise<boolean> {
  if (!userId || !shiftId) return false;
  if (!(await kvSetIfAbsent(bekekenDoorSleutel(userId, shiftId), { op: now.toISOString() }))) return false;
  const sleutel = bekekenTellerSleutel(shiftId);
  if (await kvSetIfAbsent(sleutel, { n: 1 })) return true;
  for (let poging = 0; poging < 6; poging++) {
    const n = aantal(await kvGet<Teller>(sleutel));
    if (await kvVervangAlsVeld(sleutel, "n", String(n), { n: n + 1 })) return true;
  }
  return false;
}

/** Hoe vaak elke klus bekeken is (klussen zonder teller ontbreken niet: die staan op 0). */
export async function bekekenAantallen(shiftIds: readonly string[]): Promise<Map<string, number>> {
  const uniek = [...new Set(shiftIds.filter(Boolean))];
  const uit = new Map<string, number>(uniek.map((id) => [id, 0]));
  if (uniek.length === 0) return uit;
  const rijen = await kvGetMany<Teller>(uniek.map(bekekenTellerSleutel));
  for (const id of uniek) uit.set(id, aantal(rijen.get(bekekenTellerSleutel(id))));
  return uit;
}
