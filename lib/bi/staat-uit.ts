import { lookup } from "node:dns/promises";

// ---------------------------------------------------------------------------
// Staat Metabase bewust uit? (27 dec 2026) Sinds 22 dec staan de bijdiensten (Metabase, Outline, Ollama, …) stil om kosten te
// sparen: de server ging naar 8,7 GB. De taak bi-setup (elk uur) meldde dat daarna als "kritiek": 41 van de 64 meldingen in
// twee dagen, elk met een mail en vijf pushberichten, zodat de echte meldingen niet meer opvielen. Een gestopte container
// heeft geen naam meer op het Docker-netwerk: dan is Metabase uit, geen storing. Draait de container wel maar antwoordt
// Metabase niet of fout, dan blijft het een echte fout.
// ---------------------------------------------------------------------------

/** De antwoorden van de naamopzoeking als er geen container met die naam op het netwerk is (gestopt of weggehaald). */
const GEEN_NAAM = new Set(["ENOTFOUND", "EAI_AGAIN"]);

export async function metabaseStaatUit(
  url: string | undefined,
  zoek: (host: string) => Promise<unknown> = (host) => lookup(host),
): Promise<boolean> {
  if (!url) return false;
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  try {
    await zoek(host);
    return false;
  } catch (e) {
    return GEEN_NAAM.has(String((e as { code?: unknown }).code ?? ""));
  }
}
