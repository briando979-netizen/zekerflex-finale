import type { Locale } from "@/lib/i18n/config";
import { nl, type Dict } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";
import { WERKGEVER_LADERS } from "@/lib/i18n/gen/werkgever-index";
import { legOver } from "@/lib/i18n/samenvoegen";
import { logger } from "@/lib/logger";

// ---------------------------------------------------------------------------
// Het woordenboek van de werkgeversapp in elke taal (29 nov 2026). Nederlands en Engels zijn handgemaakt; elke andere taal
// (ook pl, ro, uk) komt uit lib/i18n/gen/werkgever.<taal>.ts, per taal los geladen en over het Engels heen gelegd (legOver:
// wat ontbreekt blijft Engels). Alleen voor de server (getDict, clientDict in lib/i18n/server.ts): de browser krijgt alleen de
// gekozen taal mee als data.
// ---------------------------------------------------------------------------

const GELADEN = new Map<string, Dict>();

export async function laadWerkgeverDict(locale: Locale): Promise<Dict> {
  if (locale === "nl") return nl;
  if (locale === "en") return en;
  const taal: string = locale;
  const klaar = GELADEN.get(taal);
  if (klaar) return klaar;
  const lader = Object.hasOwn(WERKGEVER_LADERS, taal) ? WERKGEVER_LADERS[taal] : undefined;
  if (!lader) return en;
  try {
    const dict = legOver(en, (await lader()).dict);
    GELADEN.set(taal, dict);
    return dict;
  } catch (e) {
    // een kapotte taalchunk viel eerst stil terug op het Engels; nu staat hij in het log
    logger.warn("werkgever-taal: laden mislukt, Engels getoond", { taal, soort: e instanceof Error ? e.name : "onbekend" });
    return en;
  }
}
