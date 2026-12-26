// ---------------------------------------------------------------------------
// De tariefgrens voor zzp-klussen (8 dec 2026, besluit eigenaar: "go").
//
// Achtergrond: onder een bepaald uurtarief mag een zzp'er zich erop beroepen dat hij eigenlijk werknemer is (rechtsvermoeden
// van een arbeidsovereenkomst, art. 7:610aa BW, formeel in werking op 31 december 2026). Het gerechtshof Amsterdam
// zag Temper op 16 juni 2026 als uitzendbureau. Daarom plaatst een gewoon bedrijf in Nederland geen zzp-klus meer onder die
// grens: zulk werk hoort in loondienst, via een uitzendpartner (lib/uitzend/partners-kern.ts).
//
// Wat hier NIET onder valt: klussen van een uitzendpartner (het bureau is de werkgever, het uurbedrag is daar loon) en
// klussen op een Belgische werklocatie (eigen regels, lib/belgie/lonen.ts).
//
// Het bedrag: 38 euro per uur in 2026 (en op 31 december 2026, de eerste dag van de wet), 39 euro vanaf 1 januari 2027
// (Rijksoverheid, 18 dec 2026: "€ 39 of minder bruto per uur"). Het vermoeden geldt dus ook OP de grens: een zzp-klus kan pas
// boven de grens. Het bedrag gaat mee met het minimumloon: zet een nieuw jaar in GRENZEN zodra het is bekendgemaakt.
// Puur bestand, zonder prisma of kv: ook in de browser te gebruiken.
// ---------------------------------------------------------------------------

import type { ShiftCategoryKey } from "@/lib/shifts/category";
import { minimumloonCents } from "@/lib/shifts/uurtarief";

/** De schakelaar (lib/flags). Standaard aan. */
export const ZZP_TARIEFGRENS_VLAG = "zzp-tariefgrens";

/** Vanaf welke dag (Nederlandse kalenderdag, jjjj-mm-dd) welk bedrag geldt; oplopend op datum. */
export const GRENZEN: readonly { vanaf: string; cents: number }[] = [
  { vanaf: "2026-01-01", cents: 3800 },
  { vanaf: "2027-01-01", cents: 3900 },
];

/** De grens die geldt op deze dag (jjjj-mm-dd). Vóór de eerste regel geldt de eerste regel. */
export function tariefgrensCents(dag: string): number {
  let cents = GRENZEN[0]!.cents;
  for (const g of GRENZEN) if (g.vanaf <= dag) cents = g.cents;
  return cents;
}

// ---------------------------------------------------------------------------
// Het minimum per sector (10 dec 2026, besluit eigenaar: "vanaf elke sector ga je het uitrekenen ... niet lager dan dat bedrag").
// De tariefgrens (38 euro, vanaf 2027 39 euro) staat sinds die dag uit (schakelaar zzp-tariefgrens). In de plaats daarvan geldt per sector een
// minimum dat uitkomt op wat een werknemer in die sector de werkgever kost: het cao-uurloon van de instapfunctie maal OPSLAG
// (vakantiegeld, vakantiedagen, feestdagen, werkgeverspremies, pensioen), naar boven afgerond op 50 cent. Zo verdient een
// zzp'er nooit minder dan iemand in loondienst. Let op: dit haalt het rechtsvermoeden onder de tariefgrens NIET weg; het maakt
// alleen de schade klein als een werker later toch werknemer blijkt. De sector komt uit de titel (lib/shifts/category.ts).
// Bronnen en de som per sector: SECTORLONEN hieronder. Nieuwe cao-lonen: een regel met een latere "vanaf" toevoegen.
// ---------------------------------------------------------------------------

/** De schakelaar (lib/flags). Standaard aan; werkt alleen als de tariefgrens uit staat. */
export const ZZP_SECTORMINIMUM_VLAG = "zzp-sectorminimum";

/** Van bruto cao-uurloon naar loonkosten per gewerkt uur: zie de som in het commentaar bij SECTORLONEN. */
export const OPSLAG = 1.5;

/** Het bruto cao-uurloon (centen) van de instapfunctie voor een volwassene, per sector. */
export type Sectorlonen = Record<ShiftCategoryKey, number>;

// De som van OPSLAG (cijfers 2026): bovenop het uurloon komt 8% vakantiegeld, 10,87% voor 25 vakantiedagen en 2,61% voor
// feestdagen (samen 1,2148). Daarover betaalt de werkgever 22,13% premies: AWf hoog 7,74 (flexwerk), Aof 6,27, Wko 0,50,
// Whk gemiddeld 1,52 en Zvw 6,10 (Staatscourant 2025, 42324; UWV; Belastingdienst). Dat geeft 1,48. Met het werkgeversdeel
// pensioen (ongeveer 6% van het uurloon bij StiPP en Horeca & Catering) is het 1,54; afgerond naar beneden op 1,5.
//
// De cao-uurlonen (volwassene, instapfunctie, opgezocht op 10 dec 2026 in de loontabellen van de cao-partijen):
//   horeca          Horeca-cao (KHN), functiegroep I/II: 14,99 (gelijk aan het wettelijk minimumloon, WML)
//   logistiek       Beroepsgoederenvervoer (TLN), schaal A trede 1: 14,99
//   schoonmaak      Schoonmaak- en Glazenwassersbedrijf (RAS), loongroep 1: 15,52, plus 5% eindejaarsuitkering = 16,30;
//                   per 1 jan 2027 +3,1% (16,00, met eindejaarsuitkering 16,80)
//   retail          Retail Non-Food (mode), groep A/B en Levensmiddelenbedrijf groep A: 14,99 (WML)
//   bouw            Bouw & Infra, garantieloon functiegroep A: 18,95; per 1 jan 2027 19,23
//   zorg            VVT, FWG 15 periodiek 0: 15,35
//   beveiliging     Particuliere Beveiliging, schaal 2: 16,63; per 2027 +3,4% = 17,20
//   NIET in een loontabel gevonden, daarom het WML als ondergrens: productie, evenement, promotie, kantoor, auto, agrarisch,
//   algemeen. Kinderopvang is niet opgezocht en volgt hier de zorg. Wie die cao's naslaat, kan het bedrag hier verhogen.
// WML 21 jaar en ouder: 14,99 per 1 juli 2026 en 15,29 per 1 januari 2027 (rijksoverheid.nl).
export const SECTORLONEN: readonly { vanaf: string; lonen: Sectorlonen }[] = [
  {
    vanaf: "2026-07-01",
    lonen: { retail: 1499, horeca: 1499, logistiek: 1499, productie: 1499, schoonmaak: 1630, evenement: 1499, promotie: 1499, beveiliging: 1663, zorg: 1535, kinderopvang: 1535, kantoor: 1499, bouw: 1895, auto: 1499, agrarisch: 1499, algemeen: 1499 },
  },
  {
    vanaf: "2027-01-01",
    lonen: { retail: 1529, horeca: 1529, logistiek: 1529, productie: 1529, schoonmaak: 1680, evenement: 1529, promotie: 1529, beveiliging: 1720, zorg: 1535, kinderopvang: 1535, kantoor: 1529, bouw: 1923, auto: 1529, agrarisch: 1529, algemeen: 1529 },
  },
];

/** Het cao-uurloon van deze sector op deze dag (jjjj-mm-dd). */
export function sectorLoonCents(sector: ShiftCategoryKey, dag: string): number {
  let lonen = SECTORLONEN[0]!.lonen;
  for (const r of SECTORLONEN) if (r.vanaf <= dag) lonen = r.lonen;
  return lonen[sector];
}

/** Het minimum uurtarief voor een zzp-klus in deze sector: cao-loon maal OPSLAG, naar boven afgerond op 50 cent. */
export function sectorMinimumCents(sector: ShiftCategoryKey, dag: string): number {
  return Math.ceil((sectorLoonCents(sector, dag) * OPSLAG) / 50) * 50;
}

/** Alle sectoren met hun minimum op deze dag: voor het formulier in de browser. */
export function sectorMinima(dag: string): Record<ShiftCategoryKey, number> {
  const lonen = SECTORLONEN[0]!.lonen;
  return Object.fromEntries((Object.keys(lonen) as ShiftCategoryKey[]).map((s) => [s, sectorMinimumCents(s, dag)])) as Record<ShiftCategoryKey, number>;
}

export interface ZzpKlus {
  /** staat de schakelaar van de tariefgrens aan */
  aan: boolean;
  /** staat de schakelaar van het minimum per sector aan (ZZP_SECTORMINIMUM_VLAG); weggelaten = uit */
  sectorAan?: boolean;
  /** de sector van de klus (lib/shifts/category.ts, afgeleid uit de titel); weggelaten = algemeen */
  sector?: ShiftCategoryKey;
  /** klus van een uitzendpartner: het bureau is de werkgever */
  viaUitzendbureau: boolean;
  /** werklocatie in België */
  belgisch: boolean;
  /** de gewone ondergrens van het platform (env MIN_SHIFT_RATE_CENTS: alleen tegen typfouten) */
  basisCents: number;
  /** de dag van de klus, jjjj-mm-dd */
  dag: string;
}

/**
 * Welke ondergrens geldt voor deze klus: de tariefgrens, het minimum van de sector, het wettelijk minimumloon (een uitzendklus:
 * het bureau is de werkgever en het uurbedrag loon, 26 dec 2026), of alleen de gewone ondergrens.
 */
export function zzpOndergrens(k: ZzpKlus): { cents: number; soort: "grens" | "sector" | "minimumloon" | "basis" } {
  if (k.belgisch) return { cents: k.basisCents, soort: "basis" };
  if (k.viaUitzendbureau) {
    const wml = minimumloonCents(k.dag);
    return wml > k.basisCents ? { cents: wml, soort: "minimumloon" } : { cents: k.basisCents, soort: "basis" };
  }
  // op de grens geldt het vermoeden nog ("€ 39 of minder"): het laagste tarief erbuiten is één cent erboven
  if (k.aan) return { cents: Math.max(k.basisCents, tariefgrensCents(k.dag) + 1), soort: "grens" };
  if (k.sectorAan) {
    const sector = sectorMinimumCents(k.sector ?? "algemeen", k.dag);
    if (sector > k.basisCents) return { cents: sector, soort: "sector" };
  }
  return { cents: k.basisCents, soort: "basis" };
}

/** Het laagste uurtarief waarvoor deze klus geplaatst of afgesproken mag worden. */
export function zzpMinimumCents(k: ZzpKlus): number {
  return zzpOndergrens(k).cents;
}

/** Valt deze klus onder de tariefgrens, en ligt dit uurtarief erop of eronder (dan geldt het rechtsvermoeden)? */
export function onderTariefgrens(k: ZzpKlus, uurCents: number): boolean {
  if (!k.aan || k.viaUitzendbureau || k.belgisch) return false;
  return uurCents <= tariefgrensCents(k.dag);
}

// ---------------------------------------------------------------------------
// Advies in plaats van een blokkade (26 dec 2026, eigenaar: "werkgever kan zelf kiezen, ook als het eronder is"). Het bedrijf en
// de zzp'er spreken het tarief samen af (met tegenbod); ZekerFlex legt geen minimum per sector meer op, maar laat zien wat een
// werknemer in die sector kost en wanneer het rechtsvermoeden geldt. Minder sturing op het tarief door het platform is ook
// juridisch beter: het hof woog bij Temper (16 juni 2026) mee dat het platform de tarieven beinvloedde. Ook het gewone minimum van
// het platform (€ 16,50) is weg (26 dec 2026, eigenaar: "ja zeker"): env MIN_SHIFT_RATE_CENTS is nu alleen een ondergrens tegen
// typfouten, en een uitzendklus volgt het wettelijk minimumloon (lib/shifts/uurtarief.ts).
// ---------------------------------------------------------------------------

/** De eerste dag van het rechtsvermoeden (art. 7:610aa BW, Staatsblad 2026, 158): voor deze dag geldt het niet. */
export const RECHTSVERMOEDEN_VANAF = "2026-12-31";

/** De grens van het rechtsvermoeden op deze dag (jjjj-mm-dd), of null als de wet die dag nog niet gold. */
export function rechtsvermoedenGrensCents(dag: string): number | null {
  return dag >= RECHTSVERMOEDEN_VANAF ? tariefgrensCents(dag) : null;
}

export interface TariefAdvies {
  /** wat een werknemer in deze sector de werkgever kost, als het tarief daaronder ligt; anders null */
  werknemerCents: number | null;
  /** de grens van het rechtsvermoeden, als het tarief erop of eronder ligt; anders null */
  grensCents: number | null;
}

/** Wat het klusformulier bij dit uurtarief adviseert (niets blokkeert: het bedrijf kiest zelf). */
export function tariefAdvies(sector: ShiftCategoryKey, dag: string, uurCents: number): TariefAdvies {
  if (!(uurCents > 0)) return { werknemerCents: null, grensCents: null };
  const werknemer = sectorMinimumCents(sector, dag);
  const grens = rechtsvermoedenGrensCents(dag);
  return {
    werknemerCents: uurCents < werknemer ? werknemer : null,
    grensCents: grens !== null && uurCents <= grens ? grens : null,
  };
}

/** De melding voor het bedrijf als het tarief onder het minimum van de sector ligt. */
export function sectorMinimumTekst(sectorLabel: string, minimumCents: number): string {
  return `Voor ${sectorLabel.toLowerCase()} is het uurtarief minimaal ${euro(minimumCents)}. Zo verdient een zzp'er niet minder dan een werknemer in loondienst zou kosten.`;
}

const euro = (cents: number) => `€ ${(cents / 100).toFixed(2).replace(".", ",")}`;

/** De melding voor het bedrijf als het tarief onder de grens ligt. */
export function tariefgrensTekst(grensCents: number): string {
  return `Een klus voor een zzp'er kan boven ${euro(grensCents)} per uur. Onder dat tarief hoort het werk in loondienst, via een uitzendbureau. Neem contact met ons op via zekerflex.com/contact, dan helpen we je verder.`;
}

/** De melding voor het bedrijf als het uurloon van een uitzendklus onder het wettelijk minimumloon ligt. */
export function minimumloonTekst(minimumCents: number): string {
  return `Bij een uitzendklus is het uurloon minstens het wettelijk minimumloon: ${euro(minimumCents)} per uur.`;
}
