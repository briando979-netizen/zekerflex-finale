import { eisOnboardingVoorReageren } from "@/lib/onboarding/werker-poort-server";
import { eisMachtigingVoorReageren } from "@/lib/machtiging/poort";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { recordOfferResponse } from "@/lib/notifications/dispatcher";
import { pushShiftTaken } from "@/lib/notifications/employer-push";
import { runAfter } from "@/lib/run-after";
import { REACTIE_KLAAR_TEKST } from "@/lib/matching/reactie";
import { eisWerkrecht } from "@/lib/werkrecht/store";
import { eisUitzendGegevens } from "@/lib/fiscal/eligibility";
import { isUitzendPartnerKlus } from "@/lib/uitzend/partners";
import { isBelgischeKlusId } from "@/lib/belgie/klus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({ shiftId: z.string().min(1).max(128) });
const bodySchema = z.object({ decision: z.enum(["ACCEPTED", "DECLINED"]) });

/**
 * POST /api/shifts/:shiftId/offer
 * A freelancer accepts or declines a live shift offer they were notified about.
 */
export async function POST(request: Request, props: { params: Promise<{ shiftId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  const log = logger.child({ route: "POST /api/shifts/[shiftId]/offer" });
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");

    const { shiftId } = paramsSchema.parse(params);
    const { decision } = bodySchema.parse(
      await request.json().catch(() => {
        throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.").metSleutel("common.verzoek");
      }),
    );

    const profile = await prisma.freelancerProfile.findUnique({
      where: { userId: principal.userId },
      select: { id: true },
    });
    if (!profile) throw AppError.forbidden("Je hebt nog geen werkersprofiel. Maak eerst je profiel af.").metSleutel("offer.geenProfiel");

    // aannemen pas met recht om te werken (lib/werkrecht); afslaan mag altijd
    if (decision === "ACCEPTED") {
      // een klus in België (lib/belgie/klus-kern.ts): het bedrijf kiest zelf, een aanbod met één tik bestaat daar niet (lib/matching/engine.ts)
      if (await isBelgischeKlusId(shiftId)) {
        throw AppError.precondition("Bij een klus in België kiest het bedrijf zelf wie er werkt. Reageer op de klus; het bedrijf laat je weten of je bent gekozen.").metSleutel("apply.belgieBedrijfKiest");
      }
      // eerst de onboarding (12 nov, eigenaar), dan het recht om te werken
      await eisOnboardingVoorReageren(principal.userId);
      // geen nieuwe klus zonder de machtiging om te factureren (lib/machtiging/poort.ts); afslaan mag altijd
      await eisMachtigingVoorReageren(principal.userId);
      await eisWerkrecht(principal.userId);
      // een uitzendkracht: BSN, rekeningnummer en getekende overeenkomst, zoals bij zelf reageren (lib/fiscal/eligibility.ts).
      // Niet bij een klus van een uitzendpartner (lib/uitzend/partners-kern.ts): daar sluit het bureau het contract.
      if (!(await isUitzendPartnerKlus(shiftId))) await eisUitzendGegevens(principal.userId);
    }
    const result = await recordOfferResponse(shiftId, profile.id, decision);
    // Een bedrijf dat nog niet is gecontroleerd: de reactie staat vastgelegd en wacht op het bedrijf; er is niemand ingepland, dus ook
    // geen "neemt je klus"-bericht aan het bedrijf (lib/matching/reactie.ts).
    if (decision === "ACCEPTED" && !result.pendingCompanyVerification) runAfter(() => pushShiftTaken(shiftId, principal.fullName));
    return NextResponse.json(result.pendingCompanyVerification ? { ...result, bericht: REACTIE_KLAAR_TEKST } : result, { status: 200 });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    if (status >= 500) log.error("offer response failed", { error: (err as Error).message });
    return NextResponse.json(body, { status });
  }
}
