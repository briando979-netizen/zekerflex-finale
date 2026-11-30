// Bedragen in het koppelscherm (components/werkgever/RoosterKoppeling.tsx): een werkgever typt "15,50" of "15.50", de server
// rekent in centen. Puur bestand (ook voor de browser).

/** "15,50" → 1550; leeg of onzin → null. Hooguit twee decimalen. */
export function centenUitInvoer(invoer: string): number | null {
  const schoon = invoer.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(schoon)) return null;
  return Math.round(Number(schoon) * 100);
}

/** 1550 → "15,50" (zoals een Nederlandse werkgever het typt). */
export function invoerUitCenten(cents: number): string {
  return (Math.max(0, Math.round(cents)) / 100).toFixed(2).replace(".", ",");
}
