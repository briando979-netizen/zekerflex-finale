import type { Locale } from "@/lib/i18n/config";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";
import { LIJN_TEKSTEN, type LijnTeksten } from "@/lib/telephony/lijn-teksten";
import { TELEFONIE_TEKSTEN, type TelefonieTeksten } from "@/lib/telephony/teksten";

// De telefonieteksten zoals de werkerpagina ze meegeeft (29 nov 2026): de vijf handgemaakte talen, en een machinetaal uit zijn
// vertaling (lib/i18n/serverteksten-lader.ts). Alleen voor de server; een clientbestand gebruikt de tabellen zelf.
export const TELEFONIE_SERVER: Record<Locale, TelefonieTeksten> = metServerVertaling(TELEFONIE_TEKSTEN, (d) => d.telefonie);
export const LIJN_SERVER: Record<Locale, LijnTeksten> = metServerVertaling(LIJN_TEKSTEN, (d) => d.lijn);
