import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { postvakLijst } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.
// GET /api/klantenservice/mail/inbox — het postvak in van info@ (zie app/api/admin/mail/inbox).
export const GET = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  return postvakLijst(request);
});
