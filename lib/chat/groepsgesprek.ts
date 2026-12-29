// Groepsgesprekken in de chat (29 dec 2026, eigenaar: "doe dat allemaal" — WhatsApp heeft groepsbellen, ZekerFlex had het
// niet). Puur bestand: de route (app/api/inbox/[threadId]/groepsgesprek/route.ts), de opslag (lib/messaging/groepsgesprek.ts)
// en het scherm (components/chat/GroepsGesprek.tsx) lezen dezelfde regels.
//
// Iedereen verbindt rechtstreeks met iedereen (mesh), net als een gewoon gesprek: het beeld gaat nooit langs de server. Bij
// vier mensen zijn dat zes verbindingen en stuurt elke telefoon zijn beeld drie keer; meer kan een telefoon op mobiel internet
// niet goed aan. Daarom tegelijk hoogstens vier. Wie later komt, ziet "vol".

/** Zoveel mensen tegelijk in één groepsgesprek (jij meegeteld). */
export const GROEP_BEL_MAX = 4;
/** Alleen in een groep tot zoveel leden gaat het bij iedereen over; in een grotere community zie je alleen "Deelnemen". */
export const GROEP_BEL_MAX_LEDEN = 12;
/** Zo lang gaat het bij de anderen over na de start (gelijk aan een gewone oproep). */
export const GROEP_OVERGAAN_MS = 45_000;
/** Wie zo lang niets van zich liet horen (tabblad dicht, geen bereik), is uit het gesprek. */
export const GROEP_WEG_MS = 20_000;
/** Alleen in het gesprek (niemand nam op, of de rest is weg): na zo lang hangt het vanzelf op. */
export const GROEP_ALLEEN_MS = 60_000;

export const GROEP_SIGNALEN = ["start", "join", "leave", "nee", "offer", "answer", "candidate", "media"] as const;
export type GroepSignaal = (typeof GROEP_SIGNALEN)[number];
export type GroepMode = "audio" | "video";

/** Van twee leden opent altijd dezelfde de verbinding (de kleinste id): zo bieden ze nooit tegelijk aan. */
export function biedtAan(ik: string, ander: string): boolean {
  return ik < ander;
}

/** Wie nog in het gesprek zit: het laatste teken van leven (ms als tekst, zoals Redis het teruggeeft) is recent genoeg. */
export function actieveLeden(leden: Record<string, string>, nu: number): string[] {
  return Object.entries(leden)
    .filter(([, t]) => {
      const op = Number(t);
      return Number.isFinite(op) && nu - op <= GROEP_WEG_MS;
    })
    .map(([id]) => id)
    .sort();
}

/** Gaat het bij deze persoon over? Niet bij de beller zelf, niet na 45 s, niet als je er al in zit, nee zei, of als het vol is. */
export function gaatOverBij(
  ik: string,
  gesprek: { starter: string; start: number; leden: string[]; nee: string[] },
  nu: number,
): boolean {
  if (gesprek.starter === ik) return false;
  if (nu - gesprek.start > GROEP_OVERGAAN_MS) return false;
  if (gesprek.leden.includes(ik) || gesprek.nee.includes(ik)) return false;
  return gesprek.leden.length > 0 && gesprek.leden.length < GROEP_BEL_MAX;
}

/** Hoe de tegels staan: één kolom bij twee mensen (boven elkaar, zoals WhatsApp op de telefoon), anders twee. */
export function tegelKolommen(aantal: number): 1 | 2 {
  return aantal <= 2 ? 1 : 2;
}
