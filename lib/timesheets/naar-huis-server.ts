// Opslag van "eerder naar huis gestuurd" per urenbriefje (de regel zelf: lib/timesheets/naar-huis.ts). In de KV, zodat er
// geen migratie nodig is; de sleutel hoort bij het urenbriefje, niet bij een persoon (er staat geen naam of id van een
// gebruiker in; wie het deed staat in het auditlog).

import { kvGet, kvGetMany, kvSet } from "@/lib/storage/kv";
import { isNaarHuisMarkering, naarHuisSleutel, type NaarHuisMarkering } from "@/lib/timesheets/naar-huis";

export async function leesNaarHuis(timesheetId: string): Promise<NaarHuisMarkering | null> {
  const v = await kvGet<unknown>(naarHuisSleutel(timesheetId)).catch(() => null);
  return isNaarHuisMarkering(v) ? v : null;
}

/** De markeringen van een lijst urenbriefjes (alleen de briefjes die er een hebben). */
export async function leesNaarHuisVoor(timesheetIds: string[]): Promise<Map<string, NaarHuisMarkering>> {
  const uit = new Map<string, NaarHuisMarkering>();
  if (timesheetIds.length === 0) return uit;
  // Faalt open: een storing in de KV (of een opslag zonder kvGetMany) mag een lijst of de autopilot niet laten omvallen.
  let ruw: Map<string, unknown>;
  try {
    ruw = await kvGetMany<unknown>(timesheetIds.map(naarHuisSleutel));
  } catch {
    ruw = new Map<string, unknown>();
  }
  for (const id of timesheetIds) {
    const v = ruw.get(naarHuisSleutel(id));
    if (isNaarHuisMarkering(v)) uit.set(id, v);
  }
  return uit;
}

export async function zetNaarHuis(timesheetId: string, markering: NaarHuisMarkering): Promise<void> {
  await kvSet(naarHuisSleutel(timesheetId), markering);
}
