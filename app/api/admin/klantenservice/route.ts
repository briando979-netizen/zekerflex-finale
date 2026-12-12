import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { withAdminAccess } from "@/lib/auth/handlers";
import { zetKlantenservice } from "@/lib/klantenservice/store";
import { klantenserviceUitnodiger } from "@/lib/klantenservice/uitnodiging-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/admin/klantenservice: een klantenservicemedewerker uitnodigen op e-mailadres, of dat weghalen (zelfde opzet als
// /api/admin/sales-partners, via lib/medewerkers).
//   aan: true   → met account: meteen medewerker plus mail naar /klantenservice; zonder account: uitnodigingsmail met link en
//                 op de wachtlijst. Nog eens posten mailt de link opnieuw.
//   aan: false  → geen medewerker meer, en/of de uitnodiging van de wachtlijst.
const invoer = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  naam: z.string().trim().max(120).optional(),
  aan: z.boolean(),
});

export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const input = invoer.parse(
    await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
    }),
  );
  const door = { userId: principal.userId };
  if (input.aan) {
    const uitkomst = await klantenserviceUitnodiger.nodigUit({ email: input.email, ...(input.naam ? { naam: input.naam } : {}) }, door);
    return NextResponse.json({ aan: uitkomst.status === "partner", ...uitkomst });
  }
  const user = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  const ingetrokken = await klantenserviceUitnodiger.trekIn(input.email, door);
  if (user) await zetKlantenservice(user.id, false, door);
  else if (!ingetrokken) throw AppError.notFound("Er is geen account en geen uitnodiging met dit e-mailadres.");
  return NextResponse.json({ aan: false, status: user ? "weg" : "ingetrokken" });
});
