/**
 * ID-scan (components/app/IdScan.tsx): welke foto ontbreekt nog vóór het indienen.
 *
 * 16 dec 2026: werkers kwamen na "Indienen" op een leeg scherm met alleen "Vorige stap", omdat afronden() stil stopte als
 * er een foto ontbrak (de selfie, na "Toch doorgaan" bij de gezichtsmeting). Nu gaat de scan terug naar de foto die
 * ontbreekt. Puur bestand, zodat het zonder browser te testen is.
 */
export type OntbrekendeFoto = "voor" | "achter" | "selfie";

/** De eerste foto die ontbreekt, of null als alles er is. Een paspoort heeft geen achterkant: dan opnieuw de voorkant. */
export function ontbrekendeFoto(f: { voor?: unknown; achter?: unknown; selfie?: unknown }, zonderAchter: boolean): OntbrekendeFoto | null {
  if (!f.voor) return "voor";
  if (!f.achter) return zonderAchter ? "voor" : "achter";
  if (!f.selfie) return "selfie";
  return null;
}
