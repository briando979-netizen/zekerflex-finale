import { amsterdamParts } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Seizoensknop op Ontdekken (9 dec 2026): tijdens een seizoen staat vooraan de snelle filters een knop ("🎄 Kerstklussen") die de
// lijst terugbrengt tot klussen waarvan de titel of omschrijving bij dat seizoen hoort. Puur bestand: de pagina (server) bepaalt
// het seizoen op "nu" en geeft het als gewone gegevens door, de lijst (client) filtert met pastBijSeizoen. Zo is er geen
// `new Date()`-verschil tussen server en browser (hydratiefout #418).
//
// Een seizoen erbij = één regel in SEIZOENEN (vensters mogen niet overlappen: het eerste dat past wint) plus zijn label in elke taal in
// lib/i18n/klus-extra.ts (het type dwingt dat af). De dagen zijn Amsterdamse kalenderdagen, begin en eind inbegrepen.
// ---------------------------------------------------------------------------

export type SeizoenId = "kerst" | "koningsdag" | "festival";

/** Wat de pagina doorgeeft: het seizoen van vandaag en de woorden waarmee een klus erbij hoort. Gewone gegevens, geen functies. */
export interface SeizoenFilter {
  id: SeizoenId;
  emoji: string;
  woorden: string[];
}

interface SeizoenRegel extends SeizoenFilter {
  /** eerste dag van het seizoen (Amsterdamse kalenderdag) */
  van: { maand: number; dag: number };
  /** laatste dag van het seizoen */
  tot: { maand: number; dag: number };
}

export const SEIZOENEN: readonly SeizoenRegel[] = [
  {
    id: "kerst",
    emoji: "🎄",
    van: { maand: 12, dag: 1 },
    tot: { maand: 12, dag: 31 },
    woorden: ["kerst", "christmas", "xmas", "feestdagen", "oud en nieuw", "oudejaar", "oudjaar", "nieuwjaar", "oliebollen", "eindejaar"],
  },
  {
    id: "koningsdag",
    emoji: "🧡",
    van: { maand: 4, dag: 1 },
    tot: { maand: 4, dag: 27 },
    woorden: ["koningsdag", "koningsnacht", "koningsfeest", "king's day", "kings day", "vrijmarkt", "oranjemarkt"],
  },
  {
    id: "festival",
    emoji: "🎪",
    van: { maand: 6, dag: 1 },
    tot: { maand: 8, dag: 31 },
    woorden: ["festival", "zomerfeest", "kermis", "openluchtconcert", "openluchtfeest"],
  },
];

/** Het seizoen op dit moment (Amsterdamse kalenderdag), of null buiten elk seizoen. */
export function seizoenFilterNu(nu: Date): SeizoenFilter | null {
  if (!Number.isFinite(nu.getTime())) return null;
  const p = amsterdamParts(nu);
  const dagCode = p.month * 100 + p.day;
  for (const r of SEIZOENEN) {
    if (dagCode >= r.van.maand * 100 + r.van.dag && dagCode <= r.tot.maand * 100 + r.tot.dag) {
      return { id: r.id, emoji: r.emoji, woorden: [...r.woorden] };
    }
  }
  return null;
}

/**
 * Woorden die met een seizoenswoord beginnen maar er niets mee te maken hebben (voornamen en achternamen): "Kerstin" is geen
 * kerstklus. Alles in kleine letters.
 */
const VALSE_TREFFERS: readonly string[] = ["kerstin", "kersten", "kerstens", "kerstan"];

/** Een letter of cijfer (in elke taal): daarachter begint dus nog geen nieuw woord. Geen lookbehind (Safari vóór 16.4). */
const LETTER_OF_CIJFER = /[\p{L}\p{N}]/u;

function begintWoordMet(tekst: string, term: string): boolean {
  let vanaf = 0;
  for (;;) {
    const i = tekst.indexOf(term, vanaf);
    if (i < 0) return false;
    // alleen aan het begin van een woord: "Kerstmarkt" en "kerstpakketten" ja, "Beukerstraat" nee
    const voor = i === 0 ? "" : tekst.charAt(i - 1);
    if (!LETTER_OF_CIJFER.test(voor) && !VALSE_TREFFERS.some((v) => tekst.startsWith(v, i))) return true;
    vanaf = i + 1;
  }
}

/**
 * Hoort deze tekst (titel en omschrijving van een klus) bij het seizoen? Hoofdletters tellen niet; een woord telt vanaf zijn begin
 * (samenstellingen en meervouden doen dus mee: "kerst" vindt ook "Kerstmarkt"), een woord midden in een ander woord niet. Een
 * term met spaties ("oud en nieuw") moet precies zo in de tekst staan.
 */
export function pastBijSeizoen(tekst: string, woorden: readonly string[]): boolean {
  const t = tekst.toLowerCase();
  return woorden.some((w) => {
    const term = w.trim().toLowerCase();
    return term.length > 0 && begintWoordMet(t, term);
  });
}
