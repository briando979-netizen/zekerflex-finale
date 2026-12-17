import { NextResponse } from "next/server";
import { z } from "zod";
import { withAdminAccess } from "@/lib/auth/handlers";
import { opnieuwBeoordelen } from "@/lib/onboarding/id-opnieuw-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// `droog` staat standaard AAN: zonder dat je het uitdrukkelijk uitzet verandert er niets.
const schema = z.object({ droog: z.boolean().default(true), userId: z.string().trim().min(1).max(64).optional() });

// POST /api/admin/id-controles/opnieuw — de wachtende eigen ID-controles (of die van één gebruiker, met userId) opnieuw door de
// automaat halen met de regels van nu (lib/onboarding/id-opnieuw.ts). Droge proef: alleen tellen. Echt: alleen GOEDKEUREN wat
// nu aan alle regels voldoet, vastgelegd in het auditlogboek; wat blijft wachten krijgt zijn redenen terug. Alleen PLATFORM_ADMIN.
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const { droog, userId } = schema.parse(await request.json().catch(() => ({})));
  const rapport = await opnieuwBeoordelen({ droog, userId, actorUserId: principal.userId, actorEmail: principal.email });
  return NextResponse.json(rapport);
});
