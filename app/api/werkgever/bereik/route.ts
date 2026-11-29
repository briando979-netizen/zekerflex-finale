import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { telBereik, telWerkers } from "@/lib/werkgever/bereik";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/werkgever/bereik?branchId=… — "Deze klus bereikt N werkers" (naar YoungOnes) vóór het plaatsen: alle echte werkers
// op ZekerFlex (platform), hoeveel daarvan binnen 40 km van de vestiging wonen (totaal) en hoeveel van die een gecontroleerd
// ID hebben (bereik, zo heette het veld al). Alleen getallen, nooit wie. Het tellen staat in lib/werkgever/bereik.ts (een
// route-bestand mag alleen handlers exporteren, 20 nov).
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    const branchId = z.string().min(1).max(128).parse(new URL(request.url).searchParams.get("branchId") ?? "");
    const scope = await resolveEmployerScope(principal);
    const scopeWhere = scope.branchIds ? { id: { in: scope.branchIds } } : { tenantId: { in: scope.tenantIds } };
    const branch = await prisma.branch.findFirst({ where: { AND: [{ id: branchId }, scopeWhere] }, select: { latitude: true, longitude: true } });
    if (!branch) throw AppError.forbidden("Je hebt geen toegang tot deze vestiging.");
    const [werkers, accounts] = await Promise.all([
      prisma.freelancerProfile.findMany({
        where: { isBlacklisted: false, user: { disabledAt: null } },
        select: { homeLatitude: true, homeLongitude: true, user: { select: { email: true, kycStatus: true } } },
      }),
      // alle werkersaccounts, ook zonder ingevuld profiel (29 nov 2026, eigenaar)
      prisma.user.findMany({
        where: { disabledAt: null, OR: [{ freelancerProfile: { isNot: null } }, { memberships: { some: { role: "FREELANCER" } } }] },
        select: { email: true, memberships: { select: { role: true } } },
      }),
    ]);
    const { totaal, metId } = telBereik(
      werkers.map((w) => ({ lat: w.homeLatitude, lng: w.homeLongitude, email: w.user.email, idGecontroleerd: w.user.kycStatus === "VERIFIED" })),
      branch,
    );
    const platform = telWerkers(accounts.map((a) => ({ email: a.email, rollen: a.memberships.map((m) => m.role), uit: false })));
    return NextResponse.json({ bereik: metId, totaal, platform });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
