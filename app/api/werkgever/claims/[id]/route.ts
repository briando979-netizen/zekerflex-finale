import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { decideClaim, getClaim } from "@/lib/claims/store";
import { issueClaimInvoice } from "@/lib/claims/billing";
import { recordAudit } from "@/lib/audit";
import { ensureDirectThread, postMessage } from "@/lib/messaging/store";
import { chatNamensBedrijf } from "@/lib/messaging/contacts";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { runAfter } from "@/lib/run-after";
import { enforceRateLimit } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ decision: z.enum(["approved", "rejected"]), note: z.string().max(500).optional() });

// POST /api/werkgever/claims/:id — employer approves or rejects a 50% claim.
export async function POST(request: Request, props: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    requireRole(p, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");

    await enforceRateLimit({
      name: "claim-decide",
      identifier: p.userId,
      limit: 30,
      windowSeconds: 600,
      message: "Te veel pogingen — probeer het over enkele minuten opnieuw.",
    });
    const claim = await getClaim(params.id);
    if (!claim) throw AppError.notFound("Claim niet gevonden.");

    // de claim hoort bij het bedrijf dat hem toekwam (employerTenantId), niet bij elke vestiging met dezelfde naam
    const scope = await resolveEmployerScope(p);
    const hoortErbij = scope.tenantIds.includes(claim.employerTenantId) || claim.employerUserId === p.userId;
    if (!hoortErbij) {
      throw AppError.forbidden("Deze claim hoort niet bij jouw organisatie.");
    }

    const { decision, note } = schema.parse(await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
    }));

    const updated = await decideClaim(params.id, decision, p.userId, note);
    if (!updated) throw AppError.validation("Claim is al afgehandeld.");

    if (decision === "approved") {
      await issueClaimInvoice(updated).catch((err) =>
        logger.warn("claim approved but invoice issuance failed", { claimId: updated.id, error: (err as Error).message }),
      );
    }

    await recordAudit({
      category: "MATCHING",
      action: `claim.${decision}`,
      actorUserId: p.userId,
      actorLabel: "user",
      summary: `Annuleringsclaim ${decision === "approved" ? "goedgekeurd" : "afgewezen"} — "${claim.shiftTitle}" (${(
        claim.claimedCents / 100
      ).toFixed(2)})`,
      targetType: "shift",
      targetId: claim.shiftId,
    });

    try {
      const t = await ensureDirectThread(await chatNamensBedrijf(p.userId, claim.shiftId), claim.freelancerUserId, {
        contextKey: `shift:${claim.shiftId}`,
        shiftId: claim.shiftId,
        shiftTitle: claim.shiftTitle,
      });
      await postMessage(
        t.id,
        "system",
        decision === "approved"
          ? `Je annuleringsclaim is goedgekeurd. Je ontvangt ${new Intl.NumberFormat("nl-NL", {
              style: "currency",
              currency: "EUR",
            }).format(claim.claimedCents / 100)} bij je eerstvolgende uitbetaling.`
          : `Je annuleringsclaim is afgewezen.${note ? ` Toelichting: ${note}` : ""}`,
        "system",
      );
    } catch {
      /* non-fatal */
    }
    // A system chat message sends no push (lib/messaging/notify.ts); this is about the worker's money.
    const amount = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(claim.claimedCents / 100);
    runAfter(() =>
      sendLocalizedPush([claim.freelancerUserId], (t) => ({
        title: decision === "approved" ? t.claimApprovedTitle : t.claimRejectedTitle,
        body:
          decision === "approved"
            ? t.claimApprovedBody(claim.shiftTitle, amount)
            : `${claim.shiftTitle}${note ? `: ${note}` : ""}`.slice(0, 180),
        data: { type: "SHIFT", url: `/dashboard/klussen/${claim.shiftId}`, tag: `claim-${claim.id}` },
        ttlSeconds: 3 * 86_400,
      })),
    );

    return NextResponse.json({ claim: updated });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
