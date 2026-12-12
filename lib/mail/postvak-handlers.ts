import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { imapConfig, mailShell, sendMail, smtpConfigured } from "@/lib/mail";
import { fetchAttachment, fetchInboxList, fetchMessageContent, openWerkSessie, terugNaarPostvak, zetVlag } from "@/lib/mail/imap";
import { AFGEHANDELD_MAP, BIJLAGEN_MAX_AANTAL, BIJLAGEN_MAX_BYTES, POSTVAK_ACTIES, POSTVAK_EERST, POSTVAK_MAX, mapVan, vlagOpdracht } from "@/lib/mail/postvak-kern";
import { attachmentResponse } from "@/lib/mail/attachment-response";
import { listSentMessages, mailboxStats } from "@/lib/mail/store";
import { getMailTools, withSignature } from "@/lib/mail/tools";
import { recordAudit } from "@/lib/audit";
import { AppError, toErrorBody } from "@/lib/errors";
import type { Principal } from "@/lib/auth";

// ---------------------------------------------------------------------------
// Het postvak van info@ (IMAP) en het verzendlog, als handlers zonder toegangscontrole. Twee deuren gebruiken ze:
//   app/api/admin/mail/*            het beheer (withAdminAccess PLATFORM_ADMIN), met testmail en opnieuw versturen erbij
//   app/api/klantenservice/mail/*   de klantenservice (withAuth + eisKlantenservice), alleen lezen, afhandelen en antwoorden
// De deur bepaalt wie er binnen mag en hoe de audit heet; dit bestand doet het werk. Er wordt nooit een mail verwijderd.
// ---------------------------------------------------------------------------

export interface PostvakDeur {
  /** "admin" of "klantenservice": in de audit en in de log */
  naam: string;
}

function postvak() {
  const cfg = imapConfig();
  if (!cfg) {
    throw AppError.precondition("Geen IMAP-mailbox ingesteld — zet IMAP_HOST/IMAP_USER/IMAP_PASS (of hergebruik de SMTP-gegevens die al staan ingesteld).");
  }
  return cfg;
}

const uidUit = (raw: string): number => {
  const uid = Number(raw);
  if (!Number.isInteger(uid) || uid <= 0) throw AppError.validation("Ongeldig bericht-id");
  return uid;
};

const upstream = (kop: string, err: unknown) => {
  const { status, body } = toErrorBody(err instanceof AppError ? err : AppError.upstream(`${kop}: ${(err as Error).message}`));
  return NextResponse.json(body, { status });
};

/** GET …/mail — het lokale verzendlog plus de stand van de mailserver. Met `volledig` ook de serverinstellingen (alleen het beheer). */
export async function verzondenLijst(volledig: boolean): Promise<Response> {
  const [messages, stats] = await Promise.all([listSentMessages(80), mailboxStats()]);
  return NextResponse.json({
    transport: volledig
      ? { smtp: smtpConfigured(), host: env.SMTP_HOST ?? null, port: env.SMTP_PORT, secure: env.SMTP_SECURE, auth: Boolean(env.SMTP_USER), from: `${env.MAIL_FROM_NAME} <${env.MAIL_FROM}>`, admin: env.MAIL_ADMIN }
      : { smtp: smtpConfigured(), admin: env.MAIL_ADMIN },
    stats,
    messages,
  });
}

/** GET …/mail/inbox[?limit=&map=afgehandeld] — het echte postvak in van info@, live over IMAP. */
export async function postvakLijst(request: Request): Promise<Response> {
  const vraag = new URL(request.url).searchParams;
  const gevraagd = Number(vraag.get("limit"));
  const map = mapVan(vraag.get("map"));
  const limit = Number.isInteger(gevraagd) ? Math.min(Math.max(gevraagd, POSTVAK_EERST), POSTVAK_MAX) : POSTVAK_EERST;
  const cfg = postvak();
  try {
    const messages = map ? await fetchInboxList(cfg, limit, map) : await fetchInboxList(cfg, limit);
    return NextResponse.json({ configured: true, host: cfg.host, messages, limit, meer: messages.length >= limit && limit < POSTVAK_MAX });
  } catch (err) {
    return upstream("Kon de mailbox niet lezen", err);
  }
}

/** GET …/mail/inbox/:uid — de tekst en de bijlagenlijst van één bericht (op aanvraag; zet het bericht op gelezen). */
export async function postvakBericht(request: Request, uidRaw: string): Promise<Response> {
  const cfg = postvak();
  const uid = uidUit(uidRaw);
  try {
    const map = mapVan(new URL(request.url).searchParams.get("map"));
    return NextResponse.json(map ? await fetchMessageContent(cfg, uid, map) : await fetchMessageContent(cfg, uid));
  } catch (err) {
    return upstream("Kon het bericht niet laden", err);
  }
}

const actieSchema = z.object({ actie: z.enum(POSTVAK_ACTIES), map: z.string().max(40).optional() });

/** POST …/mail/inbox/:uid { actie } — gelezen/ongelezen, ster aan/uit, afhandelen (naar de map Afgehandeld) of terugzetten. */
export async function postvakActie(request: Request, uidRaw: string, principal: Principal, deur: PostvakDeur): Promise<Response> {
  const cfg = postvak();
  const uid = uidUit(uidRaw);
  const invoer = actieSchema.parse(await request.json().catch(() => ({})));
  const { actie } = invoer;
  const map = mapVan(invoer.map);
  if (actie === "terugzetten" && !map) throw AppError.validation("Terugzetten kan alleen vanuit de map Afgehandeld.");
  if (actie === "afhandelen" && map) throw AppError.validation("Dit bericht is al afgehandeld.");
  try {
    const vlag = vlagOpdracht(actie);
    if (vlag) {
      if (map) await zetVlag(cfg, uid, vlag, map);
      else await zetVlag(cfg, uid, vlag);
    } else if (actie === "terugzetten" && map) {
      if (!(await terugNaarPostvak(cfg, uid, map))) throw new Error("de mailserver kon het bericht niet terugzetten");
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
        action: `${deur.naam}.mail.afgehandeld`,
        actorUserId: principal.userId,
        actorLabel: "user",
        summary: `${principal.email} zette een mail in de map ${AFGEHANDELD_MAP}`,
        targetType: "mail",
        targetId: String(uid),
      });
    }
    return NextResponse.json({ ok: true, actie });
  } catch (err) {
    return upstream("Dat lukte niet", err);
  }
}

/** GET …/mail/inbox/:uid/attachment/:index — één bijlage, opnieuw opgehaald van de mailserver. */
export async function postvakBijlage(request: Request, uidRaw: string, indexRaw: string): Promise<Response> {
  const cfg = postvak();
  const uid = Number(uidRaw);
  const index = Number(indexRaw);
  if (!Number.isInteger(uid) || uid <= 0 || !Number.isInteger(index) || index < 0) throw AppError.validation("Ongeldig bericht- of bijlage-id");
  try {
    const map = mapVan(new URL(request.url).searchParams.get("map"));
    const attachment = map ? await fetchAttachment(cfg, uid, index, map) : await fetchAttachment(cfg, uid, index);
    if (!attachment) throw AppError.notFound("Bijlage niet gevonden");
    return attachmentResponse(attachment);
  } catch (err) {
    return upstream("Kon de bijlage niet laden", err);
  }
}

const verstuurSchema = z.object({
  to: z.string().trim().email().max(200),
  subject: z.string().trim().min(1).max(200),
  text: z.string().trim().min(1).max(10_000),
  /** "verkoop" (21 nov 2026): een verkoopbericht via de eigen verkoopmailbox (lib/mail/verkoop-mailbox.ts); alleen het beheer */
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

export interface VerstuurOpties {
  /** waar een antwoord van de ontvanger binnenkomt (het beheer: het eigen adres; de klantenservice: info@) */
  replyTo: string;
  /** mag dit een verkoopbericht via de verkoopmailbox zijn (alleen het beheer) */
  verkoopToegestaan: boolean;
}

/** POST …/mail/send — een mens schrijft een los bericht of een antwoord uit het postvak, uit naam van ZekerFlex. */
export async function verstuurBericht(request: Request, principal: Principal, deur: PostvakDeur, opties: VerstuurOpties): Promise<Response> {
  const parsed = verstuurSchema.parse(await request.json().catch(() => ({})));
  const { to, subject } = parsed;
  const verkoop = parsed.soort === "verkoop";
  if (verkoop && !opties.verkoopToegestaan) throw AppError.forbidden("Verkoopmail gaat alleen via het beheer.");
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

  const result = await sendMail({
    to,
    ...(verkoop ? { from: env.MAIL_SALES_FROM, replyTo: env.MAIL_SALES_FROM } : { replyTo: opties.replyTo }),
    kind: verkoop ? "sales-outreach" : `${deur.naam}-bericht`,
    subject,
    text,
    html,
    ...(parsed.inReplyTo ? { inReplyTo: parsed.inReplyTo } : {}),
    ...(bijlagen.length > 0 ? { attachments: bijlagen } : {}),
  });
  // het oorspronkelijke bericht krijgt "beantwoord"; lukt dat niet, dan is de mail toch gewoon verstuurd
  const cfg = parsed.antwoordOpUid && result.delivered ? imapConfig() : null;
  if (cfg && parsed.antwoordOpUid) await zetVlag(cfg, parsed.antwoordOpUid, "+FLAGS (\\Seen \\Answered)").catch(() => undefined);

  await recordAudit({
    category: "ADMIN",
    action: `${deur.naam}.mail.sent`,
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
    ...(verkoop ? { soort: "verkoop" } : {}),
  });
}
