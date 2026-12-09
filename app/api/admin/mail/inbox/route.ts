import { NextResponse } from "next/server";
import { imapConfig } from "@/lib/mail";
import { fetchInboxList } from "@/lib/mail/imap";
import { AppError, toErrorBody } from "@/lib/errors";
import { withAdminAccess } from "@/lib/auth/handlers";
import { POSTVAK_EERST, POSTVAK_MAX, mapVan } from "@/lib/mail/postvak-kern";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/mail/inbox — real "Postvak in" of the mailbox the platform
// sends as (info@zekerflex.com), read live over IMAP. Separate from
// /api/admin/mail, which is the local log of what ZekerFlex itself sent.
// ?limit= (50 t/m 200): "Meer laden" in het scherm.
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async (request) => {
  const vraag = new URL(request.url).searchParams;
  const gevraagd = Number(vraag.get("limit"));
  // ?map=afgehandeld: de map waar afgehandelde mail staat, in plaats van het postvak in
  const map = mapVan(vraag.get("map"));
  const limit = Number.isInteger(gevraagd) ? Math.min(Math.max(gevraagd, POSTVAK_EERST), POSTVAK_MAX) : POSTVAK_EERST;
  const cfg = imapConfig();
  if (!cfg) {
    throw AppError.precondition(
      "Geen IMAP-mailbox ingesteld — zet IMAP_HOST/IMAP_USER/IMAP_PASS (of hergebruik de SMTP-gegevens die al staan ingesteld).",
    );
  }
  try {
    const messages = map ? await fetchInboxList(cfg, limit, map) : await fetchInboxList(cfg, limit);
    return NextResponse.json({ configured: true, host: cfg.host, messages, limit, meer: messages.length >= limit && limit < POSTVAK_MAX });
  } catch (err) {
    const { status, body } = toErrorBody(AppError.upstream(`Kon de mailbox niet lezen: ${(err as Error).message}`));
    return NextResponse.json(body, { status });
  }
});
