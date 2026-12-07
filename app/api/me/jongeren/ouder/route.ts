import { NextResponse } from "next/server";
import { AppError, toErrorBody } from "@/lib/errors";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { featureEnabled } from "@/lib/flags";
import { JONGEREN_VLAG } from "@/lib/jongeren/vlag";
import { ouderStand, vraagOuderToestemming } from "@/lib/jongeren/ouder";

// GET  /api/me/jongeren/ouder: heb ik toestemming van een ouder nodig, en hoe staat het ermee.
// POST /api/me/jongeren/ouder { naam, email }: toestemming aanvragen; de ouder krijgt een mail met een eigen link.
// Alleen met de vlag jongeren-werk; zonder die vlag kan niemand onder de 18 zich aanmelden.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    requireRole(p, "FREELANCER");
    if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) return NextResponse.json({ status: "niet-nodig", naam: null, email: null }, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json(await ouderStand(p.userId), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    requireRole(p, "FREELANCER");
    if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) throw AppError.notFound();
    // hooguit zes pogingen per dag (een tikfout telt mee): de ouder mag hier niet mee worden lastiggevallen
    await enforceRateLimit({ name: "me-jongeren-ouder", identifier: p.userId, limit: 6, windowSeconds: 86_400, message: "Je hebt het vandaag al zes keer geprobeerd. Probeer het morgen opnieuw." });
    const body = (await request.json().catch(() => ({}))) as { naam?: unknown; email?: unknown };
    const stand = await vraagOuderToestemming(p.userId, typeof body.naam === "string" ? body.naam : "", typeof body.email === "string" ? body.email : "");
    return NextResponse.json(stand, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
