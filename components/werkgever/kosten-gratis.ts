import { kostenBedragen, type KostenTaal } from "@/lib/klusconcept/kosten-tekst";
import type { GratisMaandStand } from "@/lib/billing/gratis-maand";
import type { SnelTeksten } from "@/components/werkgever/snel-teksten";

// ---------------------------------------------------------------------------
// De kostenregel bij het plaatsen (NewShiftForm en SnelPlaatsen) met de gratis eerste maand (29 nov 2026), zoals
// /klus-plaatsen hem toont: in de eerste maand platformkosten € 0 en een totaal van alleen het loon, met eronder wat de
// klus daarna kost. Loopt de gratis maand al, dan de gewone bedragen plus de laatste gratis dag. Puur bestand (client).
// ---------------------------------------------------------------------------

export interface GratisWeergave {
  /** de regel heet "Platformkosten, eerste maand gratis" en het totaal "Totaal in je eerste maand" */
  eersteMaand: boolean;
  platform: string;
  totaal: string;
  /** een extra zin onder de kosten, of null */
  uitleg: string | null;
}

const vulIn = (tekst: string, w: Record<string, string>) => tekst.replace(/\{(\w+)\}/g, (_, k: string) => w[k] ?? `{${k}}`);

/** `gratis.tot` is bij "actief" al een leesbare dag (de pagina maakt hem met amsterdamDagLabel). */
export function gratisWeergave(t: SnelTeksten, k: { grossTotalCents: number; feeTotalCents: number }, gratis: GratisMaandStand, taal: KostenTaal): GratisWeergave {
  const gewoon = kostenBedragen(k, taal);
  // Zowel "start" (de gratis maand begint bij de eerste dienst) als "actief" (de gratis maand loopt) betekent: deze klus kost
  // nu € 0 aan platformkosten, precies wat approve.ts dan factureert. Alleen de uitleg eronder verschilt. Tot 29 dec 2026 toonde
  // "actief" de volle fee met een zinnetje "gratis tot ..."; dat sprak zowel de factuur als de eerste klus (die wél € 0 toont) tegen.
  if (gratis?.soort === "start" || gratis?.soort === "actief") {
    const vrij = kostenBedragen({ grossTotalCents: k.grossTotalCents, feeTotalCents: 0 }, taal);
    const uitleg = gratis.soort === "actief" ? vulIn(t.kostenGratisTot, { datum: gratis.tot }) : vulIn(t.kostenUitlegEersteMaand, { bedrag: gewoon.platform });
    return { eersteMaand: true, platform: vrij.platform, totaal: vrij.totaal, uitleg };
  }
  return { eersteMaand: false, platform: gewoon.platform, totaal: gewoon.totaal, uitleg: null };
}
