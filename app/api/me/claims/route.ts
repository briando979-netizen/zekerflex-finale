import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { claimsForFreelancer, existingClaimFor, fileClaim } from "@/lib/claims/store";
import { ensureDirectThread, postMessage } from "@/lib/messaging/store";
import { resolveShiftContact } from "@/lib/messaging/contacts";
import { sendUserPush } from "@/lib/notifications/push";
import { runAfter } from "@/lib/run-after";
import { klusWaardeCents, vergoedingBijAfzeggen, vergoedingCents } from "@/lib/claims/bedrijf-afzeggen";
import { vergoedingenGelden } from "@/lib/claims/zzp-klus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/me/claims — my cancellation claims.
export async function GET(): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    return NextResponse.json({ claims: await claimsForFreelancer(p.userId) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

const schema = z.object({ shiftId: z.string().min(1), reason: z.string().trim().max(800).default("") });

// POST /api/me/claims — een vergoeding claimen nadat het bedrijf te laat annuleerde (50% na de termijn, 100% binnen 24 uur vóór
// aanvang; lib/claims/bedrijf-afzeggen.ts). Sinds 27 dec 2026 maakt het annuleren die claim zelf al aan; deze route blijft voor
// oudere annuleringen en als dat ooit mislukte (existingClaimFor voorkomt een tweede).
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const me = await requirePrincipal();
    const { shiftId, reason } = schema.parse(await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
    }));

    const profile = await prisma.freelancerProfile.findUnique({
      where: { userId: me.userId },
      select: { id: true, user: { select: { fullName: true } } },
    });
    if (!profile) throw AppError.forbidden("Geen freelancer-profiel.");

    const assignment = await prisma.shiftAssignment.findFirst({
      where: { shiftId, freelancerId: profile.id },
      select: {
        id: true,
        cancelledAt: true,
        cancelReason: true,
        shift: {
          select: {
            title: true,
            status: true,
            startsAt: true,
            endsAt: true,
            breakMinutes: true,
            hourlyRateCents: true,
            annuleerUren: true,
            viaUitzendbureau: true,
            branch: { select: { name: true, tenantId: true, postalCode: true } },
          },
        },
      },
    });
    if (!assignment) throw AppError.forbidden("Je was niet toegewezen aan deze dienst.");
    const cancelledByEmployer =
      assignment.shift.status === "CANCELLED" &&
      assignment.cancelledAt &&
      (assignment.cancelReason ?? "").toLowerCase().includes("opdrachtgever");
    if (!cancelledByEmployer) {
      throw AppError.validation("Je kunt alleen claimen als de opdrachtgever de dienst heeft geannuleerd.");
    }
    if (await existingClaimFor(shiftId, me.userId)) {
      throw AppError.validation("Je hebt hier al een claim voor ingediend.");
    }

    const pct = vergoedingBijAfzeggen({
      startsAt: assignment.shift.startsAt,
      afgezegdOp: assignment.cancelledAt ?? new Date(),
      annuleerUren: assignment.shift.annuleerUren,
    });
    if (pct === 0) {
      throw AppError.validation("Het bedrijf annuleerde binnen zijn annuleringstermijn: dan is afzeggen kosteloos en is er geen vergoeding.");
    }
    const zzp = await vergoedingenGelden({
      viaUitzendbureau: assignment.shift.viaUitzendbureau,
      tenantId: assignment.shift.branch.tenantId,
      postalCode: assignment.shift.branch.postalCode,
    });
    if (!zzp) throw AppError.validation("Bij uitzendwerk regelt het uitzendbureau de vergoeding, niet ZekerFlex.");
    const seatValueCents = klusWaardeCents(assignment.shift);
    const contact = await resolveShiftContact(shiftId);

    const claim = await fileClaim({
      shiftId,
      shiftTitle: assignment.shift.title,
      assignmentId: assignment.id,
      freelancerUserId: me.userId,
      freelancerName: profile.user.fullName,
      employerUserId: contact?.userId ?? null,
      employerTenantId: assignment.shift.branch.tenantId,
      debtorUserId: contact?.userId ?? null,
      branchName: assignment.shift.branch.name,
      shiftValueCents: seatValueCents,
      claimedCents: vergoedingCents(seatValueCents, pct),
      reason: reason || "Dienst geannuleerd door opdrachtgever nadat ik was ingepland.",
    });

    // notify the employer in chat
    if (contact) {
      try {
        const t = await ensureDirectThread(me.userId, contact.userId, {
          contextKey: `shift:${shiftId}`,
          shiftId,
          shiftTitle: assignment.shift.title,
        });
        await postMessage(
          t.id,
          "system",
          `${profile.user.fullName} heeft een annuleringsclaim ingediend voor ${pct}% (${new Intl.NumberFormat("nl-NL", {
            style: "currency",
            currency: "EUR",
          }).format(claim.claimedCents / 100)}). Beoordeel de claim in je diensten-overzicht.`,
          "system",
        );
      } catch {
        /* non-fatal */
      }
      // A system chat message sends no push (lib/messaging/notify.ts).
      const employerUserId = contact.userId;
      runAfter(() =>
        sendUserPush([employerUserId], {
          title: `Annuleringsclaim: ${assignment.shift.title}`,
          body: `${profile.user.fullName} claimt ${pct}% (${new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(claim.claimedCents / 100)}). Beoordeel de claim in je diensten-overzicht.`,
          data: { type: "SHIFT", url: `/werkgever/diensten/${shiftId}`, tag: `claim-${claim.id}` },
          ttlSeconds: 3 * 86_400,
        }),
      );
    }

    return NextResponse.json({ claim }, { status: 201 });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
