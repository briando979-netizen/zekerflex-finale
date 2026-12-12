import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { vergeetInboxLijst } from "@/lib/klantenservice/inbox-server";
import { webchatActie, webchatLijst } from "@/lib/chat/webchat-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.
// GET /api/klantenservice/webchat[?id=…][&status=…] — de websitechat; POST — antwoorden, overnemen, teruggeven, sluiten.
export const GET = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  return webchatLijst(request);
});

export const POST = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  vergeetInboxLijst();
  return webchatActie(request, principal, { naam: "klantenservice" });
});
