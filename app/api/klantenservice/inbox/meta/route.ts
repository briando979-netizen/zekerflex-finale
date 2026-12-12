import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/auth/handlers";
import { AppError } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { werkMetaBij } from "@/lib/klantenservice/gesprekken";
import { vergeetInboxLijst } from "@/lib/klantenservice/inbox-server";
import { LABEL_NAMEN, TEAMS, leesGesprekId } from "@/lib/klantenservice/model";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.

const schema = z.object({
  id: z.string().min(3).max(140),
  wijziging: z.discriminatedUnion("actie", [
    z.object({ actie: z.literal("toewijzen"), aan: z.string().max(64).nullable() }),
    z.object({ actie: z.literal("team"), team: z.enum(TEAMS).nullable() }),
    z.object({ actie: z.literal("label"), label: z.string().max(40).refine((l) => LABEL_NAMEN.includes(l), "Onbekend label"), aan: z.boolean() }),
    z.object({ actie: z.literal("volgen"), aan: z.boolean() }),
    z.object({ actie: z.literal("uitstellen"), tot: z.string().max(40).nullable() }),
    z.object({ actie: z.literal("sluiten") }),
    z.object({ actie: z.literal("heropenen") }),
    z.object({ actie: z.literal("notitie"), tekst: z.string().trim().min(1).max(2000) }),
  ]),
});

// POST /api/klantenservice/inbox/meta — toewijzen, team, label, volgen, uitstellen, sluiten, heropenen of een interne notitie
// bij een gesprek (lib/klantenservice/gesprekken.ts). De inhoud van het gesprek zelf verandert hier niet.
export const POST = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  const input = schema.parse(
    await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
    }),
  );
  if (!leesGesprekId(input.id)) throw AppError.validation("Onbekend gesprek.");
  const meta = await werkMetaBij(input.id, input.wijziging, { userId: principal.userId, naam: principal.fullName });
  vergeetInboxLijst();
  if (input.wijziging.actie !== "notitie" && input.wijziging.actie !== "volgen") {
    await recordAudit({ category: "ADMIN", action: `klantenservice.gesprek.${input.wijziging.actie}`, actorUserId: principal.userId, actorLabel: "user", summary: `Inbox ${input.id}: ${input.wijziging.actie}`, targetType: "gesprek", targetId: input.id }).catch(() => undefined);
  }
  return NextResponse.json({ meta });
});
