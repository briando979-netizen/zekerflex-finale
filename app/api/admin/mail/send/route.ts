import { NextResponse } from "next/server";
import { getMailTools, withSignature } from "@/lib/mail/tools";
import { z } from "zod";
import { sendMail, mailShell, imapConfig } from "@/lib/mail";
import { zetVlag } from "@/lib/mail/imap";
import { BIJLAGEN_MAX_AANTAL, BIJLAGEN_MAX_BYTES } from "@/lib/mail/postvak-kern";
import { AppError } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  to: z.string().trim().email().max(200),
  subject: z.string().trim().min(1).max(200),
  text: z.string().trim().min(1).max(10_000),
  /** "verkoop" (21 nov 2026): een verkoopbericht. Gaat als "sales-outreach" via de eigen verkoopmailbox, met afmeldregel, van
   * en met antwoorden naar sales@; zonder verkoopmailbox wordt hij niet verstuurd (lib/mail/verkoop-mailbox.ts). */
  soort: z.enum(["verkoop"]).optional(),
  /** een antwoord vanuit het postvak: de Message-ID van de mail waarop dit antwoordt (zet In-Reply-To en References) */
  inReplyTo: z.string().trim().min(3).max(300).regex(/^[^\s<>]+$/).optional(),
  /** en het bericht in INBOX dat daarna "beantwoord" wordt */
  antwoordOpUid: z.number().int().positive().optional(),
  /** bijlagen uit het opstelscherm, base64 (hooguit 5 bestanden, samen 8 MB) */
  bijlagen: z
    .array(
      z.object({
        naam: z.string().trim().min(1).max(160).regex(/^[^\/\r\n"<>|:*?]+$/),
        soort: z.string().trim().max(120).regex(/^[\w.+-]+\/[\w.+-]+$/).optional(),
        base64: z.string().min(1).max(12_000_000).regex(/^[A-Za-z0-9+/]+=*$/),
      }),
    )
    .max(BIJLAGEN_MAX_AANTAL)
    .optional(),
});

// POST /api/admin/mail/send — an admin composing and sending an ad-hoc,
// one-off e-mail to any address (a freelancer, an employer contact, a
// prospective company — whoever). Distinct from the automated mail kinds
// elsewhere: this is a human writing a message, not a system notification.
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const parsed = bodySchema.parse(await request.json().catch(() => ({})));
  const { to, subject } = parsed;
  const text = withSignature(parsed.text, await getMailTools(principal.userId).catch(() => ({ signature: "", appendSignature: false })));

  const html = mailShell(
    subject,
    text
      .split("\n")
      .map((line) => `<p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#3C4A42">${line.replace(/</g, "&lt;") || "&nbsp;"}</p>`)
      .join(""),
  );

  const bijlagen = (parsed.bijlagen ?? []).map((b) => ({ filename: b.naam, contentType: b.soort ?? "application/octet-stream", content: Buffer.from(b.base64, "base64") }));
  if (bijlagen.reduce((som, b) => som + b.content.length, 0) > BIJLAGEN_MAX_BYTES) throw AppError.validation("De bijlagen zijn samen groter dan 8 MB.");

  const verkoop = parsed.soort === "verkoop";
  const result = await sendMail({
    to,
    ...(verkoop ? { from: env.MAIL_SALES_FROM, replyTo: env.MAIL_SALES_FROM } : { replyTo: principal.email }),
    kind: verkoop ? "sales-outreach" : "admin-bericht",
    subject,
    text,
    html,
    ...(parsed.inReplyTo ? { inReplyTo: parsed.inReplyTo } : {}),
    ...(bijlagen.length > 0 ? { attachments: bijlagen } : {}),
  });
  // het oorspronkelijke bericht krijgt "beantwoord"; lukt dat niet, dan is de mail toch gewoon verstuurd
  const postvak = parsed.antwoordOpUid && result.delivered ? imapConfig() : null;
  if (postvak && parsed.antwoordOpUid) await zetVlag(postvak, parsed.antwoordOpUid, "+FLAGS (\\Seen \\Answered)").catch(() => undefined);

  await recordAudit({
    category: "ADMIN",
    action: "admin.mail.sent",
    actorUserId: principal.userId,
    actorLabel: "user",
    summary: `${principal.email} stuurde een e-mail naar ${to}: "${subject}"`,
    targetType: "mail",
    targetId: to,
    metadata: { subject, delivered: result.delivered, transport: result.transport, ...(verkoop ? { soort: "verkoop" } : {}), ...(bijlagen.length > 0 ? { bijlagen: bijlagen.length } : {}) },
  });

  return NextResponse.json({
    ok: true,
    delivered: result.delivered,
    transport: result.transport,
    ...(result.error ? { error: result.error } : {}),
    // de bevestiging dat dit als verkoopmail ging (via de verkoopmailbox): een oudere server kent het veld niet en mailt via info@
    ...(verkoop ? { soort: "verkoop" } : {}),
  });
});
