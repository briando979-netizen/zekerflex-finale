import { NextResponse } from "next/server";
import { checkInternalToken } from "@/lib/internal-auth";
import { logger } from "@/lib/logger";
import { recordCronRun } from "@/lib/metrics";
import { ROOSTER_SYNC_JOB, roosterRonde } from "@/lib/rooster/ronde";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 100;

// Elke 5 minuten (deploy/cron/entrypoint.sh): open diensten uit roostersoftware ophalen en verwerken (lib/rooster/ronde.ts).
// Met de vlag rooster-koppeling uit doet hij niets; ook dat telt als een geslaagde run. Een fout bij één bedrijf (verkeerde
// sleutel, Shiftbase onbereikbaar) is geen storing van deze taak: die staat bij de koppeling zelf.
async function handle(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  try {
    const uit = await roosterRonde();
    // alleen aantallen, nooit een sleutel of naam
    logger.info("rooster-ronde", { aan: uit.aan, koppelingen: uit.koppelingen, gedaan: uit.gedaan, fouten: uit.fouten, ...uit.totaal });
    recordCronRun(ROOSTER_SYNC_JOB, true);
    return NextResponse.json(uit);
  } catch (e) {
    logger.error("rooster-ronde: vastgelopen", { soort: e instanceof Error ? e.name : "onbekend" });
    recordCronRun(ROOSTER_SYNC_JOB, false);
    return NextResponse.json({ error: { code: "INTERNAL", message: "De roosterronde is mislukt." } }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
