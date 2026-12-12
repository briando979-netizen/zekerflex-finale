import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { vergeetInboxLijst } from "@/lib/klantenservice/inbox-server";
import { verstuurBericht } from "@/lib/mail/postvak-handlers";
import { CONTACTS } from "@/lib/seo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.
// POST /api/klantenservice/mail/send — een medewerker antwoordt uit naam van ZekerFlex; antwoorden komen op info@ binnen
// (niet op het eigen adres van de medewerker). Geen verkoopmail.
export const POST = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  vergeetInboxLijst();
  return verstuurBericht(request, principal, { naam: "klantenservice" }, { replyTo: CONTACTS.general, verkoopToegestaan: false });
});
