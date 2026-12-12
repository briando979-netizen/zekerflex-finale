import { kvGet, kvSet } from "@/lib/storage/kv";
import { recordAudit } from "@/lib/audit";
import { KLANTENSERVICE_SLEUTEL, leesMedewerkerSet } from "@/lib/klantenservice/model";

// ---------------------------------------------------------------------------
// Wie klantenservicemedewerker is, in KV (zelfde opzet als lib/sales-partners/store.ts, geen migratie):
//   systeem:klantenservice   { userId: sinds }
// De schermen vragen het vaak (het menu, elke pagina van /klantenservice): 60 s in het geheugen via globalThis.
// Een storing zegt "geen medewerker"; dan ziet hij even de uitlegpagina in plaats van de werkplek.
// ---------------------------------------------------------------------------

const CACHE_MS = 60_000;
const geheugen = globalThis as unknown as { __zfKlantenservice?: { at: number; set: Record<string, string> } | undefined };

export async function leesKlantenservice(nu: number = Date.now()): Promise<Record<string, string>> {
  const c = geheugen.__zfKlantenservice;
  if (c && nu - c.at >= 0 && nu - c.at < CACHE_MS) return c.set;
  try {
    const set = leesMedewerkerSet(await kvGet<unknown>(KLANTENSERVICE_SLEUTEL));
    geheugen.__zfKlantenservice = { at: nu, set };
    return set;
  } catch {
    return {};
  }
}

/** Zonder cache, voor het beheer (dat moet een net toegevoegde medewerker meteen zien). */
export async function leesKlantenserviceVers(): Promise<Record<string, string>> {
  return leesMedewerkerSet(await kvGet<unknown>(KLANTENSERVICE_SLEUTEL));
}

export async function isKlantenservice(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  return Object.hasOwn(await leesKlantenservice(), userId);
}

/** Iemand klantenservicemedewerker maken of dat weghalen (alleen het beheer), met een regel in de audit. */
export async function zetKlantenservice(userId: string, aan: boolean, door: { userId: string }, nu: Date = new Date()): Promise<Record<string, string>> {
  const set = leesMedewerkerSet(await kvGet<unknown>(KLANTENSERVICE_SLEUTEL));
  if (aan) set[userId] ??= nu.toISOString();
  else delete set[userId];
  await kvSet(KLANTENSERVICE_SLEUTEL, set);
  geheugen.__zfKlantenservice = undefined;
  await recordAudit({
    category: "ADMIN",
    action: aan ? "klantenservice.aan" : "klantenservice.uit",
    actorUserId: door.userId,
    actorLabel: "user",
    summary: aan ? "Gebruiker is klantenservicemedewerker geworden (werkplek /klantenservice aan)" : "Gebruiker is geen klantenservicemedewerker meer",
    targetType: "user",
    targetId: userId,
  });
  return set;
}
