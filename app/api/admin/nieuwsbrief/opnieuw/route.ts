import { NextResponse } from "next/server";
import { z } from "zod";
import { sendMail } from "@/lib/mail";
import { newsletterConfirmEmail } from "@/lib/newsletter/mail";
import { findSubscriber, magBevestigingOpnieuw, markeerBevestigingOpnieuw, normalizeEmail } from "@/lib/newsletter/store";
import { AppError, toErrorBody } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ email: z.string().trim().min(3).max(254) });

// POST /api/admin/nieuwsbrief/opnieuw — de beheerder stuurt de bevestigingsmail opnieuw aan iemand die nog op
// "Wacht op bevestiging" staat (zelfde link als de eerste mail; hooguit één keer per 24 uur per adres).
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const { email: raw } = schema.parse(await request.json());
  const email = normalizeEmail(raw);
  if (!email) throw AppError.validation("Ongeldig e-mailadres");

  try {
    const rec = await findSubscriber(email);
    if (!rec) throw AppError.notFound("Abonnee niet gevonden");

    const now = new Date();
    const mag = magBevestigingOpnieuw(rec, now);
    if (mag === "niet-wachtend") throw AppError.conflict("Dit adres wacht niet (meer) op bevestiging.");
    if (mag === "te-vroeg") throw AppError.conflict("De bevestigingsmail is vandaag al opnieuw gestuurd. Probeer het morgen nog eens.");

    const result = await sendMail(newsletterConfirmEmail(rec.email, rec.token));
    if (!result.delivered) {
      const reden = result.error ?? result.suppressed;
      throw AppError.upstream(reden ? `Versturen mislukt: ${reden}` : "Versturen mislukt: er is geen mailserver ingesteld.");
    }

    const subscriber = await markeerBevestigingOpnieuw(rec, now);
    await recordAudit({
      category: "ADMIN",
      action: "newsletter.confirm_resent_by_admin",
      actorUserId: principal.userId,
      actorLabel: "user",
      summary: `Bevestigingsmail nieuwsbrief opnieuw gestuurd naar ${email}`,
      targetType: "newsletter-subscriber",
      targetId: email,
    });

    return NextResponse.json({
      subscriber: { email: subscriber.email, status: subscriber.status, confirmResentAt: subscriber.confirmResentAt ?? null },
    });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
});
