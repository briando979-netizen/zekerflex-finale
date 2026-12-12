import { withAdminAccess } from "@/lib/auth/handlers";
import { postvakBijlage } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/mail/inbox/:uid/attachment/:index — downloads one attachment from a real inbox message, re-fetched on
// demand (nothing is cached server-side). Het werk staat in lib/mail/postvak-handlers.ts (gedeeld met de klantenservice).
export const GET = withAdminAccess<{ uid: string; index: string }>(["PLATFORM_ADMIN"], async (request, { params }) => postvakBijlage(request, params.uid, params.index));
