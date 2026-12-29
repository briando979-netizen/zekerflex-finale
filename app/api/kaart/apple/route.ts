import { NextResponse } from "next/server";
import { eigenDomeinVan, mapsConfig, mapsToken } from "@/lib/apple/kaart";
import { toErrorBody } from "@/lib/errors";
import { featureEnabled } from "@/lib/flags";
import { clientIp } from "@/lib/http/request";
import { getLocale } from "@/lib/i18n/server";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KOP = { "Cache-Control": "private, no-store" };
const uit = () => NextResponse.json({ aan: false }, { headers: KOP });

/**
 * GET /api/kaart/apple: mag deze pagina de Apple-kaart tekenen? Openbaar (valt onder /api/kaart), IP-begrensd.
 * Zonder sleutel, met de vlag 'apple-kaart' uit of op een vreemd domein: { aan: false } en de browser houdt
 * onze eigen kaart. Anders een toegangsbewijs van een half uur voor dit domein, en de taal van de bezoeker.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const config = mapsConfig();
    if (!config || !(await featureEnabled("apple-kaart"))) return uit();
    const domein = eigenDomeinVan(request.headers);
    if (!domein) return uit();
    await enforceRateLimit({ name: "kaart-apple", identifier: clientIp(request), limit: 120, windowSeconds: 600 });
    return NextResponse.json({ aan: true, token: mapsToken(config, domein), taal: await getLocale() }, { headers: KOP });
  } catch (err) {
    const { status, body, headers } = toErrorBody(err);
    return NextResponse.json(body, { status, headers: { ...headers, ...KOP } });
  }
}
