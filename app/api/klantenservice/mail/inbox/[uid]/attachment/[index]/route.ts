import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { postvakBijlage } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.
// GET /api/klantenservice/mail/inbox/:uid/attachment/:index — één bijlage uit het postvak.
export const GET = withAuth<{ uid: string; index: string }>(async (request, { params, principal }) => {
  await eisKlantenservice(principal);
  return postvakBijlage(request, params.uid, params.index);
});
