import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { verzondenLijst } from "@/lib/mail/postvak-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.
// GET /api/klantenservice/mail — het verzendlog van ZekerFlex, zonder de serverinstellingen.
export const GET = withAuth(async (_request, { principal }) => {
  await eisKlantenservice(principal);
  return verzondenLijst(false);
});
