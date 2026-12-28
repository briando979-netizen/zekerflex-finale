import { NextResponse } from "next/server";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { featureEnabled } from "@/lib/flags";
import { enforceRateLimit } from "@/lib/rate-limit";
import { verwerkVideoFormulier } from "@/lib/kyc/video/verwerk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/onboarding/video: één segment van de video-opname van de ID-controle (lib/kyc/video, 17 dec 2026). Alleen de
// ingelogde werker zelf, voor zijn eigen lopende controle (de sessie is een UUID uit zijn browser en staat onder zijn userId:
// een ander kan er niet bij). De browser stuurt dit naast het indienen (/api/onboarding): het indienen wacht er nooit op en
// mislukt er nooit door. De inhoud moet echt een video zijn, binnen de grenzen van lib/kyc/video/regels.ts. Staat de vlag
// id-video uit, dan wordt niets bewaard en krijgt de browser toch "ok": een pagina die nog open stond, moet niet gaan klagen.
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    await enforceRateLimit({ name: "id-video", identifier: principal.userId, limit: 80, windowSeconds: 600 });
    if (!(await featureEnabled("id-video").catch(() => false))) return NextResponse.json({ ok: true, bewaard: false, afgekapt: false });
    const form = await request.formData().catch(() => {
      throw AppError.validation("Verstuur de opname als multipart/form-data");
    });
    return NextResponse.json(await verwerkVideoFormulier(form, principal.userId));
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
