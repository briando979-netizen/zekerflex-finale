import { isoWeekOf } from "@/lib/payroll/week";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { cleanBranchLabel, isEenmaligeLocatie } from "@/lib/shifts/place-label";

// ---------------------------------------------------------------------------
// De regels van de factuur-pdf als tabel (30 dec 2026), puur. Eigenaar legde een factuur van een ander platform ernaast
// ("zien onze facturen er nu zo uit?"): daar staan per regel week, datum, aantal, eenheid, tarief en totaal in kolommen. Onze
// pdf zette alles op één regel ("Bar & catering - 2027-02-12  (7,50 u x EUR 18,00)"), met de datum in computerschrift.
// ---------------------------------------------------------------------------

export interface FactuurRegelBron {
  description: string;
  quantity: number | null;
  unitPriceCents: number;
  amountCents: number;
}

export interface FactuurTabelRij {
  omschrijving: string;
  week: string;
  datum: string;
  aantal: string;
  eenheid: string;
  tarief: string;
  totaal: string;
}

/** "12-02-27": de werkdag op Nederlandse tijd, kort zoals op een urenfactuur. */
export function korteDatum(d: Date): string {
  const [jaar = "", maand = "", dag = ""] = amsterdamDayKey(d).split("-");
  return `${dag}-${maand}-${jaar.slice(2)}`;
}

/** "Extra kosten — …" heeft wel een aantal van 1 in de database, maar is geen uur: dan geen aantal en eenheid. */
const isExtraKosten = (omschrijving: string): boolean => /^Extra kosten\b/.test(omschrijving.trim());

/**
 * De rijen van de tabel. Met een werkdag (één dienst per factuur) staan week en datum in een eigen kolom, en valt de datum in
 * computerschrift (" - 2027-02-12", lib/billing/self-billing.ts) weg uit de omschrijving; de regel in de database blijft gelijk
 * (de e-factuur gebruikt hem zo).
 */
export function factuurTabel(regels: FactuurRegelBron[], werkdag: Date | null, euro: (cents: number) => string): FactuurTabelRij[] {
  const week = werkdag ? String(isoWeekOf(werkdag).week) : "";
  const datum = werkdag ? korteDatum(werkdag) : "";
  return regels.map((l) => {
    const uren = l.quantity !== null && l.quantity > 0 && !isExtraKosten(l.description);
    return {
      omschrijving: werkdag ? l.description.replace(/ - \d{4}-\d{2}-\d{2}\b/, "") : l.description,
      week,
      datum,
      aantal: uren ? (l.quantity ?? 0).toFixed(2).replace(".", ",") : "",
      eenheid: uren ? "uren" : "",
      tarief: uren ? euro(l.unitPriceCents) : "",
      totaal: euro(l.amountCents),
    };
  });
}

/** De werkplek op de factuur: bij een los adres alleen het adres, niet "Eenmalige locatie — adres". */
export function locatieOpFactuur(vestiging: string): string {
  const schoon = cleanBranchLabel(vestiging);
  return isEenmaligeLocatie(schoon) ? schoon.replace(/^Eenmalige locatie\s*[—–-]\s*/, "").trim() || schoon : schoon;
}
