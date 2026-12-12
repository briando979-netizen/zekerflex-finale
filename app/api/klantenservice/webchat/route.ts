import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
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
  return webchatActie(request, principal, { naam: "klantenservice" });
});
