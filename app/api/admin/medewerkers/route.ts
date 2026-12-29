import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { withAdminAccess } from "@/lib/auth/handlers";
import { KOPPELING, medewerkersOverzicht } from "@/lib/medewerkers/overzicht";
import { DASHBOARD_IDS, type UitnodigResultaat } from "@/lib/medewerkers/rechten";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/admin/medewerkers: Beheer → Medewerkers & rechten. Alles loopt via de bestaande functies per dashboard
// (lib/medewerkers/overzicht.ts), met hun eigen regel in de audit. Strikt platformbeheer.
//   actie "recht"      → één dashboard aan of uit voor iemand met een account (er gaat geen mail uit)
//   actie "uitnodigen" → account met inlog: bestaat het, dan recht aan plus mail; anders een mail met een link waarmee hij
//                        zelf een account en wachtwoord maakt. Wij kiezen of versturen nooit een wachtwoord.
//   actie "intrekken"  → een openstaande uitnodiging van de wachtlijst halen
// Elk antwoord draagt het verse overzicht mee (null = de wijziging is gedaan, maar herladen lukte niet).
const dashboard = z.enum(DASHBOARD_IDS, { errorMap: () => ({ message: "Dit dashboard bestaat niet." }) });
const email = z.string().trim().toLowerCase().email("Vul een geldig e-mailadres in.").max(200, "Dat e-mailadres is te lang.");

const invoer = z.discriminatedUnion(
  "actie",
  [
    z.object({ actie: z.literal("recht"), userId: z.string().min(1).max(60), dashboard, aan: z.boolean() }),
    z.object({
      actie: z.literal("uitnodigen"),
      naam: z.string().trim().max(120, "Die naam is te lang.").optional(),
      email,
      dashboards: z.array(dashboard).min(1, "Vink minstens één dashboard aan.").max(20),
    }),
    z.object({ actie: z.literal("intrekken"), email, dashboard }),
  ],
  { errorMap: () => ({ message: "Het verzoek klopt niet. Vernieuw de pagina en probeer het opnieuw." }) },
);

const BEHEERDER = "Deze persoon is beheerder en kan alles al. Daar verander je hier niets aan.";
const vers = () => medewerkersOverzicht().catch(() => null);

export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const input = invoer.parse(
    await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
    }),
  );
  const door = { userId: principal.userId };
  const adminSelect = { where: { role: "PLATFORM_ADMIN" as const }, select: { id: true } };

  if (input.actie === "recht") {
    const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { id: true, email: true, memberships: adminSelect } });
    if (!user) throw AppError.notFound("Dit account bestaat niet (meer).");
    if (user.memberships.length > 0) throw AppError.precondition(BEHEERDER);
    // anders zet een oude uitnodigingslink het recht later weer aan
    if (!input.aan) await KOPPELING[input.dashboard].trekIn(user.email, door);
    await KOPPELING[input.dashboard].zet(user.id, input.aan, door);
    return NextResponse.json({ overzicht: await vers() });
  }

  if (input.actie === "intrekken") {
    if (!(await KOPPELING[input.dashboard].trekIn(input.email, door))) throw AppError.notFound("Deze uitnodiging staat niet (meer) open.");
    return NextResponse.json({ overzicht: await vers() });
  }

  const bestaand = await prisma.user.findUnique({ where: { email: input.email }, select: { memberships: adminSelect } });
  if (bestaand && bestaand.memberships.length > 0) throw AppError.precondition(BEHEERDER);

  // per dashboard de bestaande uitnodiging; mislukt er één, dan melden we dat en gaan de andere door
  const resultaten: UitnodigResultaat[] = [];
  let eersteFout: unknown = null;
  for (const id of new Set(input.dashboards)) {
    try {
      const uitkomst = await KOPPELING[id].nodigUit({ email: input.email, ...(input.naam ? { naam: input.naam } : {}) }, door);
      resultaten.push({ dashboard: id, ...uitkomst });
    } catch (err) {
      eersteFout ??= err;
      if (!(err instanceof AppError)) logger.warn("medewerker uitnodigen mislukt", { dashboard: id, error: (err as Error).message });
      resultaten.push({ dashboard: id, status: "mislukt", fout: err instanceof AppError ? err.message : "Dat lukte niet. Probeer het opnieuw." });
    }
  }
  if (resultaten.every((r) => r.status === "mislukt")) throw eersteFout;
  return NextResponse.json({ resultaten, overzicht: await vers() });
});
