import { NextResponse } from "next/server";
import { imapConfig } from "@/lib/mail";
import { z } from "zod";
import { fetchMessageContent, openWerkSessie, zetVlag } from "@/lib/mail/imap";
import { AFGEHANDELD_MAP, POSTVAK_ACTIES, vlagOpdracht } from "@/lib/mail/postvak-kern";
import { recordAudit } from "@/lib/audit";
import { AppError, toErrorBody } from "@/lib/errors";
import { withAdminAccess } from "@/lib/auth/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/mail/inbox/:uid — the text body + attachment list of one
// real inbox message (fetched on demand, not preloaded with the list, since
// it reads the full raw message over IMAP). Attachment bytes themselves are
// fetched separately, per attachment, via .../attachment/:index.
export const GET = withAdminAccess<{ uid: string }>(["PLATFORM_ADMIN"], async (_request, { params }) => {
  const cfg = imapConfig();
  if (!cfg) throw AppError.precondition("Geen IMAP-mailbox ingesteld.");
  const uid = Number(params.uid);
  if (!Number.isInteger(uid) || uid <= 0) throw AppError.validation("Ongeldig bericht-id");
  try {
    const content = await fetchMessageContent(cfg, uid);
    return NextResponse.json(content);
  } catch (err) {
    const { status, body } = toErrorBody(AppError.upstream(`Kon het bericht niet laden: ${(err as Error).message}`));
    return NextResponse.json(body, { status });
  }
});

const actieSchema = z.object({ actie: z.enum(POSTVAK_ACTIES) });

// POST /api/admin/mail/inbox/:uid { actie } — gelezen/ongelezen, ster aan/uit, of afhandelen (naar de map Afgehandeld).
// Er wordt nooit een mail verwijderd.
export const POST = withAdminAccess<{ uid: string }>(["PLATFORM_ADMIN"], async (request, { params, principal }) => {
  const cfg = imapConfig();
  if (!cfg) throw AppError.precondition("Geen IMAP-mailbox ingesteld.");
  const uid = Number(params.uid);
  if (!Number.isInteger(uid) || uid <= 0) throw AppError.validation("Ongeldig bericht-id");
  const { actie } = actieSchema.parse(await request.json().catch(() => ({})));
  try {
    const vlag = vlagOpdracht(actie);
    if (vlag) {
      await zetVlag(cfg, uid, vlag);
    } else {
      const sessie = await openWerkSessie(cfg);
      let gelukt = false;
      try {
        gelukt = await sessie.verplaats(uid, AFGEHANDELD_MAP);
      } finally {
        await sessie.sluit();
      }
      if (!gelukt) throw new Error("de mailserver kon het bericht niet verplaatsen");
      await recordAudit({
        category: "ADMIN",
        action: "admin.mail.afgehandeld",
        actorUserId: principal.userId,
        actorLabel: "user",
        summary: `${principal.email} zette een mail in de map ${AFGEHANDELD_MAP}`,
        targetType: "mail",
        targetId: String(uid),
      });
    }
    return NextResponse.json({ ok: true, actie });
  } catch (err) {
    const { status, body } = toErrorBody(AppError.upstream(`Dat lukte niet: ${(err as Error).message}`));
    return NextResponse.json(body, { status });
  }
});
