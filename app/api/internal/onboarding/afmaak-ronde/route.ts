import { NextResponse } from "next/server";
import { checkInternalToken } from "@/lib/internal-auth";
import { logger } from "@/lib/logger";
import { afmaakRonde } from "@/lib/onboarding/afmaak-ronde";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Eenmalig (27 dec 2026): de herinnering "maak je account af" aan iedereen die nog niet klaar is (lib/onboarding/afmaak-ronde.ts).
// Eigen geheim, zoals elke /api/internal-route.
//   POST /api/internal/onboarding/afmaak-ronde             → droge telling: alleen aantallen, er gaat niets uit
//   POST /api/internal/onboarding/afmaak-ronde?verstuur=1  → verstuurt (hoogstens 40 per keer); per account één keer
// Het antwoord bevat alleen aantallen; er wordt geen id, naam of adres gelogd.
export async function POST(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  const verstuur = new URL(request.url).searchParams.get("verstuur") === "1";
  try {
    const telling = await afmaakRonde({ verstuur });
    logger.info("afmaak-ronde", { verstuur, ...telling });
    return NextResponse.json({ modus: verstuur ? "verstuurd" : "droog", ...telling });
  } catch (e) {
    logger.error("afmaak-ronde mislukt", { soort: e instanceof Error ? e.name : "onbekend" });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Herinneren mislukt." } }, { status: 500 });
  }
}
