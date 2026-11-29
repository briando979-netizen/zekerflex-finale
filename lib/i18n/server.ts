import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dictionaries";
import { laadWerkgeverDict } from "@/lib/i18n/werkgever-lader";
import type { FreelancerDict } from "@/lib/i18n/freelancer";
import { laadFreelancerDict } from "@/lib/i18n/freelancer-lader";
import { maakSiteT, type SiteT } from "@/lib/i18n/site";
import { laadSiteVertaling } from "@/lib/i18n/site-lader";

// Werkgevers- en shoppagina's: Nederlands en Engels handgemaakt, elke andere taal uit zijn vertaling (lib/i18n/werkgever-lader.ts,
// 29 nov 2026); zonder vertaling het Engels.

/** Current locale from the cookie (server components / route handlers). */
export async function getLocale(): Promise<Locale> {
  const raw = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(raw) ? raw : DEFAULT_LOCALE;
}

/** The translation dictionary for the current locale. */
export async function getDict(): Promise<Dict> {
  return laadWerkgeverDict(await getLocale());
}

/**
 * The `t` prop for <I18nProvider>: nothing for Dutch, which the client bundle
 * already carries — any other language travels with the page instead, so the
 * browser never downloads a dictionary it won't show.
 */
export async function clientDict(locale: Locale): Promise<Dict | undefined> {
  return locale === DEFAULT_LOCALE ? undefined : laadWerkgeverDict(locale);
}

/** The freelancer-app dictionary for the current locale (server components). */
export async function getFreelancerDict(): Promise<FreelancerDict> {
  return laadFreelancerDict(await getLocale());
}

/**
 * De vertaalfunctie voor de openbare site (lib/i18n/site.ts): `const tx = await getSiteT()` en dan `tx("Nederlandse zin")`.
 * Zonder taalcookie (en dus voor Google) is het Nederlands.
 */
export async function getSiteT(): Promise<SiteT> {
  return maakSiteT(await laadSiteVertaling(await getLocale()));
}
