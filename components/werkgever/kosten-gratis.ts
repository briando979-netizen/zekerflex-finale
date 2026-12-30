import { kostenBedragen, type KostenTaal } from "@/lib/klusconcept/kosten-tekst";
import type { GratisMaandStand } from "@/lib/billing/gratis-maand";
import type { SnelTeksten } from "@/components/werkgever/snel-teksten";

// ---------------------------------------------------------------------------
// De kostenregel bij het plaatsen (NewShiftForm en SnelPlaatsen) met de gratis eerste maand (29 nov 2026), zoals
// /klus-plaatsen hem toont: in de eerste maand platformkosten € 0 en een totaal van alleen het loon, met eronder wat de
// klus daarna kost. Loopt de gratis maand al, dan de gewone bedragen plus de laatste gratis dag. Puur bestand (client).
// ---------------------------------------------------------------------------

export interface GratisWeergave {
  /** de regel heet "Platformkosten, eerste maand gratis" en het totaal "Totaal in je eerste maand" (lopende gratis maand/Partnerdeal) */
  eersteMaand: boolean;
  /** de regel heet "Platformkosten, eerste klus gratis" (de eerste klus van het bedrijf, 30 dec 2026) */
  eersteKlus: boolean;
  platform: string;
  totaal: string;
  /** een extra zin onder de kosten, of null */
  uitleg: string | null;
}

const vulIn = (tekst: string, w: Record<string, string>) => tekst.replace(/\{(\w+)\}/g, (_, k: string) => w[k] ?? `{${k}}`);

/**
 * De kostenregel bij het plaatsen. `gratis.tot` is bij "actief" al een leesbare dag (de pagina maakt hem met amsterdamDagLabel).
 * `eersteKlusGratis` (30 dec 2026): deze klus wordt de eerste klus van het bedrijf, dus € 0 platformkosten. Een lopende gratis
 * maand gaat voor (die dekt alle klussen van de maand); anders telt de eerste klus.
 */
export function gratisWeergave(t: SnelTeksten, k: { grossTotalCents: number; feeTotalCents: number }, gratis: GratisMaandStand, taal: KostenTaal, eersteKlusGratis = false): GratisWeergave {
  const gewoon = kostenBedragen(k, taal);
  const vrijBedragen = kostenBedragen({ grossTotalCents: k.grossTotalCents, feeTotalCents: 0 }, taal);
  // Zowel "start" (de gratis maand begint bij de eerste dienst) als "actief" (de gratis maand loopt) betekent: deze klus kost
  // nu € 0 aan platformkosten, precies wat approve.ts dan factureert. Alleen de uitleg eronder verschilt. Tot 29 dec 2026 toonde
  // "actief" de volle fee met een zinnetje "gratis tot ..."; dat sprak zowel de factuur als de eerste klus (die wél € 0 toont) tegen.
  if (gratis?.soort === "start" || gratis?.soort === "actief") {
    const uitleg = gratis.soort === "actief" ? vulIn(t.kostenGratisTot, { datum: gratis.tot }) : vulIn(t.kostenUitlegEersteMaand, { bedrag: gewoon.platform });
    return { eersteMaand: true, eersteKlus: false, platform: vrijBedragen.platform, totaal: vrijBedragen.totaal, uitleg };
  }
  // Eerste klus gratis (30 dec 2026): € 0 platformkosten op deze klus, met eronder wat een klus daarna kost.
  if (eersteKlusGratis) {
    return { eersteMaand: false, eersteKlus: true, platform: vrijBedragen.platform, totaal: vrijBedragen.totaal, uitleg: vulIn(t.kostenUitlegEersteKlus, { bedrag: gewoon.platform }) };
  }
  return { eersteMaand: false, eersteKlus: false, platform: gewoon.platform, totaal: gewoon.totaal, uitleg: null };
}
