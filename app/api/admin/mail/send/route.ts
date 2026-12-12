import { withAdminAccess } from "@/lib/auth/handlers";
import { verstuurBericht } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/admin/mail/send — an admin composing and sending an ad-hoc, one-off e-mail to any address, or a reply from the
// inbox. A human writing a message, not a system notification. Antwoorden komen op het eigen adres van de beheerder; met
// soort "verkoop" gaat het via de verkoopmailbox. Het werk staat in lib/mail/postvak-handlers.ts (gedeeld met de klantenservice).
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) =>
  verstuurBericht(request, principal, { naam: "admin" }, { replyTo: principal.email, verkoopToegestaan: true }),
);
