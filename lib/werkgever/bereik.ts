import { haversineMeters } from "@/lib/geo/geofencing";
import { isTestAccount } from "@/lib/admin/onboarding-model";

// ---------------------------------------------------------------------------
// "Deze klus bereikt ±N werkers" (naar YoungOnes' "Deze klus bereikt 7.444 freelancers", 29 nov 2026, eigenaar). Puur:
// de route (app/api/werkgever/bereik) haalt de werkers op, dit telt. Alleen aantallen, nooit wie of waar.
//   - totaal: echte werkers die binnen 40 km van de vestiging wonen (de werkersapp is open, iedereen ziet de klussen)
//   - metId:  daarvan met een gecontroleerd ID (alleen die kunnen ook reageren)
// Testaccounts (.test, eigen adressen, de testwerker) tellen nooit mee, net als in de gebruikersanalyse.
// ---------------------------------------------------------------------------

/** Zo ver reist een werker doorgaans nog voor een klus; past bij maxTravelMinutes 60 in de matching. */
export const BEREIK_METERS = 40_000;

export interface BereikWerker {
  lat: number | null;
  lng: number | null;
  email: string;
  idGecontroleerd: boolean;
}

export interface Bereik {
  totaal: number;
  metId: number;
}

/** Een woonplek die echt bekend is (0,0 is "niet ingevuld", geen plek in de zee voor Afrika). */
function bekendePlek(w: BereikWerker): w is BereikWerker & { lat: number; lng: number } {
  return typeof w.lat === "number" && typeof w.lng === "number" && Number.isFinite(w.lat) && Number.isFinite(w.lng) && !(w.lat === 0 && w.lng === 0);
}

export function telBereik(werkers: readonly BereikWerker[], vestiging: { latitude: number; longitude: number }, meters = BEREIK_METERS): Bereik {
  let totaal = 0;
  let metId = 0;
  for (const w of werkers) {
    if (!bekendePlek(w)) continue;
    if (isTestAccount({ email: w.email, rollen: [], disabledAt: null, tenantNamen: [] })) continue;
    if (haversineMeters({ latitude: w.lat, longitude: w.lng }, vestiging) > meters) continue;
    totaal += 1;
    if (w.idGecontroleerd) metId += 1;
  }
  return { totaal, metId };
}
