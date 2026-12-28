import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/http/request";
import { jsonError } from "@/lib/http/errors";
import { MAX_FOTO_TEKENS, geldigeFoto } from "@/lib/vision/waarde";
import { schatMetAi } from "@/lib/vision/schat-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/vision/schat — XR Vision (/vision): één foto van één voorwerp → wat het is en wat het tweedehands opbrengt.
// Openbaar (de pagina werkt zonder account), dus: eerst de grootte (422, vóór het lezen), dan een limiet per IP, en de
// foto alleen als kleine data-URL. De foto wordt niet bewaard en niet gelogd.
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const lengte = Number(request.headers.get("content-length") ?? "0");
    if (!Number.isFinite(lengte) || lengte <= 0 || lengte > MAX_FOTO_TEKENS + 2_000) {
      throw AppError.validation("De foto is te groot. Probeer het opnieuw met een kleinere foto.");
    }
    await enforceRateLimit({
      name: "xr-vision-schat",
      identifier: clientIp(request),
      // sinds 28 dec schat de pagina elk voorwerp op de lijst vanzelf: ruimer dan één klik per voorwerp
      limit: 60,
      windowSeconds: 3600,
      failOpen: true,
      message: "Je hebt veel foto's laten schatten. Probeer het over een uur opnieuw; de schatting voor dit soort voorwerp blijft gewoon werken.",
    });
    const body: unknown = await request.json().catch(() => null);
    const b = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    if (!geldigeFoto(b.foto)) throw AppError.validation("Stuur één foto (JPEG, PNG of WebP).");
    const hint = typeof b.hint === "string" ? b.hint.replace(/\s+/g, " ").trim().slice(0, 60) : null;
    const schatting = await schatMetAi(b.foto, hint || null);
    if (!schatting) {
      return NextResponse.json({ ok: false, reden: "De AI kon dit voorwerp nu niet schatten. De schatting voor dit soort voorwerp blijft staan." });
    }
    return NextResponse.json({ ok: true, schatting });
  } catch (err) {
    return jsonError(err);
  }
}
