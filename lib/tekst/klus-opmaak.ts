// ---------------------------------------------------------------------------
// De opmaak van de omschrijving van een klus (9 dec 2026). Het formulier (components/app/NewShiftForm.tsx) heeft knoppen
// voor vet (**tekst**), schuin (*tekst*) en een lijst ("- " aan het begin van een regel); tot nu toe zagen werkers die
// tekens gewoon staan. Dit pure bestand leest de tekst als blokken (alinea's met regels, lijsten met punten) en stukjes
// tekst met vet/schuin. components/app/KlusTekst.tsx tekent dat met gewone React-elementen: nooit HTML uit de tekst zelf,
// dus ook geen dangerouslySetInnerHTML. Voor korte samenvattingen, feeds en zoekmachines is er platteTekst: de tekst
// zonder de opmaaktekens.
// Wat niet klopt (een sterretje zonder partner), blijft gewoon tekst staan.
// ---------------------------------------------------------------------------

export interface TekstStuk {
  tekst: string;
  vet: boolean;
  schuin: boolean;
}

/** Eén regel: stukjes tekst achter elkaar. */
export type TekstRegel = TekstStuk[];

export type TekstBlok = { soort: "alinea"; regels: TekstRegel[] } | { soort: "lijst"; punten: TekstRegel[] };

/** Een lijstregel: "- ", "* " of "• " aan het begin (spaties ervoor mogen); alleen het teken zelf is een leeg lijstpunt. */
const LIJST = /^\s*[-*•](?:\s+(.*))?$/;
/** Vet: twee sterretjes, direct gevolgd en voorafgegaan door iets anders dan een spatie. */
const VET = /\*\*(?=\S)([\s\S]*?\S)\*\*/g;
/** Schuin: één sterretje om tekst die niet met een spatie of sterretje begint of eindigt. */
const SCHUIN = /\*(?=[^\s*])([^*]*?[^\s*])\*/g;

function splitsMet(tekst: string, patroon: RegExp, basis: Omit<TekstStuk, "tekst">, zet: "vet" | "schuin"): TekstStuk[] {
  const uit: TekstStuk[] = [];
  let vanaf = 0;
  patroon.lastIndex = 0;
  for (const m of tekst.matchAll(patroon)) {
    const i = m.index ?? 0;
    if (i > vanaf) uit.push({ ...basis, tekst: tekst.slice(vanaf, i) });
    uit.push({ vet: basis.vet || zet === "vet", schuin: basis.schuin || zet === "schuin", tekst: m[1] ?? "" });
    vanaf = i + m[0].length;
  }
  if (vanaf < tekst.length) uit.push({ ...basis, tekst: tekst.slice(vanaf) });
  return uit;
}

/** Eén regel in stukjes: eerst vet, daarbinnen en daarbuiten schuin. Lege stukjes vallen weg. */
export function leesRegel(regel: string): TekstRegel {
  const vet = splitsMet(regel, VET, { vet: false, schuin: false }, "vet");
  return vet.flatMap((s) => splitsMet(s.tekst, SCHUIN, { vet: s.vet, schuin: false }, "schuin")).filter((s) => s.tekst.length > 0);
}

/** De hele tekst als blokken: een lege regel begint een nieuwe alinea, opeenvolgende lijstregels vormen één lijst. */
export function leesKlusTekst(tekst: string | null | undefined): TekstBlok[] {
  const regels = (tekst ?? "").replace(/\r\n?/g, "\n").split("\n");
  const blokken: TekstBlok[] = [];
  let alinea: TekstRegel[] | null = null;
  let lijst: TekstRegel[] | null = null;
  const sluit = () => {
    if (alinea && alinea.length) blokken.push({ soort: "alinea", regels: alinea });
    if (lijst && lijst.length) blokken.push({ soort: "lijst", punten: lijst });
    alinea = null;
    lijst = null;
  };
  for (const ruw of regels) {
    const regel = ruw.trimEnd();
    if (!regel.trim()) {
      sluit();
      continue;
    }
    const punt = LIJST.exec(regel);
    if (punt) {
      if (alinea) sluit();
      const stukjes = leesRegel((punt[1] ?? "").trim());
      if (stukjes.length === 0) continue;
      lijst ??= [];
      lijst.push(stukjes);
      continue;
    }
    if (lijst) sluit();
    alinea ??= [];
    alinea.push(leesRegel(regel.trim()));
  }
  sluit();
  return blokken;
}

/**
 * De tekst zonder opmaaktekens, voor een korte samenvatting (een kaartje, een feed, een zoekmachine). Lijstpunten worden
 * regels met "• ", alinea's blijven gescheiden door een lege regel. Zelf nog afkappen waar nodig.
 */
export function platteTekst(tekst: string | null | undefined): string {
  return leesKlusTekst(tekst)
    .map((b) =>
      b.soort === "lijst"
        ? b.punten.map((p) => `• ${p.map((s) => s.tekst).join("")}`).join("\n")
        : b.regels.map((r) => r.map((s) => s.tekst).join("")).join("\n"),
    )
    .join("\n\n");
}
