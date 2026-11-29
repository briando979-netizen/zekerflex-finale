import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { canAccess, getThread } from "@/lib/messaging/store";
import { isPlatformAdmin, userDirectory } from "@/lib/messaging/contacts";
import { supportActie } from "@/lib/messaging/support-ai";
import { supportModus, type SupportVoorClient } from "@/lib/messaging/support-stand";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ actie: z.enum(["overnemen", "teruggeven", "medewerker"]) });

// POST /api/inbox/:id/support — de knoppen van de supportchat (lib/messaging/support-ai.ts): een beheerder neemt het gesprek
// over of geeft het terug aan de assistent; de gebruiker vraagt om een medewerker. Wie het niet mag, krijgt 404 zoals bij een
// gesprek dat niet bestaat (geen 403: CrowdSec, AGENTS.md).
export async function POST(request: Request, props: { params: Promise<{ threadId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    const { actie } = schema.parse(
      await request.json().catch(() => {
        throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
      }),
    );
    const admin = await isPlatformAdmin(p.userId);
    const thread = await getThread(params.threadId);
    const eigenaar = thread?.participants[0] === p.userId;
    const mag = actie === "medewerker" ? eigenaar : admin;
    if (!thread || thread.kind !== "support" || !canAccess(thread, p.userId, admin) || !mag) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Gesprek niet gevonden" } }, { status: 404 });
    }
    const t = await supportActie(thread, actie, p.userId);
    const stand = t.meta.support;
    const modus = supportModus(stand);
    const doorId = modus === "mens" ? stand?.mens?.door : undefined;
    const support: SupportVoorClient = { modus, door: doorId ? ((await userDirectory([doorId])).get(doorId)?.name ?? null) : null };
    return NextResponse.json({ support });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
