import { readSentMessage } from "@/lib/mail/store";
import { leesBijlagenUitLog } from "@/lib/mail/bijlagen-log";
import { leesBewaardeBijlage } from "@/lib/mail/bijlagen-opslag";
import { attachmentResponse } from "@/lib/mail/attachment-response";
import { AppError } from "@/lib/errors";
import { withAdminAccess } from "@/lib/auth/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/mail/sent/:id/attachment/:index: een bijlage van een mail die een beheerder zelf verstuurde, uit het
// logboek van verzonden mail (lib/mail/bijlagen-opslag.ts). Altijd een download, nooit getoond op onze eigen herkomst.
export const GET = withAdminAccess<{ id: string; index: string }>(["PLATFORM_ADMIN"], async (_request, { params }) => {
  const index = Number(params.index);
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(params.id) || !Number.isInteger(index) || index < 0) throw AppError.validation("Ongeldig bericht- of bijlage-id");
  const bericht = await readSentMessage(params.id);
  const bijlage = bericht ? leesBijlagenUitLog(bericht.attachments)[index] : undefined;
  if (!bijlage?.bewaard) throw AppError.notFound("Bijlage niet gevonden");
  const bytes = await leesBewaardeBijlage(params.id, index);
  if (!bytes) throw AppError.notFound("Bijlage niet gevonden");
  return attachmentResponse({ filename: bijlage.naam, contentType: bijlage.soort, bytes });
});
