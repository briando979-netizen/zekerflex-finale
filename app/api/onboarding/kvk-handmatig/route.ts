import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { vraagKvkHandmatig } from "@/lib/kvk/verzoek-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  kvkNumber: z.string().trim().max(20),
  reden: z.string().trim().max(20).optional(),
});

// POST /api/onboarding/kvk-handmatig { kvkNumber, reden }
// Stap 3 van de aanmelding (components/app/OnboardingForm.tsx): de automatische KVK-controle lukte niet en de werker kiest
// "Met de hand laten controleren en verder". Het verzoek komt in Beheer → KVK-controle en de beheerders krijgen een push
// (lib/kvk/verzoek-server.ts). Reageren op klussen wacht nog steeds op een geldige KVK (lib/fiscal/eligibility.ts).
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    await enforceRateLimit({
      name: "onboarding-kvk-handmatig",
      identifier: principal.userId,
      limit: 10,
      windowSeconds: 3600,
      message: "Je hebt dit vaak gevraagd. We hebben je verzoek al; probeer het over een uur opnieuw als het nodig is.",
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw AppError.validation("Vul een KVK-nummer van 8 cijfers in.");
    const { verzoek, alGeldig } = await vraagKvkHandmatig({ userId: principal.userId, kvkNumber: parsed.data.kvkNumber, reden: parsed.data.reden });
    return NextResponse.json({ ok: true, alGeldig, reden: verzoek?.reden ?? null });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
