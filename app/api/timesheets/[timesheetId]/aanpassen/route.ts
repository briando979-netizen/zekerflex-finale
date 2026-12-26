import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { enforceRateLimit } from "@/lib/rate-limit";
import { acquireLock } from "@/lib/redis";
import { runAfter } from "@/lib/run-after";
import { pushHoursAangepast } from "@/lib/notifications/employer-push";
import { betaaldeMinuten, eerderKlaar, eerderWegVoorIndienen } from "@/lib/timesheets/naar-huis";
import { leesNaarHuis, zetNaarHuis } from "@/lib/timesheets/naar-huis-server";
import { REDEN_MAX, REDEN_MIN, isAangepast, stand } from "@/lib/timesheets/aanpassing";
import { voegAanpassingToe } from "@/lib/timesheets/aanpassing-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  actualStart: z.string().datetime(),
  actualEnd: z.string().datetime(),
  breakMinutes: z.number().int().min(0).max(240),
  eerderWeg: z.enum(["bedrijf", "zelf"]).optional(),
  // verplicht: het bedrijf ziet bij het goedkeuren waarom de uren veranderden (lib/timesheets/aanpassing.ts)
  reden: z
    .string()
    .trim()
    .min(REDEN_MIN, `Vertel kort waarom je de uren aanpast (minstens ${REDEN_MIN} tekens).`)
    .max(REDEN_MAX),
});

// POST /api/timesheets/:id/aanpassen — de werker past ingediende uren aan (26 dec 2026, eigenaar). Alleen zolang het bedrijf
// ze nog niet goedkeurde (status SUBMITTED; een dispuut heeft zijn eigen weg), altijd met een reden. Het bedrijf krijgt een
// push met die reden en ziet hem bij Uren goedkeuren; zo'n briefje gaat niet mee in "alles goedkeuren" of automatisch goedkeuren.
export async function POST(request: Request, props: { params: Promise<{ timesheetId: string }> }): Promise<NextResponse> {
  const { timesheetId } = await props.params;
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    await enforceRateLimit({
      name: "timesheet-aanpassen",
      identifier: principal.userId,
      limit: 20,
      windowSeconds: 600,
      message: "Te veel pogingen — probeer het over enkele minuten opnieuw.",
    });
    const input = schema.parse(await request.json().catch(() => ({})));
    const profile = await prisma.freelancerProfile.findUnique({ where: { userId: principal.userId }, select: { id: true } });
    if (!profile) throw AppError.forbidden("Geen werknemersprofiel gevonden");

    // hetzelfde slot als goedkeuren (lib/timesheets/approve.ts): nooit aanpassen terwijl het bedrijf net goedkeurt
    const unlock = await acquireLock(`timesheet:approve:${timesheetId}`, 20_000);
    if (!unlock) throw AppError.conflict("Het bedrijf is deze uren net aan het goedkeuren. Probeer het zo opnieuw.");
    try {
      const ts = await prisma.timesheet.findFirst({
        where: { id: timesheetId, freelancerId: profile.id },
        select: {
          id: true,
          status: true,
          scheduledStart: true,
          scheduledEnd: true,
          actualStart: true,
          actualEnd: true,
          breakMinutes: true,
          billableMinutes: true,
          assignment: { select: { shiftId: true, shift: { select: { breakMinutes: true } } } },
        },
      });
      if (!ts) throw AppError.notFound("Urenstaat niet gevonden");
      if (ts.status === "DRAFT") throw AppError.precondition("Deze uren zijn nog niet ingediend. Vul ze in en dien ze in.");
      if (ts.status === "DISPUTED") throw AppError.precondition("Over deze uren loopt een correctie. Reageer daar op het voorstel van het bedrijf.");
      if (ts.status !== "SUBMITTED") throw AppError.precondition("Deze uren zijn al goedgekeurd en kunnen niet meer worden aangepast.");

      const start = new Date(input.actualStart);
      const end = new Date(input.actualEnd);
      if (end <= start) throw AppError.validation("De eindtijd moet na de starttijd liggen");
      if (end.getTime() - start.getTime() > 16 * 3_600_000) throw AppError.validation("Meer dan 16 uur op één klus kan niet.");
      const voor = { start: ts.actualStart ?? ts.scheduledStart, end: ts.actualEnd ?? ts.scheduledEnd, pauze: ts.breakMinutes };
      if (!isAangepast({ voor, na: { start, end, pauze: input.breakMinutes } }) && input.eerderWeg === undefined) {
        throw AppError.validation("Je hebt niets veranderd aan de uren.");
      }

      // dezelfde rekenregel als bij het indienen, ook voor "eerder naar huis gestuurd" (lib/timesheets/naar-huis.ts); de geplande
      // pauze komt van de klus (in het briefje staat na het indienen wat de werker invulde)
      const markering = await leesNaarHuis(ts.id);
      const eerderWeg = eerderWegVoorIndienen(markering, input.eerderWeg);
      const naarHuis = eerderWeg === "bedrijf" && eerderKlaar({ scheduledEnd: ts.scheduledEnd, end });
      const billableMinutes = betaaldeMinuten({
        start,
        end,
        breakMinutes: input.breakMinutes,
        scheduledStart: ts.scheduledStart,
        scheduledEnd: ts.scheduledEnd,
        geplandePauze: ts.assignment?.shift.breakMinutes ?? ts.breakMinutes,
        eerderWeg,
      });
      if (billableMinutes <= 0) throw AppError.validation("De urenstaat moet minstens één betaalbaar uur bevatten");

      const r = await prisma.timesheet.updateMany({
        where: { id: ts.id, status: "SUBMITTED" },
        // submittedAt opnieuw: het bedrijf krijgt weer de tijd om te kijken
        data: { actualStart: start, actualEnd: end, breakMinutes: input.breakMinutes, billableMinutes, submittedAt: new Date() },
      });
      if (r.count !== 1) throw AppError.precondition("Deze uren zijn al goedgekeurd en kunnen niet meer worden aangepast.");
      if (naarHuis && !markering) await zetNaarHuis(ts.id, { door: "werker", reden: "geen-werk", op: new Date().toISOString() });
      await voegAanpassingToe(ts.id, {
        moment: "na-indienen",
        reden: input.reden,
        op: new Date().toISOString(),
        van: stand({ ...voor, minuten: ts.billableMinutes }),
        naar: stand({ start, end, pauze: input.breakMinutes, minuten: billableMinutes }),
      });
      await recordAudit({
        category: "TIMESHEET",
        action: "timesheet.aangepast",
        actorUserId: principal.userId,
        actorLabel: "user",
        summary: `Ingediende uren aangepast: ${ts.billableMinutes} → ${billableMinutes} minuten${naarHuis ? " (eerder naar huis gestuurd: geplande uren)" : ""}`,
        targetType: "timesheet",
        targetId: ts.id,
        metadata: { reden: input.reden, vanMinuten: ts.billableMinutes, naarMinuten: billableMinutes, breakMinutes: input.breakMinutes },
      });
      const shiftId = ts.assignment?.shiftId;
      if (shiftId) runAfter(() => pushHoursAangepast(shiftId, ts.id, principal.fullName, billableMinutes, input.reden));
      return NextResponse.json({ ok: true, billableMinutes });
    } finally {
      await unlock();
    }
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
