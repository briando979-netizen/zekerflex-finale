import { NextResponse } from "next/server";
import { checkInternalToken } from "@/lib/internal-auth";
import { recordCronRun } from "@/lib/metrics";
import { logger } from "@/lib/logger";
import { ruimVideosOp } from "@/lib/kyc/video/opslag";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Cron (elk uur): de video's van de ID-controle (lib/kyc/video) wissen waarvan de bewaartermijn voorbij is: 30 dagen na
// goedkeuring, 180 dagen na afwijzing, 60 dagen als er nog niet naar gekeken is, 7 dagen zonder ingediende controle.
// Een eigen ronde; de AVG-opschoonronde (lib/privacy/sweep.ts) blijft zoals hij was. Eigen shared-secret auth.
async function handle(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  }
  try {
    const uit = await ruimVideosOp();
    recordCronRun("video-opruimen", true);
    return NextResponse.json(uit);
  } catch (err) {
    recordCronRun("video-opruimen", false);
    logger.error("video-opruimen mislukt", { error: (err as Error).message });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Opruimen mislukt" } }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
