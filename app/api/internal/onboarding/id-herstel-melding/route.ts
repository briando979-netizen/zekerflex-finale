import { NextResponse } from "next/server";
import { checkInternalToken } from "@/lib/internal-auth";
import { logger } from "@/lib/logger";
import { meldIdHerstel } from "@/lib/onboarding/id-herstel-melding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Eenmalig (16 dec 2026): de mail "je ID-controle werkt weer" (lib/onboarding/id-herstel-melding.ts). Eigen geheim, zoals elke
// /api/internal-route.
//   POST /api/internal/onboarding/id-herstel-melding             → droge telling: alleen aantallen, er gaat niets uit
//   POST /api/internal/onboarding/id-herstel-melding?verstuur=1  → verstuurt (hoogstens 40 per keer); per werker één keer
// Body (optioneel): { "persoonlijk": ["<userId>", …] } = de werkers die vastliepen (krijgen de persoonlijke mail met excuses).
// Het antwoord bevat alleen aantallen; er wordt geen id, naam of adres gelogd.
const MAX_BODY = 20_000;

export async function POST(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  const lengte = Number(request.headers.get("content-length") ?? "0");
  if (lengte > MAX_BODY) return NextResponse.json({ error: { code: "VALIDATION", message: "Te groot." } }, { status: 422 });
  let persoonlijk: string[] = [];
  const tekst = await request.text().catch(() => "");
  if (tekst.length > MAX_BODY) return NextResponse.json({ error: { code: "VALIDATION", message: "Te groot." } }, { status: 422 });
  if (tekst.trim()) {
    try {
      const body = JSON.parse(tekst) as { persoonlijk?: unknown };
      if (Array.isArray(body.persoonlijk)) persoonlijk = body.persoonlijk.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 64).slice(0, 500);
    } catch {
      return NextResponse.json({ error: { code: "VALIDATION", message: "Geen geldige JSON." } }, { status: 422 });
    }
  }
  const verstuur = new URL(request.url).searchParams.get("verstuur") === "1";
  try {
    const telling = await meldIdHerstel({ verstuur, persoonlijk });
    logger.info("id-herstel-melding", { verstuur, ...telling });
    return NextResponse.json({ modus: verstuur ? "verstuurd" : "droog", ...telling });
  } catch (e) {
    logger.error("id-herstel-melding mislukt", { soort: e instanceof Error ? e.name : "onbekend" });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Melden mislukt." } }, { status: 500 });
  }
}
