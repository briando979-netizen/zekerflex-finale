import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { featureEnabled } from "@/lib/flags";
import { tipLink } from "@/lib/klusconcept/via";
import { AANBRENGBONUS_VLAG, TIP_COOKIE, TIP_COOKIE_SECONDEN, cookieWaarde, normaliseerCode } from "@/lib/rewards/aanbrengbonus";
import { werkerVoorCode } from "@/lib/rewards/aanbrengbonus-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /tip/<code> — de persoonlijke link van de aanbrengbonus (lib/rewards/aanbrengbonus.ts). Altijd door naar Klus plaatsen
// (/klus-plaatsen?via=werker, dezelfde weg als de anonieme tip). Alleen met de regeling aan en een code van een actief
// werkersaccount onthoudt een cookie 30 dagen de code; meldt het bedrijf zich daarna aan, dan legt de registratie de werker
// vast. Een bestaande cookie blijft staan: de eerste werker telt.
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }): Promise<NextResponse> {
  const { code } = await params;
  const res = NextResponse.redirect(tipLink(env.APP_BASE_URL));
  const schoon = normaliseerCode(code);
  if (!schoon) return res;
  // de eerste werker telt: een geldige code die er al staat, blijft staan
  if (normaliseerCode(cookieWaarde(request.headers.get("cookie"), TIP_COOKIE)) || !(await featureEnabled(AANBRENGBONUS_VLAG))) return res;
  if (await werkerVoorCode(schoon)) {
    res.cookies.set(TIP_COOKIE, schoon, { maxAge: TIP_COOKIE_SECONDEN, httpOnly: true, sameSite: "lax", secure: env.APP_BASE_URL.startsWith("https"), path: "/" });
  }
  return res;
}
