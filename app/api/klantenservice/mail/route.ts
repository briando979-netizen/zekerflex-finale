import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { listSentMessages, listSentMessagesTo } from "@/lib/mail/store";
import { veiligeVerzonden, zoekAdres, type VerzondenRij } from "@/lib/klantenservice/verzonden";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.
// GET /api/klantenservice/mail[?aan=<e-mailadres>] — de map "Verzonden": wat ZekerFlex de laatste tijd mailde, of alleen aan
// één adres. 27 dec 2026: nooit de volledige inhoud uit het verzendlog (inloglinks, wachtwoordlinks, codes); alleen de
// veilige rij uit lib/klantenservice/verzonden.ts. Het beheer (Beheer → Mail) ziet het log zelf via /api/admin/mail.
export const GET = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  const aan = zoekAdres(new URL(request.url).searchParams.get("aan"));
  const ruw = aan ? await listSentMessagesTo(aan, 100) : await listSentMessages(100);
  const messages = ruw.map((r) => veiligeVerzonden(r)).filter((r): r is VerzondenRij => r !== null);
  return NextResponse.json({ messages, aan });
});
