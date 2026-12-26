import { HULP_TEKSTEN_WERKGEVER } from "@/lib/hulp/werkgever-teksten";
import type { HulpTeksten } from "@/lib/hulp/hulpjes";
import { INKAART_TEKSTEN, type InKaartTeksten } from "@/lib/inkaart/teksten";
import { RONDLEIDING_BEDRIJF_TEKSTEN, type RondleidingBedrijfTeksten } from "@/lib/onboarding/rondleiding-bedrijf";
import {
  WERKGEVER_KAART_SJABLOON,
  WERKGEVER_KAART_SJABLOON_EN,
  WERKGEVER_STAPPEN,
  WERKGEVER_STAPPEN_EN,
  type KaartSjabloon,
  type StapTeksten,
} from "@/lib/onboarding/werkgever-teksten";
import { SAMEN_NAMEN, type SamenNamen } from "@/lib/werkgever/samen-tabs";
import { MELDING_BEDRIJF_EN, MELDING_BEDRIJF_NL, type MeldingBedrijfTeksten } from "@/lib/notifications/bedrijf-teksten";
import { AANBRENG_BEDRIJF_TEKSTEN, type AanbrengBedrijfTeksten } from "@/lib/i18n/aanbrengbonus";

// ---------------------------------------------------------------------------
// De bron voor de machinetalen van de losse tabellen van de werkgeversapp (26 dec 2026, eigenaar: "alle talen, elke knop").
// Het woordenboek van de werkgeversapp zelf (lib/i18n/dictionaries.ts) stond al in elke taal; deze tabellen kenden alleen
// Nederlands en Engels: het hulpcentrum, de rondleiding, de startkaart, de namen van de samengevoegde menu-ingangen, de
// meldingen in de bel, "Bedrijf in kaart" en de regel bij een aanmelding via een tip. Nederlands en Engels blijven met de
// hand geschreven in hun eigen bestand; elke andere taal (ook pl, ro, uk) komt uit scripts/talen-motor.mjs --domein
// werkgeverklein, in lib/i18n/gen/werkgeverklein.<taal>.ts. Vaste waarden (id, href, dag, taal) worden niet vertaald.
// De server leest ze via werkgeverKlein() (lib/i18n/werkgeverklein-lader.ts): alle talen tegelijk, dus nooit in de browser.
// ---------------------------------------------------------------------------

export interface WerkgeverKleinDict {
  hulp: HulpTeksten;
  inkaart: InKaartTeksten;
  rondleiding: RondleidingBedrijfTeksten;
  kaart: KaartSjabloon;
  stappen: StapTeksten;
  samen: SamenNamen;
  melding: MeldingBedrijfTeksten;
  aanbreng: AanbrengBedrijfTeksten;
}

export const WERKGEVERKLEIN_DICTS: { nl: WerkgeverKleinDict; en: WerkgeverKleinDict } = {
  nl: {
    hulp: HULP_TEKSTEN_WERKGEVER.nl,
    inkaart: INKAART_TEKSTEN.nl,
    rondleiding: RONDLEIDING_BEDRIJF_TEKSTEN.nl,
    kaart: WERKGEVER_KAART_SJABLOON,
    stappen: WERKGEVER_STAPPEN,
    samen: SAMEN_NAMEN.nl,
    melding: MELDING_BEDRIJF_NL,
    aanbreng: AANBRENG_BEDRIJF_TEKSTEN.nl,
  },
  en: {
    hulp: HULP_TEKSTEN_WERKGEVER.en,
    inkaart: INKAART_TEKSTEN.en,
    rondleiding: RONDLEIDING_BEDRIJF_TEKSTEN.en,
    kaart: WERKGEVER_KAART_SJABLOON_EN,
    stappen: WERKGEVER_STAPPEN_EN,
    samen: SAMEN_NAMEN.en,
    melding: MELDING_BEDRIJF_EN,
    aanbreng: AANBRENG_BEDRIJF_TEKSTEN.en,
  },
};
