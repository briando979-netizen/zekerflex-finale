import { vt } from "@/lib/i18n/site";
import { KLUS_AANVRAAG_TEKSTEN } from "@/lib/marketing/klus-concept-teksten";

// ---------------------------------------------------------------------------
// De zinnen van de snelle aanvraag (22 dec 2026, components/marketing/SnelAanvraag.tsx): "Personeel nodig? Laat je nummer achter" op
// /bedrijven, /klus-plaatsen en de inhuurpagina's. Zelfde patroon als het blok "Liever zonder account?" (KLUS_AANVRAAG_TEKSTEN): het
// clientonderdeel vertaalt met useSiteT(), en de pagina geeft precies deze zinnen mee met <SiteZinnen> (SnelAanvraagBlok). De belofte is
// die van dat blok ("binnen één werkdag contact"), en de zinnen van de naam-, bedrijf- en contactvelden en hun foutmeldingen komen
// uit KLUS_AANVRAAG_TEKSTEN: één zin, één vertaling. Puur bestand: het onderdeel importeert het ook.
// ---------------------------------------------------------------------------

export const SNEL_AANVRAAG_TEKSTEN = {
  kop: vt("Personeel nodig? Laat je nummer achter"),
  kopPlaats: vt("Personeel nodig in {plaats}? Laat je nummer achter"),
  belofte: vt("Laat je naam en nummer achter. Wij nemen binnen één werkdag contact met je op."),
  watLabel: vt("Wat zoek je?"),
  niet: vt("(niet verplicht)"),
  watVoorbeeld: vt("Bijv. 2 mensen bediening, zaterdag"),
  stuur: vt("Stuur mijn aanvraag"),
  // de vaste knop onderaan op de telefoon, zolang het formulier niet in beeld staat
  vasteKnop: vt("Personeel aanvragen"),
  privacy: vt("We gebruiken je gegevens alleen om contact met je op te nemen over je aanvraag. Zie de {privacy}."),
  dank: vt("Dank je, {naam}. We nemen binnen één werkdag contact met je op."),
  watNu: vt("Wat gebeurt er nu? We bellen of mailen je om te horen wat je nodig hebt, en zetten je klus daarna samen met je online."),
  belKop: vt("Liever meteen bellen?"),
  // dezelfde zin als op de contactpagina; het nummer komt uit SITE.phone
  bel: vt("Bel ons: {nummer}"),
  // dezelfde eerlijke toelichting als in de voettekst
  ai: vt("De AI-assistent neemt dag en nacht op."),
} as const;

/** De zinnen voor <SiteZinnen>: die van de snelle aanvraag zelf en de gedeelde van het blok "Liever zonder account?". */
export const SNEL_AANVRAAG_ZINNEN: readonly string[] = [...Object.values(SNEL_AANVRAAG_TEKSTEN), ...Object.values(KLUS_AANVRAAG_TEKSTEN)];
