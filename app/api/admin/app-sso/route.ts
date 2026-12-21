import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getPrincipal, hasRole } from "@/lib/auth";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/app-sso?doel=shop — één-klik vanuit "Onze apps" in het ZekerFlex-admin.
// Alleen voor een platformbeheerder. Maakt een kort geldig (120 s), ondertekend kaartje en stuurt door naar het beheer
// van de losse app, die het kaartje inwisselt voor een eigen beheer-sessie. Zo hoeft de beheerder daar geen code te typen.
// Er gaan geen gegevens van die apps naar ZekerFlex; het gedeelde geheim (BEHEER_SSO_SECRET) blijft op de server.
const DOELEN: Record<string, string> = {
  shop: "https://shop.zekerflex.com",
  eten: "https://eten.zekerflex.com",
  go: "https://go.zekerflex.com",
};

export async function GET(req: Request) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return new NextResponse("Geen toegang.", { status: 403 });
  }
  const doel = new URL(req.url).searchParams.get("doel") ?? "";
  const basis = DOELEN[doel];
  if (!basis) return new NextResponse("Onbekende dienst.", { status: 404 });
  const geheim = env.BEHEER_SSO_SECRET;
  if (!geheim) return new NextResponse("Eén-klik-beheer staat nog niet aan.", { status: 503 });

  const body = Buffer.from(JSON.stringify({ app: doel, exp: Math.floor(Date.now() / 1000) + 120 })).toString("base64url");
  const sig = crypto.createHmac("sha256", geheim).update(body).digest("base64url");
  return NextResponse.redirect(`${basis}/beheer#sso=${body}.${sig}`, 302);
}
