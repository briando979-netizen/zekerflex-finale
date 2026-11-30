import { kvGetMany } from "@/lib/storage/kv";
import { featureEnabled } from "@/lib/flags";
import { klusSleutel, type KlusVerwijzing } from "@/lib/rooster/model";
import { ROOSTER_NAMEN, ROOSTER_VLAG } from "@/lib/rooster/types";
import { dienstenVan, koppelingenVan } from "@/lib/rooster/store";

// Het label "Uit Shiftbase" op een klus die uit een rooster kwam (bouwopdracht §7), en het aantal open diensten dat nog op de
// werkgever wacht (de regel boven de klussenlijst). Staat de koppeling uit, dan kost dit niets (geen enkele lezing).

/** shiftId → de naam van het roostersysteem, voor de klussen die uit een rooster kwamen. Eén query voor de hele lijst. */
export async function roosterBronnen(shiftIds: string[]): Promise<Map<string, string>> {
  const uit = new Map<string, string>();
  if (shiftIds.length === 0 || !(await featureEnabled(ROOSTER_VLAG))) return uit;
  const refs = await kvGetMany<KlusVerwijzing>(shiftIds.map(klusSleutel));
  for (const id of shiftIds) {
    const ref = refs.get(klusSleutel(id));
    if (ref) uit.set(id, ROOSTER_NAMEN[ref.provider]);
  }
  return uit;
}

/** Hoeveel open diensten uit het rooster nog niet door ZekerFlex gevuld worden (komend, status open). */
export async function openRoosterDiensten(tenantId: string, nu = new Date()): Promise<number> {
  if (!(await featureEnabled(ROOSTER_VLAG))) return 0;
  let n = 0;
  for (const k of await koppelingenVan(tenantId)) {
    if (!k.actief) continue;
    for (const d of await dienstenVan(tenantId, k.provider)) if (d.status === "open" && Date.parse(d.dienst.start) > nu.getTime()) n++;
  }
  return n;
}
