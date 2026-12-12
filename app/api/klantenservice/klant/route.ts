import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/handlers";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { klantKaart, zoekAccounts } from "@/lib/klantenservice/klant-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.

// GET /api/klantenservice/klant?userId=… | ?email=… | ?telefoon=…   — het klantpaneel van één account (null als er geen is)
// GET /api/klantenservice/klant?q=…                                   — de zoekbalk: gebruikers en bedrijven
export const GET = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  const p = new URL(request.url).searchParams;
  const q = p.get("q");
  if (q !== null) return NextResponse.json({ treffers: await zoekAccounts(q) });
  const ref = { userId: p.get("userId") ?? undefined, email: p.get("email") ?? undefined, telefoon: p.get("telefoon") ?? undefined };
  return NextResponse.json({ klant: await klantKaart(ref) });
});
