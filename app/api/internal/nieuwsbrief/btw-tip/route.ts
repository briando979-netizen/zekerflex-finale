import { NextResponse } from "next/server";
import { checkInternalToken } from "@/lib/internal-auth";
import { logger } from "@/lib/logger";
import { meldBtwTip } from "@/lib/newsletter/btw-tip-melding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Eenmalig (30 dec 2026): de tip aan uitzendkrachten van 18 jaar en ouder dat ze met een KVK-inschrijving (btw-nummer of KOR)
// op meer klussen kunnen reageren, in hun taal (lib/newsletter/btw-tip-melding.ts). Eigen geheim, zoals elke /api/internal-route.
//   POST /api/internal/nieuwsbrief/btw-tip             → droge telling: alleen aantallen (per taal en per reden van overslaan), er gaat niets uit
//   POST /api/internal/nieuwsbrief/btw-tip?verstuur=1  → verstuurt (hoogstens 40 per keer); per werker één keer; herhaal tot "teMelden" 0 is
// Zonder body. Het antwoord bevat alleen aantallen; er wordt geen id, naam of adres gelogd. Twee aanroepen tegelijk kan niet (409).
export async function POST(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  const verstuur = new URL(request.url).searchParams.get("verstuur") === "1";
  try {
    const telling = await meldBtwTip({ verstuur });
    logger.info("btw-tip-nieuwsbrief", { verstuur, ...telling });
    if (telling.bezig) return NextResponse.json({ error: { code: "CONFLICT", message: "Er loopt al een aanroep." } }, { status: 409 });
    return NextResponse.json({ modus: verstuur ? "verstuurd" : "droog", ...telling });
  } catch (e) {
    logger.error("btw-tip-nieuwsbrief mislukt", { soort: e instanceof Error ? e.name : "onbekend" });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Melden mislukt." } }, { status: 500 });
  }
}
