// ---------------------------------------------------------------------------
// "Hoe ken je ZekerFlex?" op het profiel van de werker (30 nov 2026, eigenaar: "allen hoe ken je zekerflex"). Optioneel,
// geen onderdeel van de onboarding (eigenaar 13 nov: "veel te veel vragen"). Puur: de keuzes en hun teksten in de vijf
// talen van de werkersapp; de opslag staat in lib/profile/bekend-via-opslag.ts.
// ---------------------------------------------------------------------------

export const BEKEND_VIA = ["vrienden", "zoeken", "social", "uitzendbureau", "flexplatform", "anders"] as const;
export type BekendVia = (typeof BEKEND_VIA)[number];

export type BekendViaTaal = "nl" | "en" | "pl" | "ro" | "uk";

export function isBekendVia(v: unknown): v is BekendVia {
  return typeof v === "string" && (BEKEND_VIA as readonly string[]).includes(v);
}

/** De taal van de werkersapp; onbekend valt terug op Engels. */
export function bekendViaTaal(locale: string): BekendViaTaal {
  return locale === "nl" || locale === "pl" || locale === "ro" || locale === "uk" ? locale : "en";
}

export const BEKEND_VIA_TEKST: Record<BekendViaTaal, { vraag: string; kiesIets: string; fout: string; opties: Record<BekendVia, string> }> = {
  nl: {
    vraag: "Hoe ken je ZekerFlex?",
    kiesIets: "Maak een keuze",
    fout: "Dat is niet opgeslagen. Probeer het opnieuw.",
    opties: { vrienden: "Via vrienden of kennissen", zoeken: "Via Google of zoeken op internet", social: "Via social media", uitzendbureau: "Via een uitzendbureau", flexplatform: "Via een ander flexplatform", anders: "Anders" },
  },
  en: {
    vraag: "How did you hear about ZekerFlex?",
    kiesIets: "Choose one",
    fout: "That was not saved. Please try again.",
    opties: { vrienden: "Through friends or acquaintances", zoeken: "Through Google or internet search", social: "Through social media", uitzendbureau: "Through a staffing agency", flexplatform: "Through another flex platform", anders: "Other" },
  },
  pl: {
    vraag: "Skąd znasz ZekerFlex?",
    kiesIets: "Wybierz",
    fout: "Nie zapisano. Spróbuj ponownie.",
    opties: { vrienden: "Od znajomych", zoeken: "Z Google lub wyszukiwania w internecie", social: "Z mediów społecznościowych", uitzendbureau: "Od agencji pracy", flexplatform: "Z innej platformy flex", anders: "Inne" },
  },
  ro: {
    vraag: "De unde cunoști ZekerFlex?",
    kiesIets: "Alege",
    fout: "Nu s-a salvat. Încearcă din nou.",
    opties: { vrienden: "Prin prieteni sau cunoscuți", zoeken: "Prin Google sau căutare pe internet", social: "Prin rețele sociale", uitzendbureau: "Prin o agenție de muncă temporară", flexplatform: "Prin altă platformă flex", anders: "Altceva" },
  },
  uk: {
    vraag: "Звідки ви знаєте ZekerFlex?",
    kiesIets: "Оберіть",
    fout: "Не збережено. Спробуйте ще раз.",
    opties: { vrienden: "Від друзів або знайомих", zoeken: "Через Google або пошук в інтернеті", social: "Через соцмережі", uitzendbureau: "Через кадрове агентство", flexplatform: "Через іншу флекс-платформу", anders: "Інше" },
  },
};
