import { createPrivateKey } from "node:crypto";
import { es256Jwt, leesP8 } from "@/lib/apple/sleutel";

// ---------------------------------------------------------------------------
// De Apple-kaart (MapKit JS) op de kleine kaarten: de sleutel uit de omgeving en het
// toegangsbewijs (JWT) dat de browser aan Apple laat zien. Zonder sleutel geeft
// mapsConfig() null en blijft alles bij onze eigen kaart. De vlag 'apple-kaart'
// (lib/flags) komt daar bovenop (app/api/kaart/apple/route.ts).
// Kop en inhoud volgens Apple, "Creating and using tokens with Maps Server API":
// alg/kid/typ, en iss (Team ID), iat, exp, scope "mapkit_js" en origin (domein).
// ---------------------------------------------------------------------------

export interface MapsConfig {
  teamId: string;
  keyId: string;
  /** de .p8-sleutel als PEM */
  sleutel: string;
}

/** Hoe lang een toegangsbewijs geldt; MapKit JS vraagt daarna vanzelf een nieuw. */
export const MAPS_TOKEN_SECONDEN = 30 * 60;

export function mapsConfig(): MapsConfig | null {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  const keyId = process.env.APPLE_MAPS_KEY_ID?.trim();
  const sleutel = leesP8(process.env.APPLE_MAPS_KEY_P8 ?? "");
  if (!teamId || !keyId || !sleutel) return null;
  return { teamId, keyId, sleutel };
}

/** Het toegangsbewijs voor één domein (zonder https://). */
export function mapsToken(config: MapsConfig, domein: string, nu: number = Date.now()): string {
  const iat = Math.floor(nu / 1000);
  return es256Jwt(
    createPrivateKey(config.sleutel),
    config.keyId,
    { iss: config.teamId, iat, exp: iat + MAPS_TOKEN_SECONDEN, scope: "mapkit_js", origin: domein },
    "JWT",
  );
}

/** De domeinen waarvoor we een bewijs tekenen: de eigen site en wat APP_BASE_URL noemt. */
function eigenDomeinen(): string[] {
  const lijst = ["zekerflex.com", "www.zekerflex.com"];
  try {
    const eigen = new URL(process.env.APP_BASE_URL?.trim() ?? "").hostname.toLowerCase();
    if (eigen && !lijst.includes(eigen)) lijst.push(eigen);
  } catch {
    // geen of een kapotte APP_BASE_URL: alleen de vaste domeinen
  }
  return lijst;
}

/**
 * Het domein waarop de bezoeker zit, als het een eigen domein is; anders null. Achter Caddy is request.url
 * app:3000, dus de echte host komt uit X-Forwarded-Host of Host (zelfde regel als lib/rijschool/herkomst.ts).
 */
export function eigenDomeinVan(headers: Headers): string | null {
  const ruw = headers.get("x-forwarded-host")?.split(",")[0] ?? headers.get("host");
  const domein = ruw?.trim().toLowerCase().replace(/:\d+$/, "");
  return domein && eigenDomeinen().includes(domein) ? domein : null;
}
