import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { vergeetInboxLijst } from "@/lib/klantenservice/inbox-server";
import { postvakActie, postvakBericht } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.
const DEUR = { naam: "klantenservice" };

// GET /api/klantenservice/mail/inbox/:uid — één bericht; POST { actie } — gelezen, ster, afhandelen, terugzetten.
export const GET = withAuth<{ uid: string }>(async (request, { params, principal }) => {
  await eisKlantenservice(principal);
  return postvakBericht(request, params.uid);
});

export const POST = withAuth<{ uid: string }>(async (request, { params, principal }) => {
  await eisKlantenservice(principal);
  vergeetInboxLijst();
  return postvakActie(request, params.uid, principal, DEUR);
});
