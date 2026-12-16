import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De vaste zinnen van /bijbaan en /bijbaan/<stad> die in lib/seo-bijbaan.ts staan (29 nov 2026). Het zoekscript voor de site-vertaling
// (scripts/site-teksten.mjs) leest lib/seo-*.ts niet, dus staan ze hier nog eens met vt("…"); components/marketing/BijbaanLanding.tsx
// zet ze door tx(…). tests/bijbaan-teksten.test.ts bewaakt dat ze letterlijk gelijk blijven aan de bron (anders blijft de zin Nederlands).
// De tekst die per stad verschilt (kop, intro, vragen, cijfers) staat hier niet: die is geen vaste zin.
// ---------------------------------------------------------------------------

export const BIJBAAN_VASTE_TEKSTEN = {
  hint: vt("Ben je 16 of 17?"),
  jongerenLink: vt("Laat je e-mailadres achter"),
  start: vt("Start vandaag"),
  app: vt("Download de app"),
  cta: vt("Meld je gratis aan en kies zelf op welke diensten je reageert."),
} as const;

/** De drie stappen van "Zo begin je": [kop, uitleg], in dezelfde volgorde als BIJBAAN_STAPPEN. */
export const BIJBAAN_STAPPEN_TEKSTEN: readonly (readonly [string, string])[] = [
  [vt("Meld je aan"), vt("Via de website of de app. Aanmelden is gratis.")],
  [vt("Kies hoe je werkt"), vt("Met een KVK-nummer of EU-btw-nummer als zzp'er, of zonder die twee als uitzendkracht via een aangesloten uitzendbureau.")],
  [vt("Reageer op diensten"), vt("Je ziet vooraf het uurtarief en de reistijd. De opdrachtgever kiest wie hij inroostert.")],
];
