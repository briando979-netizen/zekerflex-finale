import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/auth/handlers";
import { requireRole } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { geefMachtigingOpnieuw, leesMachtigingStand, trekMachtigingIn } from "@/lib/machtiging/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET  /api/me/machtiging — de stand van de machtiging om te factureren (lib/machtiging/kern.ts): actief of ingetrokken.
// POST /api/me/machtiging — { actie: "intrekken" | "opnieuw" }: de werker trekt de machtiging in of geeft hem opnieuw. Alleen
// werkers. Intrekken en opnieuw geven komen in het auditlog. Intrekken stopt alleen NIEUWE klussen aannemen (lib/machtiging/poort.ts);
// klussen die al gewerkt of aangenomen zijn blijven gewoon gefactureerd en uitbetaald.

const schema = z.object({ actie: z.enum(["intrekken", "opnieuw"]) });

/** Het moment waarop het account is aangemaakt; de machtiging gaf de werker bij de aanmelding. Een storing: onbekend. */
async function aangemeldOp(userId: string): Promise<Date | null> {
  try {
    return (await prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true } }))?.createdAt ?? null;
  } catch {
    return null;
  }
}

export const GET = withAuth(async (_request, { principal }) => {
  requireRole(principal, "FREELANCER");
  return NextResponse.json(await leesMachtigingStand(principal.userId, await aangemeldOp(principal.userId)));
});

export const POST = withAuth(async (request, { principal }) => {
  requireRole(principal, "FREELANCER");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.").metSleutel("common.verzoek");
  if (parsed.data.actie === "intrekken") await trekMachtigingIn(principal.userId);
  else await geefMachtigingOpnieuw(principal.userId);
  return NextResponse.json(await leesMachtigingStand(principal.userId, await aangemeldOp(principal.userId)));
});
