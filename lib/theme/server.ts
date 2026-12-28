import { cookies } from "next/headers";
import {
  DEFAULT_THEME,
  FEESTTHEMA_COOKIE,
  TEKST_COOKIE,
  THEME_COOKIE,
  feestthemaAan,
  isTheme,
  isThemaKeuze,
  tekstGrootteVan,
  type TekstGrootte,
  type Theme,
  type ThemaKeuze,
} from "@/lib/theme/config";

/**
 * Current theme from the cookie (server components / layouts). `standaard` is what a user without cookie gets: de
 * werker-app is sinds 20 nov donker (naar de app van YoungOnes, eigenaar), de werkgeversomgeving blijft licht.
 */
export async function getTheme(standaard: Theme = DEFAULT_THEME): Promise<Theme> {
  const raw = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(raw) ? raw : standaard;
}

/**
 * Wat de werker koos: licht, donker of automatisch (volgt het systeem). Zonder (geldige) keuze de standaard. getTheme blijft
 * voor `auto` de standaard geven: de server kent het systeemthema niet (de pagina zet het met AUTO_THEMA_SCRIPT).
 */
export async function getThemaKeuze(standaard: Theme = DEFAULT_THEME): Promise<ThemaKeuze> {
  const raw = (await cookies()).get(THEME_COOKIE)?.value;
  return isThemaKeuze(raw) ? raw : standaard;
}

/** Feestdagenthema (sneeuw in de kopbalk) aan voor deze werker? Standaard aan; alleen het cookie `uit` zet het uit. */
export async function getFeestthemaAan(): Promise<boolean> {
  return feestthemaAan((await cookies()).get(FEESTTHEMA_COOKIE)?.value);
}

/** De tekstgrootte die deze gebruiker op dit toestel koos (cookie zf_tekst): normaal, groot of extra groot. */
export async function getTekstGrootte(): Promise<TekstGrootte> {
  return tekstGrootteVan((await cookies()).get(TEKST_COOKIE)?.value);
}
