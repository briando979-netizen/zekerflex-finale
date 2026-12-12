import { withAdminAccess } from "@/lib/auth/handlers";
import { postvakActie, postvakBericht } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEUR = { naam: "admin" };

// GET /api/admin/mail/inbox/:uid — the text body + attachment list of one real inbox message (fetched on demand).
// POST { actie } — gelezen/ongelezen, ster aan/uit, afhandelen of terugzetten; er wordt nooit een mail verwijderd.
// Het werk staat in lib/mail/postvak-handlers.ts (gedeeld met de klantenservice).
export const GET = withAdminAccess<{ uid: string }>(["PLATFORM_ADMIN"], async (request, { params }) => postvakBericht(request, params.uid));

export const POST = withAdminAccess<{ uid: string }>(["PLATFORM_ADMIN"], async (request, { params, principal }) => postvakActie(request, params.uid, principal, DEUR));
