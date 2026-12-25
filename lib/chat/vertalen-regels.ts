// ---------------------------------------------------------------------------
// Berichten in de chat vanzelf in de taal van de lezer (25 dec 2026, eigenaar: "als iemand via chat in het Nederlands
// praat en de ander heeft een andere taal staan, zorg dat de berichten in zijn taal getoond worden zonder apart te
// vertalen"). Puur bestand: welke berichten in aanmerking komen, de opdracht voor het model en het lezen van het antwoord.
// De server (lib/chat/vertalen.ts) en het scherm (components/chat/useVertalingen.ts) gebruiken dezelfde regels.
// ---------------------------------------------------------------------------

/** Zoveel berichten vraagt het scherm hooguit in één keer (de nieuwste); de server houdt dezelfde grens aan. */
export const VERTAAL_MAX_PER_KEER = 30;

/** Langer dan dit vertalen we niet in de chat (een heel lang bericht blijft in de eigen taal van de afzender). */
export const VERTAAL_MAX_TEKENS = 2000;

/** Het antwoord van het model als het bericht al in de taal van de lezer staat. */
export const ZELFDE_TAAL = "<<ZELFDE>>";

export interface VertaalbaarBericht {
  id: string;
  from: string;
  kind: string;
  text: string;
  deleted?: boolean | undefined;
}

/** Komt dit bericht in aanmerking: tekst van een ander (geen systeemregel), niet ingetrokken, niet leeg of te lang. */
export function moetVertalen(m: VertaalbaarBericht, lezerId: string): boolean {
  if (m.kind !== "text" || m.deleted) return false;
  if (m.from === lezerId || m.from === "system") return false;
  const t = m.text.trim();
  return t.length > 0 && t.length <= VERTAAL_MAX_TEKENS && /\p{L}/u.test(t);
}

/** De opdracht aan het model; `taal` is de Engelse naam van de taal (TAAL_META[code].engels). */
export function vertaalOpdracht(taal: string): string {
  return [
    `Translate the chat message from the user into ${taal}.`,
    `If the message is already written in ${taal}, answer with exactly ${ZELFDE_TAAL} and nothing else.`,
    "Keep names, numbers, dates, times, addresses, links, e-mail addresses, emoji and placeholders like [[EMAIL-1]] unchanged.",
    "Answer with only the translation: no explanation, no quotation marks, no notes.",
  ].join(" ");
}

const normaal = (s: string) => s.toLocaleLowerCase().replace(/\s+/g, " ").trim();

/**
 * Het antwoord van het model als vertaling, of null als er niets te tonen is: het bericht stond al in de taal van de lezer,
 * het model gaf niets bruikbaars terug, of de "vertaling" is gelijk aan het origineel.
 */
export function leesVertaling(antwoord: string, origineel: string): string | null {
  let t = antwoord.trim();
  if (t.includes(ZELFDE_TAAL)) return null;
  // aanhalingstekens om het hele antwoord heen (een klein model doet dat soms)
  const paar = /^(["“„«'])([\s\S]*)(["”»'])$/.exec(t);
  if (paar?.[2] !== undefined && !origineel.trim().startsWith(paar[1] ?? "")) t = paar[2].trim();
  if (!t || t.length > VERTAAL_MAX_TEKENS * 3) return null;
  return normaal(t) === normaal(origineel) ? null : t;
}
