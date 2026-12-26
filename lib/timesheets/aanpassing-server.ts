// Opslag van de aanpassingen van uren met hun reden (de regel zelf: lib/timesheets/aanpassing.ts). In de KV, zodat er geen
// migratie nodig is. De sleutel hoort bij het urenbriefje; de reden is werktekst voor het bedrijf, geen naam of id.

import { kvGet, kvGetMany, kvSet } from "@/lib/storage/kv";
import { aanpassingSleutel, aanpassingenUit, metAanpassing, type UrenAanpassing } from "@/lib/timesheets/aanpassing";

export async function leesAanpassingen(timesheetId: string): Promise<UrenAanpassing[]> {
  return aanpassingenUit(await kvGet<unknown>(aanpassingSleutel(timesheetId)).catch(() => null));
}

/** De aanpassingen van een lijst urenbriefjes (alleen de briefjes die er hebben). */
export async function leesAanpassingenVoor(timesheetIds: string[]): Promise<Map<string, UrenAanpassing[]>> {
  const uit = new Map<string, UrenAanpassing[]>();
  if (timesheetIds.length === 0) return uit;
  // Faalt open: een storing in de KV (of een opslag zonder kvGetMany) mag een lijst of de autopilot niet laten omvallen.
  let ruw: Map<string, unknown>;
  try {
    ruw = await kvGetMany<unknown>(timesheetIds.map(aanpassingSleutel));
  } catch {
    ruw = new Map<string, unknown>();
  }
  for (const id of timesheetIds) {
    const lijst = aanpassingenUit(ruw.get(aanpassingSleutel(id)));
    if (lijst.length > 0) uit.set(id, lijst);
  }
  return uit;
}

export async function voegAanpassingToe(timesheetId: string, aanpassing: UrenAanpassing): Promise<void> {
  const lijst = await leesAanpassingen(timesheetId);
  await kvSet(aanpassingSleutel(timesheetId), metAanpassing(lijst, aanpassing));
}
