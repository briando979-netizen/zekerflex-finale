import { amsterdamDayKey } from "@/lib/time/amsterdam";

// Foto's als album, zoals bij WhatsApp (29 dec 2026, eigenaar): vier of meer foto's achter elkaar van dezelfde afzender, op
// dezelfde dag en kort na elkaar, staan in de chat als één blok in plaats van als losse berichten. Een foto met tekst, een
// eenmalige, een verwijderde, een foto met reacties of een antwoord, en een die nog verstuurd wordt, hoort er niet bij: die
// staat los, zodat er niets verdwijnt. Puur (geen React), dus te testen (tests/chat-whatsapp-extra.test.ts).

export const ALBUM_MIN = 4;
/** Hoeveel tijd er tussen twee foto's van één album mag zitten. */
export const ALBUM_GAT_MS = 5 * 60_000;
/** Hoeveel foto's het blok toont; de rest staat als "+N" op de laatste. */
export const ALBUM_TONEN = 4;

export interface AlbumKandidaat {
  id: string;
  from: string;
  at: string;
  kind: string;
  text?: string | undefined;
  eenmalig?: boolean | undefined;
  deleted?: boolean | undefined;
  pending?: boolean | undefined;
  failed?: string | undefined;
  reactions?: Record<string, string[]> | undefined;
  replyTo?: unknown;
  attachment?: { mediaId?: string | undefined } | undefined;
}

function losseFoto(m: AlbumKandidaat): boolean {
  return (
    m.kind === "image" &&
    !m.text?.trim() &&
    !m.eenmalig &&
    !m.deleted &&
    !m.pending &&
    !m.failed &&
    !m.replyTo &&
    !Object.values(m.reactions ?? {}).some((wie) => wie.length > 0) &&
    Boolean(m.attachment?.mediaId)
  );
}

/** De albums in een gesprek: het id van de eerste foto → alle foto's van dat album (minstens ALBUM_MIN). */
export function zoekAlbums<T extends AlbumKandidaat>(berichten: readonly T[]): Map<string, T[]> {
  const uit = new Map<string, T[]>();
  let reeks: T[] = [];
  const sluit = () => {
    const eerste = reeks[0];
    if (eerste && reeks.length >= ALBUM_MIN) uit.set(eerste.id, reeks);
    reeks = [];
  };
  for (const m of berichten) {
    const vorige = reeks[reeks.length - 1];
    const past =
      vorige !== undefined &&
      losseFoto(m) &&
      m.from === vorige.from &&
      amsterdamDayKey(m.at) === amsterdamDayKey(vorige.at) &&
      Date.parse(m.at) - Date.parse(vorige.at) <= ALBUM_GAT_MS;
    if (past) {
      reeks.push(m);
      continue;
    }
    sluit();
    if (losseFoto(m)) reeks = [m];
  }
  sluit();
  return uit;
}
