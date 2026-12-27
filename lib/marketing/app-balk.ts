// De balk "Download de ZekerFlex-app" helemaal bovenaan de site (27 dec 2026, eigenaar: "boven de pagina als je de website
// bekijkt download de app"). Puur en browser-veilig: de server kiest met de browsergegevens welke knop past
// (components/marketing/AppBalk.tsx), het clientdeel onthoudt het wegklikken (components/marketing/AppBalkKlient.tsx).

/** Wegklikken onthoudt de browser zoveel dagen in deze cookie; de server toont de balk dan niet meer (geen flits bij het laden). */
export const APPBALK_COOKIE = "zf_appbalk";
export const APPBALK_DAGEN = 30;

export type Apparaat = "iphone" | "android" | "computer";

/**
 * Welk apparaat de bezoeker gebruikt, uit de User-Agent: een iPhone krijgt de App Store, een Android-telefoon de uitnodiging
 * (/app), een computer beide. Een iPad met iPadOS doet zich voor als een Mac en krijgt dus ook beide knoppen.
 */
export function apparaatVan(ua: string | null | undefined): Apparaat {
  const u = ua ?? "";
  if (/\b(iPhone|iPad|iPod)\b/.test(u)) return "iphone";
  if (/\bAndroid\b/i.test(u)) return "android";
  return "computer";
}

/** Op /app (de pagina over de apps zelf) staan de knoppen al groot in beeld: daar geen balk. */
export function balkOpPad(pad: string | null | undefined): boolean {
  return !/^\/app(\/|$)/.test(pad ?? "");
}
