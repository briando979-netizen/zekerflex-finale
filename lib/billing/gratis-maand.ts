import { binnenVrijePeriode, laatsteGratisDag, type VrijePeriode } from "@/lib/introducties/periode";
import { amsterdamDagLabel } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Wat een bedrijf bij het plaatsen van een klus ziet over de gratis eerste maand (29 nov 2026). /klus-plaatsen belooft
// "eerste maand geen platformkosten", maar het klusformulier in het dashboard toonde voor dezelfde klus gewoon de
// platformkosten. Puur bestand: de pagina leest de gratis maand (lib/billing/partnerdeal-vrij.ts) en geeft dit door.
//   start  = nog geen gratis maand en de vlag eerste-maand-gratis staat aan: die begint bij de eerste goedgekeurde dienst
//   actief = de gratis maand loopt, `tot` = de laatste gratis dag (JJJJ-MM-DD)
//   null   = geen gratis maand (op, vlag uit, of niet te lezen: dan de gewone prijs, nooit iets gratis beloven)
// ---------------------------------------------------------------------------

export type GratisMaandStand = { soort: "start" } | { soort: "actief"; tot: string } | null;

export function gratisMaandUitDeal(deal: Partial<VrijePeriode> | null | undefined, vlagAan: boolean, nu: Date): GratisMaandStand {
  if (deal && typeof deal.gratisVanaf === "string" && typeof deal.gratisTot === "string") {
    return binnenVrijePeriode(deal, nu) ? { soort: "actief", tot: laatsteGratisDag(deal as VrijePeriode) } : null;
  }
  return vlagAan ? { soort: "start" } : null;
}

/** Voor het scherm: bij een lopende gratis maand de laatste dag als leesbare dag ("zaterdag 19 december") in de taal van de pagina. */
export function gratisMaandLeesbaar(stand: GratisMaandStand, locale: string): GratisMaandStand {
  return stand?.soort === "actief" ? { soort: "actief", tot: amsterdamDagLabel(stand.tot, locale !== "nl" ? "en-GB" : "nl-NL") } : stand;
}
