import type { Locale } from "@/lib/i18n/config";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";
import { LOCATIE_TEKSTEN, type LocatieTeksten } from "@/lib/locatie/teksten";

// De Op locatie-teksten zoals een serverpagina ze meegeeft (29 nov 2026): de vijf handgemaakte talen, en een machinetaal uit zijn
// vertaling (lib/i18n/serverteksten-lader.ts). Alleen voor de server; een clientbestand gebruikt lib/locatie/teksten.ts.
const TABEL: Record<Locale, LocatieTeksten> = metServerVertaling(LOCATIE_TEKSTEN, (d) => d.locatie);

export const locatieTeksten = (locale: Locale): LocatieTeksten => TABEL[locale] ?? LOCATIE_TEKSTEN.nl;
