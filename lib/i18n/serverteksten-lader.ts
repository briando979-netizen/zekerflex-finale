import { BASIS_LOCALES, MACHINE_LOCALES, type BasisLocale, type Locale } from "@/lib/i18n/config";
import { SERVERTEKSTEN_VERTALINGEN } from "@/lib/i18n/gen/serverteksten-index";
import { legOver } from "@/lib/i18n/samenvoegen";

export { legOver };
import type { ServerTeksten } from "@/lib/i18n/serverteksten";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

// ---------------------------------------------------------------------------
// De machinetalen van de teksten die de server maakt (29 nov 2026): pushes en mails aan werkers, en de werkerschermen waarvan
// de server de tekst meegeeft (hulpcentrum, chat, telefonie, ID-scan, foutmeldingen, …). Tot nu kreeg een werker die Duits of
// Russisch koos die in het Engels. De vertalingen staan per taal in lib/i18n/gen/serverteksten.<taal>.ts (scripts/talen-motor.mjs
// --domein serverteksten) en worden hier statisch geladen: een mail of push heeft zijn tekst meteen, zonder await.
// ALLEEN VOOR DE SERVER: importeer dit nooit in een clientbestand (alle talen tegelijk; tests/serverteksten.test.ts bewaakt dat).
// Wat een taal nog niet heeft, blijft Engels.
// ---------------------------------------------------------------------------

/** De vertaling van één machinetaal, of undefined (een handgemaakte taal, of nog geen bestand). */
export function serverVertaling(taal: string): DiepDeelsLijst<ServerTeksten> | undefined {
  return Object.hasOwn(SERVERTEKSTEN_VERTALINGEN, taal) ? SERVERTEKSTEN_VERTALINGEN[taal] : undefined;
}

export const isBasisLocale = (l: string): l is BasisLocale => (BASIS_LOCALES as readonly string[]).includes(l);

/**
 * Een tabel met de vijf handgemaakte talen, aangevuld met elke machinetaal: zijn vertaling over het Engels heen (zoals
 * metMachineTalen, maar dan met de vertaling). `kies` wijst het stuk van ServerTeksten aan dat bij deze tabel hoort.
 */
export function metServerVertaling<T>(basis: Readonly<Record<BasisLocale, T>>, kies: (d: DiepDeelsLijst<ServerTeksten>) => NoInfer<DiepDeelsLijst<T>> | undefined): Record<Locale, T> {
  const uit: Record<string, T> = { nl: basis.nl, en: basis.en, pl: basis.pl, ro: basis.ro, uk: basis.uk };
  for (const l of MACHINE_LOCALES as readonly string[]) {
    const d = serverVertaling(l);
    uit[l] = d ? legOver(basis.en, kies(d)) : basis.en;
  }
  return uit as Record<Locale, T>;
}
