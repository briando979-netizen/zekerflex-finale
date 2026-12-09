import { kvDelete } from "@/lib/storage/kv";
import { intrekSleutel } from "@/lib/shifts/auto-intrekken-kern";
import { myOfferForShift, trekOfferInAlsOpen, type CounterOffer } from "@/lib/offers/store";

// ---------------------------------------------------------------------------
// Een wachtende reactie intrekken: één plek voor de knop van de werker (withdrawOfferAction) en de automatische ronde
// (lib/shifts/auto-intrekken.ts), zodat beide precies hetzelfde doen. Alleen de eigen reactie, en alleen zolang die
// nog open staat ("pending"); een uitgekozen of afgewezen reactie blijft zoals hij is, ook als het bedrijf precies
// tegelijk kiest (trekOfferInAlsOpen wisselt de status in één stap).
// ---------------------------------------------------------------------------

/** offerId: de ronde kent de reactie al (uit de volledige lijst); de knop zoekt hem zelf op. */
export async function trekReactieIn(userId: string, shiftId: string, offerId?: string): Promise<CounterOffer | null> {
  let id = offerId;
  if (!id) {
    const mijn = await myOfferForShift(userId, shiftId);
    if (!mijn || mijn.status !== "pending") return null;
    id = mijn.id;
  }
  const rec = await trekOfferInAlsOpen(id, { userId, shiftId });
  // de keuze "automatisch intrekken" hoort bij deze reactie en vervalt met hem; faalt stil
  if (rec) await kvDelete(intrekSleutel(userId, shiftId)).catch(() => undefined);
  return rec;
}
