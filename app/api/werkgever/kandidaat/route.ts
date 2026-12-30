import { NextResponse } from "next/server";
import { requirePrincipal } from "@/lib/auth";
import { toErrorBody, AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { offersForUser, type CounterOffer } from "@/lib/offers/store";
import { buildCandidateCard } from "@/lib/employer/candidate-card";
import { isFollowing } from "@/lib/worker/follows";
import { getEmployerRelations, type EmployerRelations } from "@/lib/employer/relations";
import { inplanningenBij } from "@/lib/employer/match";
import { CONTACT_NA_MATCH_AAN, contactZichtbaar, naamBekend } from "@/lib/employer/match-kern";
import { recordAudit } from "@/lib/audit";
import { NOG_NIET_GEREAGEERD, REACTIE_INGETROKKEN } from "@/lib/employer/kandidaat-code";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/werkgever/kandidaat?userId=..&shiftId=..
// De opdrachtgever mag de profielkaart van een freelancer alleen zien zodra die
// op een van zíjn klussen heeft gereageerd (of is gematcht/uitgekozen). We
// controleren dus: (1) de klus hoort bij de organisatie van de aanvrager, en
// (2) de freelancer heeft op díe klus een reactie/match/toewijzing.
export async function GET(request: Request): Promise<Response> {
  try {
    const principal = await requirePrincipal();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") ?? "";
    const shiftId = searchParams.get("shiftId") ?? "";
    if (!userId || !shiftId) throw AppError.validation("userId en shiftId zijn verplicht");

    const scope = await resolveEmployerScope(principal);
    const shift = await prisma.shift.findUnique({ where: { id: shiftId }, select: { id: true, branchId: true, branch: { select: { tenantId: true } } } });
    if (!shift || !scope.tenantIds.includes(shift.branch.tenantId)) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "Geen toegang tot deze klus" } }, { status: 403 });
    }
    if (scope.branchIds && !scope.branchIds.includes(shift.branchId)) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "Geen toegang tot deze klus" } }, { status: 403 });
    }

    const profile = await prisma.freelancerProfile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Freelancer niet gevonden" } }, { status: 404 });
    }

    // Alleen als de freelancer zelf heeft gereageerd (offer) of is toegewezen —
    // een enkel engine-match (zonder reactie) geeft nog geen inzage in het profiel.
    const [offers, assignCount] = await Promise.all([
      offersForUser(userId).catch((): CounterOffer[] => []),
      prisma.shiftAssignment.count({ where: { shiftId, freelancerId: profile.id } }),
    ]);
    const opDezeKlus = offers.filter((o) => o.shiftId === shiftId);
    const reacted = opDezeKlus.some((o) => o.status !== "withdrawn") || assignCount > 0;
    if (!reacted) {
      // Een ingetrokken reactie zegt de kaart met zoveel woorden (lib/employer/kandidaat-code.ts, 30 dec 2026). Geen 403: een
      // bedrijf met een pagina van even daarvoor raakt dit gewoon, en een reeks 403's ziet CrowdSec als inbraakpoging.
      if (opDezeKlus.some((o) => o.status === "withdrawn")) {
        return NextResponse.json(
          { error: { code: REACTIE_INGETROKKEN, message: "Deze freelancer heeft de reactie op deze klus ingetrokken" } },
          { status: 409 },
        );
      }
      return NextResponse.json({ error: { code: NOG_NIET_GEREAGEERD, message: "Deze freelancer heeft (nog) niet op deze klus gereageerd" } }, { status: 423 });
    }

    // "De match" (23 nov 2026, lib/employer/match-kern.ts): de volledige naam zodra de werker ooit bij dit bedrijf is ingepland;
    // telefoon en e-mail alleen zolang hij is ingepland op een klus die nog loopt of hooguit 14 dagen geleden afliep. Wie alleen
    // reageerde blijft afgeschermd (tests/kluspagina-privacy.test.ts). De match komt uit de database, nooit uit het verzoek.
    const tenantId = shift.branch.tenantId;
    const nu = new Date();
    const [inplanningen, rel] = await Promise.all([
      inplanningenBij(tenantId, profile.id),
      getEmployerRelations(tenantId).catch((): EmployerRelations => ({ favorites: [], blocked: [], bewaard: [] })),
    ]);
    const contact = CONTACT_NA_MATCH_AAN && contactZichtbaar(inplanningen, nu);

    const [card, followsYou] = await Promise.all([
      buildCandidateCard(userId, nu, { tenantId, naamBekend: naamBekend(inplanningen), contact }),
      isFollowing(userId, tenantId).catch(() => false),
    ]);
    if (!card) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Profiel niet gevonden" } }, { status: 404 });
    // Vastleggen dát een bedrijf de contactgegevens van een ingeplande kracht zag (wie, van wie, bij welke klus): nooit de
    // waarden zelf, niet hier en niet in een log.
    if (card.contact) {
      await recordAudit({
        category: "MATCHING",
        action: "worker.contact.shown",
        actorUserId: principal.userId,
        actorLabel: "user",
        summary: "Contactgegevens van een ingeplande kracht getoond aan het bedrijf",
        targetType: "user",
        targetId: userId,
        metadata: { shiftId, tenantId },
      });
    }
    // "bewaard voor later" met de eigen notitie van het bedrijf (lib/employer/relations.ts): alleen van dit bedrijf zelf
    const bewaard = rel.bewaard.find((b) => b.userId === userId);
    return NextResponse.json({
      card: {
        ...card,
        followsYou,
        favoriet: rel.favorites.some((f) => f.userId === userId),
        geblokkeerd: rel.blocked.some((b) => b.userId === userId),
        bewaard: Boolean(bewaard),
        bewaardNotitie: bewaard?.note ?? "",
      },
    });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
