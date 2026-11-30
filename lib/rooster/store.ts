import { kvDelete, kvGet, kvListValues, kvSet, kvSetIfAbsent, kvVervangAlsVeld } from "@/lib/storage/kv";
import { openSecret, sealSecret } from "@/lib/security/sealed-secret";
import {
  dienstSleutel,
  dienstVoorvoegsel,
  klusSleutel,
  koppelingSleutel,
  type DienstStatus,
  type KlusVerwijzing,
  type Koppeling,
  type RoosterDienst,
} from "@/lib/rooster/model";
import { ROOSTER_PROVIDERS, type ExterneDienst, type RoosterCredentials, type RoosterProvider } from "@/lib/rooster/types";

// ---------------------------------------------------------------------------
// De opslag van roosterkoppelingen (KV; zie lib/rooster/model.ts). Het token staat alleen verzegeld in de KV en komt er
// alleen hier weer uit (openCredentials). Bij ontkoppelen gaat het token meteen weg (bouwopdracht §8).
// De voorvoegsels staan in lib/privacy/org-kv.ts (gegevens van een organisatie: mee weg bij het wissen).
// ---------------------------------------------------------------------------

const SEAL_DOEL = "rooster-koppeling";

export const sealCredentials = (c: RoosterCredentials): string => sealSecret(JSON.stringify({ token: c.token }), SEAL_DOEL);

export function openCredentials(k: Pick<Koppeling, "credentialsSealed">): RoosterCredentials | null {
  try {
    const v = JSON.parse(openSecret(k.credentialsSealed, SEAL_DOEL)) as { token?: unknown };
    return typeof v.token === "string" && v.token ? { token: v.token } : null;
  } catch {
    return null;
  }
}

export const leesKoppeling = (tenantId: string, provider: RoosterProvider) => kvGet<Koppeling>(koppelingSleutel(tenantId, provider));

export const bewaarKoppeling = (k: Koppeling) => kvSet(koppelingSleutel(k.tenantId, k.provider), k);

/** Alle koppelingen van een bedrijf (één per systeem). */
export async function koppelingenVan(tenantId: string): Promise<Koppeling[]> {
  const uit: Koppeling[] = [];
  for (const p of ROOSTER_PROVIDERS) {
    const k = await leesKoppeling(tenantId, p);
    if (k) uit.push(k);
  }
  return uit;
}

/** Alle actieve koppelingen van het platform (voor de ronde van elke 5 minuten). */
export async function alleActieveKoppelingen(limit = 500): Promise<Koppeling[]> {
  const alle = await kvListValues<Koppeling>("rooster:koppeling:", limit);
  return alle.filter((k) => k && k.actief);
}

/**
 * Ontkoppelen: het token en de koppeling gaan meteen weg, de synchronisatie stopt. De bekende diensten blijven staan (een al
 * geplaatste klus loopt gewoon door), maar zonder token wordt er niets meer opgehaald of teruggeschreven.
 */
export async function verwijderKoppeling(tenantId: string, provider: RoosterProvider): Promise<void> {
  await kvDelete(koppelingSleutel(tenantId, provider));
}

export const leesDienst = (tenantId: string, provider: RoosterProvider, externId: string) => kvGet<RoosterDienst>(dienstSleutel(tenantId, provider, externId));

export const bewaarDienst = (d: RoosterDienst) => kvSet(dienstSleutel(d.tenantId, d.provider, d.externId), d);

export const dienstenVan = (tenantId: string, provider: RoosterProvider, limit = 2000) => kvListValues<RoosterDienst>(dienstVoorvoegsel(tenantId, provider), limit);

/** Een nieuwe dienst, alleen als hij er nog niet is (dezelfde dienst nooit twee keer). */
export function nieuweDienst(tenantId: string, provider: RoosterProvider, dienst: ExterneDienst, nu: Date): Promise<boolean> {
  const d: RoosterDienst = {
    tenantId,
    provider,
    externId: dienst.id,
    status: "open",
    dienst,
    shiftId: null,
    eerstGezien: nu.toISOString(),
    bijgewerkt: nu.toISOString(),
    werkers: [],
    conflict: null,
    handmatigGestopt: false,
  };
  return kvSetIfAbsent(dienstSleutel(tenantId, provider, dienst.id), d);
}

/**
 * Zet de status alleen om als hij nog `van` is (vergelijk-en-wissel in de database): twee rondes of twee klikken tegelijk
 * kunnen zo nooit allebei een klus plaatsen.
 */
export function wisselStatus(d: RoosterDienst, van: DienstStatus, naar: RoosterDienst): Promise<boolean> {
  return kvVervangAlsVeld(dienstSleutel(d.tenantId, d.provider, d.externId), "status", van, naar);
}

export const leesKlusVerwijzing = (shiftId: string) => kvGet<KlusVerwijzing>(klusSleutel(shiftId));

export const bewaarKlusVerwijzing = (shiftId: string, v: KlusVerwijzing) => kvSet(klusSleutel(shiftId), v);
