import { withAdminAccess } from "@/lib/auth/handlers";
import { verzondenLijst } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/mail — the local mailbox + transport status. Read-only. Het werk staat in lib/mail/postvak-handlers.ts
// (gedeeld met de klantenservice, die de serverinstellingen niet ziet).
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async () => verzondenLijst(true));
