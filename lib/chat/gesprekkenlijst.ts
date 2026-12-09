// ---------------------------------------------------------------------------
// De gesprekkenlijst van de chat (9 dec 2026), zoals in WhatsApp: chats vastzetten bovenaan (hooguit 3), de filterknoppen
// (Alle, Ongelezen, Favorieten, Groepen, eigen lijsten) en wanneer er een meldingsgeluid klinkt. Puur: de server
// (lib/messaging/thread-prefs.ts) en de browser (components/chat/InboxPage.tsx) gebruiken dezelfde regels.
// ---------------------------------------------------------------------------

/** Zoveel chats kun je bovenaan vastzetten. */
export const MAX_VASTGEZET = 3;

/**
 * Een chat vastzetten: hij komt bovenaan de vastgezette (nieuwste eerst). Stond hij er al, dan blijft de lijst zoals hij was.
 * Null als er al MAX_VASTGEZET andere vastgezet zijn: dan eerst een andere losmaken (zoals WhatsApp).
 */
export function zetVast(lijst: readonly string[], id: string, max: number = MAX_VASTGEZET): string[] | null {
  if (lijst.includes(id)) return [...lijst];
  if (lijst.length >= max) return null;
  return [id, ...lijst];
}

export function maakLos(lijst: readonly string[], id: string): string[] {
  return lijst.filter((x) => x !== id);
}

/** De plek van een vastgezette chat in de rij (0 = bovenaan), of null als hij niet vastgezet is. */
export function vastgezetPlek(lijst: readonly string[], id: string): number | null {
  const i = lijst.indexOf(id);
  return i >= 0 ? i : null;
}

interface Sorteerbaar {
  vastgezet?: number | null | undefined;
}

/** Vastgezette chats bovenaan (in hun eigen volgorde); de rest houdt de volgorde van de server (nieuwste bericht eerst). */
export function vastgezetBoven<T extends Sorteerbaar>(rijen: readonly T[]): T[] {
  const vast = rijen.filter((r) => r.vastgezet != null).sort((a, b) => (a.vastgezet ?? 0) - (b.vastgezet ?? 0));
  return [...vast, ...rijen.filter((r) => r.vastgezet == null)];
}

/** De filterknoppen boven de lijst: "all", "unread", "fav", "groups" of "list:<naam>". */
export type LijstFilter = string;

interface Filterbaar {
  kind: string;
  unread: number;
  gemarkeerd?: boolean | undefined;
  favorite?: boolean | undefined;
  lists?: readonly string[] | undefined;
}

/** Hoort deze chat bij de gekozen filterknop? Ongelezen telt ook "Markeer als ongelezen" (een stip zonder aantal). */
export function pastInFilter(t: Filterbaar, filter: LijstFilter): boolean {
  if (filter === "all") return true;
  if (filter === "unread") return t.unread > 0 || Boolean(t.gemarkeerd);
  if (filter === "fav") return Boolean(t.favorite);
  if (filter === "groups") return t.kind === "group";
  if (filter.startsWith("list:")) return Boolean(t.lists?.includes(filter.slice(5)));
  return true;
}

interface GeluidRij {
  id: string;
  unread: number;
  muted?: boolean | undefined;
  archived?: boolean | undefined;
  locked?: boolean | undefined;
}

/**
 * De ongelezen berichten die een meldingsgeluid waard zijn: niet gedempt, niet gearchiveerd of vergrendeld, en niet het
 * gesprek dat open staat (dat lees je al). "Markeer als ongelezen" telt niet: dat is geen nieuw bericht.
 */
export function ongelezenVoorGeluid(rijen: readonly GeluidRij[], open: string | null): number {
  return rijen.reduce((som, r) => (r.muted || r.archived || r.locked || r.id === open ? som : som + Math.max(0, r.unread)), 0);
}

/** Een geluid alleen als er sinds de vorige poll iets bij kwam; de eerste stand (vorige null) is nooit nieuw. */
export function moetGeluid(vorige: number | null, nu: number): boolean {
  return vorige !== null && nu > vorige;
}
