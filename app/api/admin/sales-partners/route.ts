import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { withAdminAccess } from "@/lib/auth/handlers";
import { zetSalesPartner } from "@/lib/sales-partners/store";
import { nodigVerkoperUit, trekVerkoperUitnodigingIn } from "@/lib/sales-partners/verkoper-uitnodiging-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/admin/sales-partners: een verkoper (sales partner) uitnodigen op e-mailadres, of dat weghalen.
//   aan: true   → met account: meteen partner plus mail naar /partner; zonder account: uitnodigingsmail met link en op de
//                 wachtlijst (lib/sales-partners/verkoper-uitnodiging-server.ts). Nog eens posten mailt de link opnieuw.
//   aan: false  → geen partner meer, en/of de uitnodiging van de wachtlijst.
// Strikt platformbeheer, altijd met een regel in de audit.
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
    const uitkomst = await nodigVerkoperUit({ email: input.email, ...(input.naam ? { naam: input.naam } : {}) }, door);
    return NextResponse.json({ aan: uitkomst.status === "partner", ...uitkomst });
  }
  const user = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  const ingetrokken = await trekVerkoperUitnodigingIn(input.email, door);
  if (user) await zetSalesPartner(user.id, false, door);
  else if (!ingetrokken) throw AppError.notFound("Er is geen account en geen uitnodiging met dit e-mailadres.");
  return NextResponse.json({ aan: false, status: user ? "weg" : "ingetrokken" });
});
