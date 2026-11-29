// De proefaccounts van de eigenaar (lib/demo/proef-accounts.ts): één per dashboard. Puur bestand, zodat het beheerscherm
// (client) dezelfde lijst en adressen toont als de server aanmaakt. .test is een gereserveerd testadres: mail blijft in de
// eigen postbus (isReservedTestAddress) en het account telt nergens mee (isTestAccount).

export const PROEF_SOORTEN = ["werker", "personeel", "rijschool", "horeca", "website", "webshop"] as const;
export type ProefSoort = (typeof PROEF_SOORTEN)[number];

export const PROEF_LABEL: Record<ProefSoort, string> = {
  werker: "Werker (werkersapp)",
  personeel: "Bedrijf: personeel inhuren",
  rijschool: "Bedrijf: rijschool",
  horeca: "Bedrijf: horeca",
  website: "Bedrijf: website",
  webshop: "Bedrijf: webshop",
};

export function proefEmail(soort: ProefSoort): string {
  return `proef-${soort}@zekerflex.test`;
}
