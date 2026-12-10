import { kvGet, kvSet } from "@/lib/storage/kv";
import { telViaStap, viaSleutel, type ViaStap, type ViaTelling } from "@/lib/klusconcept/via";
import { kanaalSleutel, leesKanalenTelling, telKanaalStap, type Kanaal, type KanalenTelling } from "@/lib/klusconcept/kanaal";

// De maandtelling van /klus-plaatsen?via=werker (lib/klusconcept/via.ts): een totaal per maand, nooit een persoon, een tijdstip per
// bezoek of een adres. Zoals meting:id-soort (lib/kyc/id-soort-meting.ts): geen gebruikers-id in de sleutel, dus niet in
// ERASABLE_KV_PREFIXES. Een storing telt niet en houdt niets tegen.

export async function telKlusVia(stap: ViaStap, nu: Date = new Date()): Promise<void> {
  const sleutel = viaSleutel(nu);
  await kvSet(sleutel, telViaStap(await kvGet<Partial<ViaTelling>>(sleutel), stap));
}

/** De telling van de maand van `nu` (nullen als er nog niets is). */
export async function leesKlusVia(nu: Date = new Date()): Promise<ViaTelling> {
  const t = await kvGet<Partial<ViaTelling>>(viaSleutel(nu)).catch(() => null);
  return { bezoek: Number(t?.bezoek) || 0, concept: Number(t?.concept) || 0 };
}

// De eigen kanalen (/klus-plaatsen?via=flyer, bellen, facebook, …; lib/klusconcept/kanaal.ts): één object per maand met een totaal
// per kanaal. Geen gebruikers-id in de sleutel, dus niet in ERASABLE_KV_PREFIXES.
export async function telKlusKanaal(kanaal: Kanaal, stap: ViaStap, nu: Date = new Date()): Promise<void> {
  const sleutel = kanaalSleutel(nu);
  await kvSet(sleutel, telKanaalStap(await kvGet<unknown>(sleutel), kanaal, stap));
}

/** De telling per kanaal van de maand van `nu` (nullen als er nog niets is). */
export async function leesKlusKanalen(nu: Date = new Date()): Promise<KanalenTelling> {
  return leesKanalenTelling(await kvGet<unknown>(kanaalSleutel(nu)).catch(() => null));
}
