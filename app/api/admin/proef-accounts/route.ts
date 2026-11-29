import { NextResponse } from "next/server";
import { z } from "zod";
import { withAdminAccess } from "@/lib/auth/handlers";
import { proefAccountStatus, proefWachtwoordTonen, proefWachtwoordVernieuwen, zetProefAccountsKlaar } from "@/lib/demo/proef-accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Beheer → Kosteloze accounts: de proefaccounts van de eigenaar zelf, één per dashboard (lib/demo/proef-accounts.ts).
// Volledig geverifieerd, eigen test en kosteloos. Alleen PLATFORM_ADMIN ziet het wachtwoord.

export const GET = withAdminAccess(["PLATFORM_ADMIN"], async () =>
  NextResponse.json({ status: await proefAccountStatus(), wachtwoord: await proefWachtwoordTonen() }),
);

const schema = z.object({ action: z.enum(["klaarzetten", "nieuw-wachtwoord"]) });

export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const { action } = schema.parse(await request.json().catch(() => ({})));
  if (action === "nieuw-wachtwoord") await proefWachtwoordVernieuwen();
  else await zetProefAccountsKlaar({ userId: principal.userId, name: principal.email });
  return NextResponse.json({ ok: true, status: await proefAccountStatus(), wachtwoord: await proefWachtwoordTonen() });
});
