// ---------------------------------------------------------------------------
// De voordeur voor bedrijven (masterplan Fase 1, 11 nov): "Wat wil je doen?" bovenaan /bedrijven,
// drie tegels met foto, één per product/dashboard. Teksten en links komen uit het aanbod
// (lib/marketing/aanbod.ts) zodat er niets dubbel staat; de foto's uit de fotobibliotheek
// (lib/marketing/fotos.ts). Puur: tests/voordeur.test.ts controleert dat alles bestaat.
// 7 dec 2026 (eigenaar: horeca en rijschool moeten weg): de tegels Horeca en Rijschool zijn weg, net als die
// producten in het aanbod. De soorten zelf blijven in WERKRUIMTES bestaan voor bewaarde keuzes van bedrijven.
// ---------------------------------------------------------------------------
import { aanbodHref, AANBOD } from "@/lib/marketing/aanbod";
import { FOTOS, fotoPad } from "@/lib/marketing/fotos";
import { NIET_FLEXWERK_SOORTEN } from "@/lib/marketing/flexwerk-only";
import type { Werkruimte } from "@/lib/werkgever/werkruimte";
import { vt } from "@/lib/i18n/site";

export interface VoordeurTegel {
  soort: Werkruimte;
  titel: string;
  /** één regel uit het aanbod */
  regel: string;
  foto: { pad: string; alt: string };
  /** aanmelden voor dit product (maakt het dashboard aan) */
  startHref: string;
  /** de aanbodpagina van dit product */
  meerHref: string;
}

/** Welk aanbod-onderdeel bij welk dashboard hoort, en welke foto. */
const TEGELS: { soort: Werkruimte; titel: string; slug: string; foto: string }[] = [
  { soort: "personeel", titel: vt("Personeel"), slug: "flexwerkers-inhuren", foto: "campagne-rooster" },
  { soort: "website", titel: vt("Website"), slug: "website", foto: "campagne-webwinkel" },
  { soort: "webshop", titel: vt("Webshop"), slug: "webshop", foto: "campagne-vouwen" },
];

export const startHrefVoor = (soort: Werkruimte): string => `/register?type=bedrijf&dashboard=${soort}`;

// alleenFlexwerk: vlag `publiek-alleen-flexwerk` — dan alleen de flexwerk-tegel (personeel); de product-dashboards vallen weg.
export function voordeurTegels(alleenFlexwerk = false): VoordeurTegel[] {
  const uit: VoordeurTegel[] = [];
  for (const t of TEGELS) {
    if (alleenFlexwerk && NIET_FLEXWERK_SOORTEN.includes(t.soort)) continue;
    const item = AANBOD.find((a) => a.slug === t.slug);
    const foto = FOTOS.find((f) => f.slug === t.foto);
    if (!item || !foto) continue;
    uit.push({ soort: t.soort, titel: t.titel, regel: item.kort, foto: { pad: fotoPad(foto), alt: foto.alt }, startHref: startHrefVoor(t.soort), meerHref: aanbodHref(item) });
  }
  return uit;
}
