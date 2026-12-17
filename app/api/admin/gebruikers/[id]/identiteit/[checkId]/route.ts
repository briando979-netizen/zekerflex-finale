import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";
import { runAfter } from "@/lib/run-after";
import { meldIdGeverifieerd } from "@/lib/onboarding/id-geverifieerd";
import { pushIdAfgewezen } from "@/lib/notifications/afhandel-push";
import { stripeZonderUitslag } from "@/lib/admin/kyc-weergave";
import { zetIdBeslissing } from "@/lib/admin/id-beslissing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ decision: z.enum(["approve", "reject"]) });

// POST /api/admin/gebruikers/<id>/identiteit/<checkId> — resolve a PENDING
// self-serve identity check by hand. lib/onboarding/verify.ts leaves a check
// "in_review" whenever the automatic AI review can't run (e.g. no LLM
// reachable, which is always true on this Vercel deployment) — until now
// there was no way for such a check to ever leave that state.
export const POST = withAdminAccess<{ id: string; checkId: string }>(
  ["PLATFORM_ADMIN"],
  async (request, { params, principal }) => {
    const { decision } = schema.parse(await request.json().catch(() => ({})));
    const check = await prisma.identityVerification.findFirst({
      where: { id: params.checkId, userId: params.id },
      select: { id: true, userId: true, documentType: true, rawPayload: true, provider: true, decisionStatus: true },
    });
    if (!check) throw AppError.notFound("Controle niet gevonden");
    // een Stripe-sessie zonder uitslag kan niet "goedgekeurd" worden: die telde daarna als identiteitsbewijs
    if (stripeZonderUitslag(check.provider, check.decisionStatus)) {
      throw AppError.validation("Deze Stripe-controle is niet afgerond (geen foto's, geen uitslag). Keur de persoon handmatig goed of af, bovenaan bij Identiteitscontroles.");
    }

    const newStatus = await zetIdBeslissing(check, decision);

    await recordAudit({
      category: "KYC",
      action: decision === "approve" ? "kyc.admin_approved" : "kyc.admin_rejected",
      severity: "info",
      actorUserId: principal.userId,
      actorLabel: "user",
      summary: `${principal.email} heeft een identiteitscontrole ${decision === "approve" ? "goedgekeurd" : "afgewezen"}`,
      targetType: "user",
      targetId: check.userId,
    });

    // goedgekeurd in de beoordeling: de werker hoort het (eenmalig, lib/onboarding/id-geverifieerd.ts)
    if (decision === "approve") runAfter(() => meldIdGeverifieerd(check.userId));
    else runAfter(() => pushIdAfgewezen(check.userId));

    return NextResponse.json({ ok: true, status: newStatus });
  },
);
