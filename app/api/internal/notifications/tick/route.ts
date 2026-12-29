import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { checkInternalToken } from "@/lib/internal-auth";
import { recordCronRun } from "@/lib/metrics";
import { sweepWorkerPushes } from "@/lib/notifications/worker-push";
import { herinnerGesprekken } from "@/lib/sollicitaties/herinnering";
import { zakenRonde } from "@/lib/zaken/analyse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Werknemer pushes (uitgekozen, morgen/over 2 uur/nu-herinneringen, gegevens
// invullen). Runs from this cron AND, throttled, from every notifications poll
// (lib/notifications/worker-push.ts maybeSweepWorkerPushes) — the cron is the
// safety net for quiet periods. An uptime pinger may call it more often.
async function handle(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  }
  try {
    const result = await sweepWorkerPushes();
    recordCronRun("worker-push-sweep", true);
    // de klantenservice: stille zaken sluiten en afgeronde zaken beoordelen; een fout hier raakt de meldingen niet
    const zaken = await zakenRonde().catch((err: unknown) => {
      logger.warn("zakenronde mislukt", { error: err instanceof Error ? err.message : String(err) });
      return null;
    });
    // een seintje aan de beheerders een half uur vóór een sollicitatiegesprek (Beheer → Sollicitaties)
    const gesprekken = await herinnerGesprekken().catch((err: unknown) => {
      logger.warn("gespreksherinnering mislukt", { error: err instanceof Error ? err.message : String(err) });
      return null;
    });
    return NextResponse.json({ ok: true, ...result, zaken, gesprekken });
  } catch (err) {
    recordCronRun("worker-push-sweep", false);
    logger.error("worker push sweep failed", { error: (err as Error).message });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Sweep failed" } }, { status: 500 });
  }
}

export const GET = handle;
