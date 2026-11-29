import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De zinnen van de rekenhulp voor de platformkosten (components/marketing/PlatformFeeEstimate.tsx), op /prijzen en op
// /rekentools/platformkosten-berekenen (29 nov 2026). Een clientonderdeel: het krijgt zijn vertaling via useSiteT(), en elke pagina
// geeft precies deze zinnen mee met <SiteZinnen zinnen={Object.values(PLATFORMKOSTEN_TEKSTEN)}>. De bedragen worden berekend.
// Puur bestand: het onderdeel importeert het ook.
// ---------------------------------------------------------------------------

export const PLATFORMKOSTEN_TEKSTEN = {
  kop: vt("Bereken je maandelijkse platformkosten"),
  uitleg: vt("Vul het verwachte aantal goedgekeurde uren in. De staffelkorting geldt naarmate je deze maand meer uren goedkeurt."),
  uurPerMaand: vt("uur per maand"),
  exclBtw: vt("Platformkosten excl. btw"),
  btw: vt("Btw (21%)"),
  inclBtw: vt("Totaal incl. btw"),
  indicatie: vt(
    "Indicatie op basis van de gepubliceerde staffels. De factuur volgt de goedgekeurde uren en het tarief dat op dat moment geldt; bedragen zijn afgerond en exclusief eventuele andere dienstkosten.",
  ),
} as const;
