// Gelden de vergoedingen bij afzeggen en no-shows (modelovereenkomst artikel 7, lib/claims/policy.ts) voor deze klus?
// Alleen bij een zzp-klus, waar de kracht als zelfstandige een overeenkomst van opdracht met het bedrijf sluit. Niet bij een
// klus via een uitzendbureau of uitzendpartner, en niet in België: daar is het bureau of het bedrijf de werkgever, en een
// boete aan een werknemer mag nooit ten goede komen aan de werkgever of de inlener (artikel 7:650 lid 3 BW). De lijst met
// uitzendpartners komt uit lib/uitzend/partners.ts (een storing geeft daar een lege lijst, net als overal op het platform).

import { isBelgischeKlus } from "@/lib/belgie/klus-kern";
import { leesUitzendPartners } from "@/lib/uitzend/partners";
import { isUitzendPartner } from "@/lib/uitzend/partners-kern";

export async function vergoedingenGelden(klus: {
  viaUitzendbureau: boolean;
  tenantId: string;
  postalCode: string | null | undefined;
}): Promise<boolean> {
  if (klus.viaUitzendbureau) return false;
  if (isBelgischeKlus(klus.postalCode)) return false;
  return !isUitzendPartner(await leesUitzendPartners(), klus.tenantId);
}
