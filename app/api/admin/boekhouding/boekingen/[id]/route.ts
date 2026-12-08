import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";
import { AppError } from "@/lib/errors";
import { keerOm } from "@/lib/boekhouding/boek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ID = /^[a-z0-9]{10,40}$/i;
const invoer = z.object({ reden: z.string().trim().min(3, "Schrijf kort op waarom je deze boeking terugdraait.").max(500, "De reden is te lang (hooguit 500 tekens).") });

// POST { reden }: draait een boeking terug met een tegenboeking van vandaag. De oorspronkelijke boeking blijft staan:
// in een boekhouding wordt nooit iets gewist. In het auditspoor alleen het boekstuk, niet de reden.
export const POST = withAdminAccess<{ id: string }>(["PLATFORM_ADMIN"], async (request, { params, principal }) => {
  if (!ID.test(params.id)) throw AppError.validation("Dit is geen geldige boeking.");
  const body = invoer.parse(
    await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Probeer het opnieuw.");
    }),
  );
  const r = await keerOm(params.id, body.reden, { aangemaaktDoor: principal.userId });
  if (r.nieuw) {
    await recordAudit({
      category: "ADMIN",
      action: "boekhouding.boeking_teruggedraaid",
      actorUserId: principal.userId,
      actorLabel: "user",
      summary: "Boekhouding: boeking teruggedraaid met een tegenboeking",
      targetType: "boekBoeking",
      targetId: params.id,
      metadata: { boekstuk: r.boekstuk },
    });
  }
  return NextResponse.json({ boekstuk: r.boekstuk, nieuw: r.nieuw }, { headers: { "Cache-Control": "private, no-store" } });
});
