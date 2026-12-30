import { prisma } from "@/lib/prisma";
import { amsterdamToUtc } from "@/lib/time/amsterdam";
import { jaarCijfers, type JaarCijfers, type JaarRij } from "@/lib/worker/jaar-kern";

// ---------------------------------------------------------------------------
// De gegevens van "Jouw jaar" (9 dec 2026; rekenen doet lib/worker/jaar-kern.ts). Dezelfde uren als het jaaroverzicht
// voor de aangifte (lib/worker/annual-summary.ts): goedgekeurde of betaalde diensten met een begin in dat Amsterdamse
// jaar. Daarbij wanneer het geld binnen was: Payment.settledAt van de factuur waar de uitbetaling aan hangt (zoals de
// kluspagina, app/dashboard/klussen/[shiftId]/page.tsx). Zonder werkerprofiel is het jaar leeg.
// ---------------------------------------------------------------------------

type FactuurMetBetaling = { payment: { status: string; settledAt: Date | null } | null };

/** Het eerste moment dat een uitbetaling van deze dienst echt binnen was, of null. */
function eersteUitbetaling(facturen: readonly FactuurMetBetaling[]): Date | null {
  let eerste: Date | null = null;
  for (const f of facturen) {
    const p = f.payment;
    if (!p || p.status !== "SETTLED" || !p.settledAt) continue;
    if (!eerste || p.settledAt.getTime() < eerste.getTime()) eerste = p.settledAt;
  }
  return eerste;
}

export async function jaarInCijfers(userId: string, jaar: number): Promise<JaarCijfers> {
  const profile = await prisma.freelancerProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) return jaarCijfers([], jaar);

  const timesheets = await prisma.timesheet.findMany({
    where: {
      freelancerId: profile.id,
      status: { in: ["APPROVED", "PAID"] },
      scheduledStart: { gte: amsterdamToUtc(jaar, 1, 1), lt: amsterdamToUtc(jaar + 1, 1, 1) },
    },
    select: {
      scheduledStart: true,
      billableMinutes: true,
      hourlyRateCents: true,
      submittedAt: true,
      approvedAt: true,
      branch: { select: { tenantId: true } },
      assignment: { select: { shift: { select: { title: true } } } },
      invoices: { select: { payment: { select: { status: true, settledAt: true } } } },
    },
  });

  const rijen: JaarRij[] = timesheets.map((t) => ({
    start: t.scheduledStart,
    minuten: t.billableMinutes,
    tariefCents: t.hourlyRateCents,
    opdrachtgever: t.branch.tenantId,
    functie: t.assignment.shift.title,
    goedgekeurdOp: t.approvedAt ?? t.submittedAt,
    uitbetaaldOp: eersteUitbetaling(t.invoices),
  }));
  return jaarCijfers(rijen, jaar);
}
