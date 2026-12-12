import { withAdminAccess } from "@/lib/auth/handlers";
import { webchatActie, webchatLijst } from "@/lib/chat/webchat-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/webchat[?id=…][&status=open|human|closed] — website-chat tickets, or one conversation.
// POST /api/admin/webchat — reply as an agent (takes the conversation over), hand back to the AI, or close.
// Het werk staat in lib/chat/webchat-handlers.ts (gedeeld met de klantenservice).
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async (req) => webchatLijst(req));

export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => webchatActie(request, principal, { naam: "admin" }));
