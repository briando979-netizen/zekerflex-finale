import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { checkInternalToken } from "@/lib/internal-auth";
import { recordCronRun } from "@/lib/metrics";
import { sweepMilestoneReminders } from "@/lib/worker/milestone-push";
import { syncWorkerStats } from "@/lib/worker/stats-sync";
import { aanbrengRonde } from "@/lib/rewards/aanbrengbonus-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Dagelijkse werker-taak: administratie-herinneringen (btw-deadline,
// urencriterium, KOR) en de profielcijfers bijwerken (lib/worker/stats-sync).
// Plus het vangnet van de aanbrengbonus (10 dec 2026, lib/rewards/aanbrengbonus-server.ts): elk aangebracht bedrijf dat nog
// loopt opnieuw tellen, voor een goedkeuring die buiten approveTimesheet om ging of een controle die toen mislukte.
async function handle(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  }
  // Los van de herinneringen: een fout in de één houdt de ander niet tegen.
  let stats: Awaited<ReturnType<typeof syncWorkerStats>> | { error: string };
  try {
    stats = await syncWorkerStats();
    recordCronRun("worker-stats", true);
  } catch (err) {
    recordCronRun("worker-stats", false);
    logger.error("worker stats sync failed", { error: (err as Error).message });
    stats = { error: "Stats sync failed" };
  }
  // los van de rest: een fout in de aanbrengbonus houdt de herinneringen niet tegen (en andersom)
  let aanbreng: Awaited<ReturnType<typeof aanbrengRonde>> | { error: string };
  try {
    aanbreng = await aanbrengRonde();
  } catch (err) {
    logger.error("aanbrengbonus-ronde mislukt", { error: (err as Error).message });
    aanbreng = { error: "Aanbrengbonus failed" };
  }
  try {
    const result = await sweepMilestoneReminders();
    recordCronRun("worker-milestones", true);
    return NextResponse.json({ ok: true, ...result, stats, aanbreng });
  } catch (err) {
    recordCronRun("worker-milestones", false);
    logger.error("milestone sweep failed", { error: (err as Error).message });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Sweep failed" }, stats, aanbreng }, { status: 500 });
  }
}

export const GET = handle;
