import { werkerNietKlaarFout } from "@/lib/fiscal/werker-niet-klaar";
import { kvGet } from "@/lib/storage/kv";
import { machtigingIngetrokkenIn } from "@/lib/machtiging/kern";

// ---------------------------------------------------------------------------
// De poort van de machtiging om te factureren (16 dec 2026, voorwaarden art. 4): wie de machtiging introk, kan geen NIEUWE klus
// aannemen of erop reageren en wordt niet automatisch gekoppeld. Klussen die al gewerkt of aangenomen zijn blijven gewoon
// gefactureerd en uitbetaald: dit bestand wordt alleen bij het aannemen en matchen gebruikt, nooit bij het goedkeuren van
// uren, het factureren of het uitbetalen.
//
// Bewust zonder de rest van lib/machtiging (store.ts: auditlog) en zonder eigen databasevragen: alleen een KV-lezing. Een storing in de KV
// telt als "niet ingetrokken": de poort mag het aannemen en matchen niet dichtgooien.
// ---------------------------------------------------------------------------

/** De reden die de werker ziet; ook in page.block (lib/i18n/freelancer.ts) en in lib/i18n/fouten.ts ("machtiging.ingetrokken"). */
export const MACHTIGING_INGETROKKEN = "Je hebt je machtiging om te factureren ingetrokken. Daardoor kun je geen nieuwe klussen aannemen. Geef de machtiging opnieuw bij Account → Machtiging.";

/** Heeft deze werker de machtiging ingetrokken? Zonder regel in de KV, of bij een storing: nee. */
export async function machtigingIngetrokken(userId: string): Promise<boolean> {
  if (!userId) return false;
  try {
    return machtigingIngetrokkenIn(await kvGet<unknown>(`machtiging:${userId}`));
  } catch {
    return false;
  }
}

/**
 * Gooit 412 (geen 403: CrowdSec) met de reden als de werker de machtiging introk. Gemerkt als "de werker moet nog iets doen"
 * (lib/fiscal/werker-niet-klaar.ts): accepteert een werkgever een tegenbod van zo'n werker, dan leest hij een eigen, neutrale
 * zin en niet deze zin die voor de werker is.
 */
export async function eisMachtigingVoorReageren(userId: string): Promise<void> {
  if (await machtigingIngetrokken(userId)) throw werkerNietKlaarFout(MACHTIGING_INGETROKKEN, "machtiging.ingetrokken");
}
