import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/auth/handlers";
import { AppError } from "@/lib/errors";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { antwoordInAppChat, appChatActie } from "@/lib/klantenservice/app-chat-server";
import { vergeetInboxLijst } from "@/lib/klantenservice/inbox-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.

const schema = z.discriminatedUnion("actie", [
  z.object({ actie: z.literal("antwoord"), zaakId: z.string().min(3).max(80), tekst: z.string().trim().min(1).max(4000) }),
  z.object({ actie: z.literal("sluiten"), zaakId: z.string().min(3).max(80) }),
  z.object({ actie: z.literal("heropenen"), zaakId: z.string().min(3).max(80) }),
  z.object({ actie: z.literal("teruggeven"), zaakId: z.string().min(3).max(80) }),
]);

// POST /api/klantenservice/app — in de chat van de app antwoorden, de zaak sluiten of heropenen, of het gesprek teruggeven
// aan de assistent (lib/klantenservice/app-chat-server.ts).
export const POST = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  const input = schema.parse(
    await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
    }),
  );
  vergeetInboxLijst();
  const uit = input.actie === "antwoord" ? await antwoordInAppChat(input.zaakId, principal, input.tekst) : await appChatActie(input.zaakId, input.actie, principal);
  return NextResponse.json({ zaak: { id: uit.zaak.id, nummer: uit.zaak.nummer, status: uit.zaak.status } });
});
