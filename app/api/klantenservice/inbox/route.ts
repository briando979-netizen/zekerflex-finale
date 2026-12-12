import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/handlers";
import { hasRole } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { eisKlantenservice } from "@/lib/klantenservice/toegang";
import { laadAgents, laadGesprek, laadInboxLijstGecached } from "@/lib/klantenservice/inbox-server";
import { klantKaart } from "@/lib/klantenservice/klant-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Voor klantenservicemedewerkers (lib/klantenservice): withAuth plus eisKlantenservice; wie geen medewerker is, krijgt 404.

// GET /api/klantenservice/inbox            — alle gesprekken uit alle kanalen, de agents en wie ik ben
// GET /api/klantenservice/inbox?id=<id>    — één gesprek met zijn berichten en het klantpaneel
export const GET = withAuth(async (request, { principal }) => {
  await eisKlantenservice(principal);
  const id = new URL(request.url).searchParams.get("id");
  if (id) {
    const gesprek = await laadGesprek(id);
    if (!gesprek) throw AppError.notFound("Dit gesprek bestaat niet (meer).");
    const klant = await klantKaart(gesprek.rij.klant).catch(() => null);
    return NextResponse.json({ gesprek, klant });
  }
  const lijst = await laadInboxLijstGecached();
  const agents = await laadAgents(lijst.rijen).catch(() => []);
  return NextResponse.json({
    ...lijst,
    agents,
    ik: { userId: principal.userId, naam: principal.fullName, beheer: hasRole(principal, "PLATFORM_ADMIN") },
  });
});
