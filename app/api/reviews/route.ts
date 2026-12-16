import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { addReview, getReviewBy, hasReviewed, listReviews, reviewSummary } from "@/lib/reviews/store";
import { runAfter } from "@/lib/run-after";
import { pushBeoordelingOntvangen } from "@/lib/notifications/afhandel-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/reviews?type=freelancer|company&id=...  — summary + recent (6 months).
//   &mine=1[&shiftId=...] also returns the caller's own review for this subject.
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const me = await requirePrincipal();
    const url = new URL(request.url);
    const type = url.searchParams.get("type");
    const id = url.searchParams.get("id");
    if ((type !== "freelancer" && type !== "company") || !id) {
      throw AppError.validation("type (freelancer|company) en id vereist");
    }
    const [summary, all] = await Promise.all([reviewSummary(type, id), listReviews(type, id)]);
    const body: Record<string, unknown> = { summary, total: all.length };
    if (url.searchParams.get("mine") === "1") {
      const shiftId = url.searchParams.get("shiftId") ?? undefined;
      body.mine = await getReviewBy(type, id, me.userId, shiftId);
    }
    return NextResponse.json(body);
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

const postSchema = z.object({
  subjectType: z.enum(["freelancer", "company"]),
  subjectId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().max(1500).default(""),
  shiftId: z.string().min(1).optional(),
});

// Alleen na een klus die echt plaatsvond: de toewijzing is niet afgezegd, de klus is niet geannuleerd en is begonnen
// (16 dec 2026: na een geannuleerde klus kon je nog een beoordeling geven).
const GEWERKT = () => ({ cancelledAt: null });
const GEWERKT_KLUS = () => ({ status: { not: "CANCELLED" as const }, startsAt: { lte: new Date() } });

// POST /api/reviews — leave a review for someone you've worked with.
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const me = await requirePrincipal();
    const input = postSchema.parse(await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
    }));

    const myRoles = me.grants.map((g) => g.role);
    const isEmployer = myRoles.some((r) => ["HQ_ADMIN", "LOCAL_MANAGER", "DISPUTE_MANAGER"].includes(r));
    const myTenantIds = [...new Set(me.grants.map((g) => g.organizationId))];

    let eligible = false;
    let shiftTitle: string | undefined;

    if (input.subjectType === "freelancer") {
      if (!isEmployer) throw AppError.forbidden("Alleen opdrachtgevers kunnen een kracht beoordelen.");
      const worked = await prisma.shiftAssignment.findFirst({
        where: {
          freelancer: { userId: input.subjectId },
          ...GEWERKT(),
          shift: { branch: { tenantId: { in: myTenantIds } }, ...GEWERKT_KLUS() },
          ...(input.shiftId ? { shiftId: input.shiftId } : {}),
        },
        select: { shift: { select: { title: true } } },
      });
      eligible = Boolean(worked);
      shiftTitle = worked?.shift.title;
    } else {
      // freelancer -> company
      const worked = await prisma.shiftAssignment.findFirst({
        where: {
          freelancer: { userId: me.userId },
          ...GEWERKT(),
          shift: { branch: { tenantId: input.subjectId }, ...GEWERKT_KLUS() },
          ...(input.shiftId ? { shiftId: input.shiftId } : {}),
        },
        select: { shift: { select: { title: true } } },
      });
      eligible = Boolean(worked);
      shiftTitle = worked?.shift.title;
    }

    if (!eligible) throw AppError.forbidden("Je kunt alleen beoordelen na een gedeelde opdracht.");
    if (await hasReviewed(input.subjectType, input.subjectId, me.userId, input.shiftId)) {
      throw AppError.validation("Je hebt hier al een beoordeling voor achtergelaten.");
    }

    const review = await addReview({
      subjectType: input.subjectType,
      subjectId: input.subjectId,
      authorId: me.userId,
      authorName: me.fullName,
      authorRole: input.subjectType === "freelancer" ? "employer" : "freelancer",
      rating: input.rating,
      text: input.text,
      ...(input.shiftId ? { shiftId: input.shiftId } : {}),
      ...(shiftTitle ? { shiftTitle } : {}),
    });
    runAfter(() => pushBeoordelingOntvangen({ subjectType: input.subjectType, subjectId: input.subjectId, authorName: me.fullName, rating: input.rating, shiftId: input.shiftId, shiftTitle }));
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
