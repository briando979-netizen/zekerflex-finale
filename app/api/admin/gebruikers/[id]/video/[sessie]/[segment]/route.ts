import { AppError } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";
import { claimIdempotency } from "@/lib/redis";
import { leesSegment } from "@/lib/kyc/video/opslag";
import { isVideoSessie, leesRange } from "@/lib/kyc/video/regels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/gebruikers/<id>/video/<sessie>/<segment>: één segment van de video-opname van een ID-controle (lib/kyc/video,
// 17 dec 2026), voor de beoordelaar in Admin → Gebruikers. Alleen PLATFORM_ADMIN. De bestanden staan versleuteld (nooit een
// openbare URL); hier worden ze ontsleuteld en gestreamd, met Range-ondersteuning zodat afspelen op iPhone werkt (Safari
// vraagt eerst "bytes=0-1"). Elke keer kijken komt in het auditlogboek, met wie en wanneer; één keer afspelen geeft één regel
// (de vervolgverzoeken van dezelfde speler, "bytes=1000-", tellen niet mee, en dezelfde beheerder bij hetzelfde segment
// binnen twee minuten ook niet).
export const GET = withAdminAccess<{ id: string; sessie: string; segment: string }>(["PLATFORM_ADMIN"], async (request, { params, principal }) => {
  const n = Number(params.segment);
  if (!isVideoSessie(params.sessie) || !Number.isInteger(n) || n < 1) throw AppError.notFound("Deze video is er niet.");
  const seg = await leesSegment(params.id, params.sessie, n);
  if (!seg) throw AppError.notFound("Deze video is er niet (meer): na de bewaartermijn wordt hij gewist.");

  const grootte = seg.bytes.length;
  const range = leesRange(request.headers.get("range"), grootte);
  if (range === "ongeldig") return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${grootte}`, "Cache-Control": "private, no-store" } });

  if (range === null || range.start === 0) {
    const nieuw = await claimIdempotency(`id-video-bekeken:${principal.userId}:${params.sessie}:${n}`, 120).catch(() => true);
    if (nieuw) {
      await recordAudit({
        category: "KYC",
        action: "kyc.video_bekeken",
        severity: "info",
        actorUserId: principal.userId,
        actorLabel: "user",
        summary: `Video-opname van een identiteitscontrole bekeken (deel ${n})`,
        targetType: "user",
        targetId: params.id,
        metadata: { sessie: params.sessie, segment: n },
      });
    }
  }

  const delen = range ?? { start: 0, end: grootte - 1 };
  const stuk = seg.bytes.subarray(delen.start, delen.end + 1);
  return new Response(new Uint8Array(stuk), {
    status: range ? 206 : 200,
    headers: {
      "Content-Type": seg.mime,
      "Content-Length": String(stuk.length),
      "Accept-Ranges": "bytes",
      ...(range ? { "Content-Range": `bytes ${delen.start}-${delen.end}/${grootte}` } : {}),
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
});
