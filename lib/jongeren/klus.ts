import { kvDelete, kvGet, kvSet } from "@/lib/storage/kv";
import type { GeschiktVanaf } from "@/lib/jongeren/regels";

// ---------------------------------------------------------------------------
// "Geschikt voor jongeren" per klus (7 dec 2026). Een jongere onder de 18 mag alleen op een dienst die het bedrijf zelf
// geschikt heeft verklaard voor zijn leeftijd: licht werk, geen machines, geen gevaarlijke stoffen, niet zwaar tillen, en
// onder de 16 ook geen kassa, geen alcohol en altijd een volwassene erbij (Nadere regeling kinderarbeid). Het bedrijf
// vinkt die punten aan; wie dat deed en wanneer bewaren we erbij, voor als de Arbeidsinspectie ernaar vraagt.
// Geen migratie: één KV-rij per klus, "jongeren:klus:<shiftId>". Zonder rij is de klus alleen voor 18 jaar en ouder.
// Geen gegeven van een werker, dus niet in ERASABLE_KV_PREFIXES.
// ---------------------------------------------------------------------------

export interface JongerenKlus {
  vanaf: 13 | 15 | 16;
  /** userId van wie het namens het bedrijf verklaarde */
  door: string;
  sinds: string;
  /**
   * Zondagswerk voor 16 en 17 jaar (8 dec 2026, eigenaar): het bedrijf verklaarde dat het werk het nodig maakt, dat het in
   * het contract staat en dat het personeel ermee instemt (Arbeidstijdenwet). Onder de 16 blijft zondag dicht.
   */
  zondag?: boolean;
}

export const jongerenKlusSleutel = (shiftId: string) => `jongeren:klus:${shiftId}`;

/** Puur: leest een opgeslagen rij; alles wat niet klopt telt als "alleen 18 jaar en ouder". */
export function leesJongerenKlus(v: unknown): JongerenKlus | null {
  if (!v || typeof v !== "object") return null;
  const r = v as { vanaf?: unknown; door?: unknown; sinds?: unknown; zondag?: unknown };
  if (r.vanaf !== 13 && r.vanaf !== 15 && r.vanaf !== 16) return null;
  return { vanaf: r.vanaf, door: typeof r.door === "string" ? r.door : "", sinds: typeof r.sinds === "string" ? r.sinds : "", ...(r.zondag === true ? { zondag: true } : {}) };
}

/** Vanaf welke leeftijd deze klus geschikt is verklaard; null = alleen 18 jaar en ouder (ook bij een storing: de strenge kant). */
export async function geschiktVanafVoor(shiftId: string): Promise<GeschiktVanaf> {
  const rij = await kvGet<unknown>(jongerenKlusSleutel(shiftId)).catch(() => null);
  return leesJongerenKlus(rij)?.vanaf ?? null;
}

export async function jongerenKlusVoor(shiftId: string): Promise<JongerenKlus | null> {
  return leesJongerenKlus(await kvGet<unknown>(jongerenKlusSleutel(shiftId)).catch(() => null));
}

/** De verklaring van het bedrijf voor de poort: de leeftijd en of zondagswerk is verklaard (een storing = de strenge kant). */
export async function klusVerklaring(shiftId: string): Promise<{ vanaf: GeschiktVanaf; zondag: boolean }> {
  const rij = await jongerenKlusVoor(shiftId);
  return { vanaf: rij?.vanaf ?? null, zondag: rij?.zondag === true };
}

export async function zetJongerenKlus(shiftId: string, vanaf: GeschiktVanaf, door: string, zondag = false, nu = new Date()): Promise<void> {
  if (vanaf === null) await kvDelete(jongerenKlusSleutel(shiftId));
  else await kvSet(jongerenKlusSleutel(shiftId), { vanaf, door, sinds: nu.toISOString(), ...(zondag ? { zondag: true } : {}) } satisfies JongerenKlus);
}
