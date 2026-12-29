// ---------------------------------------------------------------------------
// Staat de sleutel voor de Apple-kaart in de omgeving? Apart en puur (alleen
// process.env): lib/security/csp.ts wordt door de middleware geladen en mag
// niets van node:crypto meenemen. Het echte nakijken en tekenen: lib/apple/kaart.ts.
// ---------------------------------------------------------------------------

export function appleKaartSleutelStaat(): boolean {
  const e = process.env;
  return Boolean(e.APPLE_TEAM_ID?.trim() && e.APPLE_MAPS_KEY_ID?.trim() && e.APPLE_MAPS_KEY_P8?.trim());
}
