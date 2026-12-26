import type { OnboardingProgressTexts } from "@/components/app/OnboardingProgress";
import { WERKGEVERKLEIN_VERTALINGEN } from "@/lib/i18n/gen/werkgeverklein-index";
import { legOver } from "@/lib/i18n/samenvoegen";
import { WERKGEVERKLEIN_DICTS, type WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import { kaartUitSjabloon, type StapTeksten } from "@/lib/onboarding/werkgever-teksten";

// ---------------------------------------------------------------------------
// De losse tabellen van de werkgeversapp in de taal van de app (26 dec 2026): hulpcentrum, rondleiding, startkaart, namen
// van de samengevoegde menu-ingangen, meldingen in de bel, "Bedrijf in kaart" en de regel bij een aanmelding via een tip.
// Nederlands en Engels zijn met de hand geschreven; elke andere taal is de vertaling uit lib/i18n/gen/werkgeverklein.<taal>.ts
// over het Engels heen (wat ontbreekt blijft Engels, vaste waarden zoals id en link komen altijd uit het Engels).
// ALLEEN VOOR DE SERVER: alle talen staan erin. Een clientcomponent krijgt alleen het stuk dat hij nodig heeft als data mee
// (tests/werkgeverklein.test.ts bewaakt dat geen clientbestand dit importeert).
// ---------------------------------------------------------------------------

const KLAAR = new Map<string, WerkgeverKleinDict>();

/** Alle losse teksten van de werkgeversapp in één taal. */
export function werkgeverKlein(locale: string): WerkgeverKleinDict {
  if (locale === "nl") return WERKGEVERKLEIN_DICTS.nl;
  const en = WERKGEVERKLEIN_DICTS.en;
  if (locale === "en") return en;
  const klaar = KLAAR.get(locale);
  if (klaar) return klaar;
  const vertaling = Object.hasOwn(WERKGEVERKLEIN_VERTALINGEN, locale) ? WERKGEVERKLEIN_VERTALINGEN[locale] : undefined;
  if (!vertaling) return en;
  const dict = legOver(en, vertaling);
  // getallen en bedragen in "Bedrijf in kaart" in de notatie van deze taal (de code zelf wordt niet vertaald)
  const uit: WerkgeverKleinDict = { ...dict, inkaart: { ...dict.inkaart, taal: locale } };
  KLAAR.set(locale, uit);
  return uit;
}

/** De startkaart "Jouw eerste klus" in de taal van de app, met de functies die OnboardingProgress verwacht. */
export function werkgeverKaart(locale: string): { kaart: OnboardingProgressTexts; stappen: StapTeksten } {
  const d = werkgeverKlein(locale);
  return { kaart: kaartUitSjabloon(d.kaart), stappen: d.stappen };
}
