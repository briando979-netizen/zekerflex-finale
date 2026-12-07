import { NextResponse } from "next/server";
import { AppError, toErrorBody } from "@/lib/errors";
import { clientIp } from "@/lib/http/request";
import { enforceRateLimit } from "@/lib/rate-limit";
import { bevestigOuder, leesVoorOuder, trekOuderToestemmingIn } from "@/lib/jongeren/ouder";

// POST /api/ouder { actie: "lezen" | "bevestig" | "intrekken", id, code, naam? }: de pagina /ouder voor een ouder of
// voogd van een jongere onder de 16 (lib/jongeren/ouder.ts). Openbaar (de ouder heeft geen account): de code uit de mail
// is het bewijs, staat in de body en nooit in het adres, en is IP-begrensd. Een foute code is 404, geen 403.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    if (Number(request.headers.get("content-length") ?? "0") > 4_000) throw AppError.validation("Dit verzoek is te groot.");
    const ip = clientIp(request);
    await enforceRateLimit({ name: "ouder-toestemming", identifier: ip, limit: 30, windowSeconds: 600, message: "Even te vaak geprobeerd. Probeer het over een paar minuten opnieuw." });
    const body = (await request.json().catch(() => ({}))) as { actie?: unknown; id?: unknown; code?: unknown; naam?: unknown };
    const id = typeof body.id === "string" ? body.id : "";
    const code = typeof body.code === "string" ? body.code : "";
    if (body.actie === "bevestig") {
      return NextResponse.json(await bevestigOuder(id, code, typeof body.naam === "string" ? body.naam : "", ip), { headers: { "Cache-Control": "no-store" } });
    }
    if (body.actie === "intrekken") {
      return NextResponse.json(await trekOuderToestemmingIn(id, code, ip), { headers: { "Cache-Control": "no-store" } });
    }
    const stand = await leesVoorOuder(id, code);
    if (!stand) throw AppError.notFound("Deze link is niet (meer) geldig.");
    return NextResponse.json(stand, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
