import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { TimesheetStatus } from "@prisma/client";
import { requirePrincipal } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toErrorBody, AppError } from "@/lib/errors";
import { env } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { cancelReplacementRequest, getOpenRequestForShift } from "@/lib/replacements/store";
import { resolveShiftContact } from "@/lib/messaging/contacts";
import { offerEmployerClaim } from "@/lib/claims/store";
import { vergoedingenGelden } from "@/lib/claims/zzp-klus";
import { PCT_WERKER_TE_LAAT } from "@/lib/claims/policy";
import { LATE_CANCEL_RELIABILITY_PENALTY } from "@/lib/claims/policy";
import { annuleerUrenOf } from "@/lib/shifts/annuleertermijn";
import { runMatchingForShift } from "@/lib/matching/engine";
import { notifyStandby } from "@/lib/matching/standby";
import { sendUserPush } from "@/lib/notifications/push";
import { runAfter } from "@/lib/run-after";
import { meldReservesVrijePlek } from "@/lib/reservebank/store";
import { automatischHeropenen } from "@/lib/werkgever/heropenen";
import { blijftVolNaAfzegging, statusNaAfzegging } from "@/lib/werkgever/heropenen-kern";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/me/assignments/<assignmentId>/cancel { reason }
// The freelancer cancels a shift they took, without a replacement. The seat is
// freed and the shift returns to the marketplace. Cancelling less than the
// klus's annuleringstermijn before the shift starts offers the employer a 50% claim option
// (see lib/claims/store.ts) and dents the freelancer's reliability score.
export async function POST(request: Request, props: { params: Promise<{ assignmentId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const principal = await requirePrincipal();
    const { reason } = z
      .object({ reason: z.string().trim().min(3).max(600) })
      .parse(await request.json().catch(() => ({})));

    const profile = await prisma.freelancerProfile.findUnique({
      where: { userId: principal.userId },
      select: { id: true },
    });
    if (!profile) throw AppError.forbidden("Geen freelancer-profiel");

    const assignment = await prisma.shiftAssignment.findFirst({
      where: { id: params.assignmentId, freelancerId: profile.id },
      select: {
        id: true,
        cancelledAt: true,
        shift: {
          select: {
            id: true,
            title: true,
            startsAt: true,
            endsAt: true,
            breakMinutes: true,
            hourlyRateCents: true,
            positions: true,
            annuleerUren: true,
            status: true,
            viaUitzendbureau: true,
            branch: { select: { name: true, tenantId: true, postalCode: true } },
          },
        },
        timesheet: { select: { id: true, status: true } },
      },
    });
    if (!assignment) throw AppError.notFound("Dienst niet gevonden");
    if (assignment.cancelledAt) throw AppError.conflict("Deze dienst is al geannuleerd.");
    if (assignment.shift.startsAt.getTime() < Date.now()) {
      throw AppError.precondition("Deze dienst is al begonnen — neem contact op met de opdrachtgever.");
    }

    // de annuleringstermijn van deze klus (24/48/72/168 uur, gekozen door het bedrijf; lib/shifts/annuleertermijn.ts)
    const noticeHours = annuleerUrenOf(assignment.shift.annuleerUren);
    const hoursUntilStart = (assignment.shift.startsAt.getTime() - Date.now()) / 3_600_000;
    // Heeft het bedrijf de klus zelf al geannuleerd, dan is dit geen echte afzegging: geen vergoeding, geen lagere
    // betrouwbaarheid en de klus gaat niet weer open (16 dec 2026: een werker betaalde zo 50% voor een geannuleerde klus).
    const klusGeannuleerd = assignment.shift.status === "CANCELLED";
    const late = !klusGeannuleerd && hoursUntilStart < noticeHours;

    // "Klussen automatisch heropenen" (Instellingen → Klus-instellingen, lib/werkgever/heropenen.ts): standaard aan, zoals het altijd
    // werkte. Zet het bedrijf het uit, dan blijft een volle klus op "volledig bezet" staan en start er niets vanzelf (geen nieuwe
    // matching, geen standby); het bedrijf zet hem zelf weer open. Een klus die nog niet vol was verandert niet: die is al open.
    const heropenen = await automatischHeropenen(assignment.shift.branch.tenantId);
    const blijftVol = klusGeannuleerd || blijftVolNaAfzegging(assignment.shift.status, heropenen);

    await prisma.$transaction(async (tx) => {
      await tx.shiftAssignment.update({
        where: { id: assignment.id },
        data: {
          cancelledAt: new Date(),
          cancelReason: `Afgezegd door flexwerker${late ? " (buiten de opzegtermijn)" : ""}: ${reason}`.slice(0, 600),
        },
      });
      if (assignment.timesheet && assignment.timesheet.status === TimesheetStatus.DRAFT) {
        await tx.timesheet.delete({ where: { id: assignment.timesheet.id } });
      }
      const active = await tx.shiftAssignment.count({
        where: { shiftId: assignment.shift.id, cancelledAt: null },
      });
      const next = statusNaAfzegging(assignment.shift.status, active, heropenen);
      if (assignment.shift.status !== next) {
        await tx.shift.update({ where: { id: assignment.shift.id }, data: { status: next } });
      }
      if (late) {
        const current = await tx.freelancerProfile.findUnique({ where: { id: profile.id }, select: { reliabilityScore: true } });
        await tx.freelancerProfile.update({
          where: { id: profile.id },
          data: { reliabilityScore: Math.max(0, (current?.reliabilityScore ?? 1) - LATE_CANCEL_RELIABILITY_PENALTY) },
        });
      }
    });

    // een klus uit een rooster: de werker gaat daar weer van de dienst af (lib/rooster/hooks.ts)
    runAfter(() => import("@/lib/rooster/hooks").then((m) => m.roosterWerkerAfgezegd(assignment.shift.id, profile.id)));

    // Close any open replacement request the freelancer had for this shift.
    const openReq = await getOpenRequestForShift(assignment.shift.id);
    if (openReq && openReq.userId === principal.userId) {
      await cancelReplacementRequest(openReq.id);
    }

    const contact = await resolveShiftContact(assignment.shift.id).catch(() => null);
    const when = assignment.shift.startsAt.toLocaleString("nl-NL", {
      timeZone: "Europe/Amsterdam",
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    // Look for someone else right away instead of at the next autopilot round (twice a day),
    // and tell the client now rather than letting them find out on the day.
    // (met automatisch heropenen uit blijft de klus volledig bezet: dan zoekt het bedrijf zelf een vervanger)
    if (!blijftVol) {
      runAfter(() => runMatchingForShift(assignment.shift.id));
      // Within 24 hours: workers on standby hear it straight away (lib/matching/standby).
      runAfter(() => notifyStandby(assignment.shift.id));
    }
    // Reservebank (lib/reservebank): de reserves van deze klus horen één keer dat er plek is, en het bedrijf hoort
    // dat het meteen uit zijn reserves kan kiezen (op de klus staat dan "Iemand zegde af — kies uit je reservebank").
    runAfter(async () => {
      if (klusGeannuleerd) return; // het bedrijf annuleerde de klus zelf: geen reserves en geen melding nodig
      const { reserves } = await meldReservesVrijePlek(assignment.shift.id, assignment.id).catch(() => ({ reserves: 0 }));
      if (!contact) return;
      await sendUserPush([contact.userId], {
        title: `Afgezegd: ${assignment.shift.title}`,
        body:
          `${principal.fullName} komt niet op ${when}. ` +
          (reserves > 0
            ? `Je hebt ${reserves} ${reserves === 1 ? "reserve" : "reserves"} op de reservebank: kies er een op de klus.`
            : blijftVol
              ? "De klus blijft op volledig bezet staan, want automatisch heropenen staat uit. Zet hem zelf weer open op de klus."
              : "ZekerFlex zoekt direct een vervanger."),
        data: { type: "SHIFT", url: `/werkgever/diensten/${assignment.shift.id}`, tag: `afgezegd-${assignment.id}` },
        ttlSeconds: 43_200,
      });
    });

    // alleen bij een zzp-klus: een uitzendkracht krijgt nooit een claim (artikel 7:650 BW, lib/claims/zzp-klus.ts)
    const claimMag =
      late &&
      (await vergoedingenGelden({
        viaUitzendbureau: assignment.shift.viaUitzendbureau,
        tenantId: assignment.shift.branch.tenantId,
        postalCode: assignment.shift.branch.postalCode,
      }));
    if (claimMag) {
      const hours = Math.max(
        0,
        (assignment.shift.endsAt.getTime() - assignment.shift.startsAt.getTime()) / 3_600_000 -
          assignment.shift.breakMinutes / 60,
      );
      const seatValueCents = Math.round(hours * assignment.shift.hourlyRateCents);
      await offerEmployerClaim({
        shiftId: assignment.shift.id,
        shiftTitle: assignment.shift.title,
        assignmentId: assignment.id,
        freelancerUserId: principal.userId,
        freelancerName: principal.fullName,
        freelancerProfileId: profile.id,
        employerUserId: contact?.userId ?? null,
        employerTenantId: assignment.shift.branch.tenantId,
        branchName: assignment.shift.branch.name,
        shiftValueCents: seatValueCents,
        reason: `Afgezegd binnen ${noticeHours} uur voor aanvang. Reden: ${reason}`,
        pct: PCT_WERKER_TE_LAAT,
      }).catch(() => undefined);
    }

    await sendMail({
      to: env.MAIL_ADMIN,
      subject: `Klus afgezegd — ${assignment.shift.title}`,
      kind: "replacement",
      text:
        `${principal.fullName} heeft de dienst "${assignment.shift.title}" bij ${assignment.shift.branch.name} ` +
        `op ${when} afgezegd zonder vervanger ` +
        `(${claimMag ? `buiten de opzegtermijn — opdrachtgever kan ${PCT_WERKER_TE_LAAT}% claimen` : late ? "buiten de opzegtermijn, geen claim (uitzendwerk)" : "binnen de opzegtermijn"}).\n\n` +
        `Reden: ${reason}\n\n${klusGeannuleerd ? "De dienst was al geannuleerd door de opdrachtgever: geen vergoeding en niets heropend." : blijftVol ? "De dienst blijft op volledig bezet staan: het bedrijf heeft automatisch heropenen uitgezet." : "De dienst staat weer open op het platform."}`,
    }).catch(() => undefined);

    revalidatePath("/dashboard/diensten");
    revalidatePath("/dashboard");
    return NextResponse.json({ ok: true, late, noticeHours });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
