import { withAdminAccess } from "@/lib/auth/handlers";
import { postvakLijst } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/mail/inbox — real "Postvak in" of the mailbox the platform sends as (info@zekerflex.com), read live over
// IMAP. Separate from /api/admin/mail, which is the local log of what ZekerFlex itself sent. ?limit= (50 t/m 200): "Meer
// laden"; ?map=afgehandeld: de map Afgehandeld. Het werk staat in lib/mail/postvak-handlers.ts (gedeeld met de klantenservice).
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async (request) => postvakLijst(request));
