import { NextResponse } from "next/server";
import { AppError, toErrorBody } from "@/lib/errors";
import { featureEnabled } from "@/lib/flags";
import { clientIp } from "@/lib/http/request";
import { enforceRateLimit } from "@/lib/rate-limit";
import { overdrachtVoorVideo } from "@/lib/kyc/overdracht";
import { verwerkVideoFormulier } from "@/lib/kyc/video/verwerk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/id-overdracht/video: de video-opname van de telefoon bij "Verder op je telefoon" (lib/kyc/video, 17 dec 2026).
// De opname gebeurt op het toestel waar de camera loopt, dus de telefoon stuurt hem zelf in. Openbaar met de eenmalige
// code én het toesteltoken van het toestel dat de link als eerste opende (zoals /api/id-overdracht/klaar), IP-begrensd.
// De video komt onder het account van de laptop; hij wordt naast het inleveren verstuurd en mag na "klaar" nog aankomen
// zolang de laptop de overdracht niet heeft afgerond.
export async function POST(request: Request): Promise<NextResponse> {
  try {
    await enforceRateLimit({ name: "id-overdracht-video", identifier: clientIp(request), limit: 60, windowSeconds: 600 });
    if (!(await featureEnabled("id-video").catch(() => false))) return NextResponse.json({ ok: true, bewaard: false, afgekapt: false });
    const form = await request.formData().catch(() => {
      throw AppError.validation("Verstuur de opname als multipart/form-data");
    });
    const code = form.get("code");
    const toestel = form.get("toestel");
    const eigenaar = typeof code === "string" && code.length >= 10 && code.length <= 120 ? await overdrachtVoorVideo(code, typeof toestel === "string" ? toestel : null) : null;
    if (!eigenaar) throw AppError.notFound("Deze link is niet (meer) geldig, of al gebruikt.");
    return NextResponse.json(await verwerkVideoFormulier(form, eigenaar.userId));
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
