import { BASIS_LOCALES, type BasisLocale } from "@/lib/i18n/config";
import { maakDomein } from "@/lib/i18n/domein";
import { WERKERKLEIN_LADERS } from "@/lib/i18n/gen/werkerklein-index";
import { UITZEND_AANVRAAG_TEKSTEN, type UitzendAanvraagTeksten } from "@/lib/i18n/uitzend-aanvraag";
import { NIVEAU_LABELS, RICHTING_LABELS, type OpleidingNiveau, type OpleidingRichting } from "@/lib/onboarding/opleiding";

// ---------------------------------------------------------------------------
// Twee kleine tabellen die de browser zelf kiest (29 nov 2026): de namen van opleidingsniveaus en studierichtingen
// (components/app/OpleidingProfiel.tsx, OpleidingSheets.tsx) en het venster "Vraag uitzendcontract aan"
// (components/app/UitzendAanvraagSheet.tsx). De vijf handgemaakte talen staan in hun eigen bestand; een machinetaal komt uit
// lib/i18n/gen/werkerklein.<taal>.ts en laadt pas als iemand hem kiest (lib/i18n/domein.ts, useDomein). Puur: ook de client.
// ---------------------------------------------------------------------------

export interface WerkerKleinDict {
  niveau: Record<OpleidingNiveau, string>;
  richting: Record<OpleidingRichting, string>;
  uitzendAanvraag: UitzendAanvraagTeksten;
}

export const WERKERKLEIN_DICTS = Object.fromEntries(
  BASIS_LOCALES.map((l) => [l, { niveau: NIVEAU_LABELS[l], richting: RICHTING_LABELS[l], uitzendAanvraag: UITZEND_AANVRAAG_TEKSTEN[l] }]),
) as Record<BasisLocale, WerkerKleinDict>;

export const WERKERKLEIN = maakDomein(WERKERKLEIN_DICTS, WERKERKLEIN_LADERS);
