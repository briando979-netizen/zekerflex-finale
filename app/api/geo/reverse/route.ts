import { NextResponse } from "next/server";
import { requirePrincipal } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { toErrorBody } from "@/lib/errors";
import { adresBijCoordinaat } from "@/lib/geo/pdok";
import { inNederland } from "@/lib/geo/thuisbasis-plek";
import { plekBijPuntWereld } from "@/lib/geo/wereld-zoek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/geo/reverse?lat=&lon=  — het dichtstbijzijnde adres bij een punt, via
// de PDOK Locatieserver (gratis, geen sleutel; time-out en cache staan in
// lib/geo/pdok.ts). Voor "Gebruik mijn huidige locatie" bij de thuisbasis: de
// postcode komt dan uit het adres. Geen adres in de buurt (of buiten Nederland)
// geeft { result: null }. De coördinaat komt nooit in een log.
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    await enforceRateLimit({
      name: "geo-reverse",
      identifier: p.userId,
      limit: 30,
      windowSeconds: 600,
      message: "Te veel zoekopdrachten. Probeer het over een paar minuten opnieuw.",
    });
    const params = new URL(request.url).searchParams;
    const lat = Number(params.get("lat"));
    const lon = Number(params.get("lon"));
    const plek = inNederland(lat, lon) ? await adresBijCoordinaat(lat, lon) : null;
    if (!plek) {
      // buiten Nederland (of net over de grens, waar PDOK niets heeft): land, postcode en plaats via OpenStreetMap
      // (7 dec 2026, eigenaar: de huidige locatie werkt ook in het buitenland). Zie lib/geo/wereld-zoek.ts.
      const wereld = await plekBijPuntWereld(lat, lon);
      if (!wereld || wereld.land === "NL") return NextResponse.json({ result: null, reden: inNederland(lat, lon) ? "geen-adres" : "buiten-nl" });
      return NextResponse.json({
        result: { label: wereld.naam, lat, lng: lon, postcode: wereld.postcode, plaats: wereld.plaats, soort: "wereld", land: wereld.land },
      });
    }
    return NextResponse.json({
      result: { label: plek.naam, lat: plek.lat, lng: plek.lon, postcode: plek.postcode, plaats: plek.plaats, soort: plek.soort },
    });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
