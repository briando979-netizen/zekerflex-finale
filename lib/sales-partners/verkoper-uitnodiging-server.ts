import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { recordAudit } from "@/lib/audit";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { sendMail, mailShell, mailButton } from "@/lib/mail";
import { escapeHtml } from "@/lib/mail/vorm";
import { CONTACTS } from "@/lib/seo";
import { zetSalesPartner } from "@/lib/sales-partners/store";
import {
  UITNODIGINGEN_SLEUTEL,
  UITNODIGING_GELDIG_DAGEN,
  leesUitnodigingen,
  normaliseerEmail,
  verkoperMailTekst,
  type VerkoperUitnodiging,
} from "@/lib/sales-partners/verkoper-uitnodiging";

// ---------------------------------------------------------------------------
// Het KV- en mailwerk achter Beheer → Sales partners → "Verkoper uitnodigen" (zie verkoper-uitnodiging.ts voor de opzet).
// De link in de mail is een getekende token (zelfde manier als lib/sales/invite.ts) naar /uitnodiging/verkoper; die pagina
// toont wat het is en stuurt door naar aanmelden of inloggen. Het aanzetten zelf hangt niet aan de token maar aan het
// e-mailadres op de wachtlijst: wie met dat adres een account maakt, wordt partner (activeerVerkoperNaAanmelden).
// ---------------------------------------------------------------------------

const ISSUER = "zekerflex.verkoper-uitnodiging";
const sleutel = (): Uint8Array => new TextEncoder().encode(env.AUTH_SECRET);
const basis = (): string => env.APP_BASE_URL.replace(/\/$/, "");

export interface VerkoperToken {
  email: string;
  naam: string;
}

export async function tekenVerkoperToken(p: VerkoperToken): Promise<string> {
  return new SignJWT({ email: p.email, naam: p.naam })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setExpirationTime(`${UITNODIGING_GELDIG_DAGEN}d`)
    .sign(sleutel());
}

export async function leesVerkoperToken(token: string | undefined): Promise<VerkoperToken | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sleutel(), { issuer: ISSUER });
    const email = normaliseerEmail(payload.email);
    if (!email) return null;
    return { email, naam: typeof payload.naam === "string" ? payload.naam : "" };
  } catch {
    return null;
  }
}

export const verkoperUitnodigingUrl = (token: string): string => `${basis()}/uitnodiging/verkoper?token=${encodeURIComponent(token)}`;

export async function leesVerkoperUitnodigingen(): Promise<Record<string, VerkoperUitnodiging>> {
  try {
    return leesUitnodigingen(await kvGet<unknown>(UITNODIGINGEN_SLEUTEL));
  } catch {
    return {};
  }
}

async function schrijfUitnodigingen(set: Record<string, VerkoperUitnodiging>): Promise<void> {
  await kvSet(UITNODIGINGEN_SLEUTEL, set);
}

async function mailVerkoper(email: string, naam: string, url: string, heeftAccount: boolean): Promise<boolean> {
  const m = verkoperMailTekst({ naam, url, heeftAccount });
  const res = await sendMail({
    to: email,
    replyTo: CONTACTS.uitzendbureau,
    kind: "verkoper-uitnodiging",
    subject: m.subject,
    text: m.text,
    html: mailShell(
      m.kop,
      `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(m.alinea1)}</p>
       <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A42">${escapeHtml(m.alinea2)}</p>
       <p style="margin:0 0 20px">${mailButton(url, m.knop)}</p>
       <p style="margin:0;font-size:12px;color:#667469">Werkt de knop niet? Kopieer: <br><span style="word-break:break-all">${escapeHtml(url)}</span></p>`,
    ),
  });
  if (!res.delivered) logger.warn("verkoper-uitnodiging niet afgeleverd", { heeftAccount, transport: res.transport, error: res.error ?? null });
  return res.delivered;
}

export type UitnodigUitkomst =
  /** had al een account: staat nu aan als partner */
  | { status: "partner"; gemaild: boolean }
  /** nog geen account: staat op de wachtlijst en kreeg de link */
  | { status: "uitgenodigd" };

/**
 * Beheer nodigt een verkoper uit op e-mailadres. Met een account: meteen partner plus een mail naar /partner (mislukt de
 * mail, dan is hij toch partner; de uitkomst zegt het). Zonder account: eerst de mail, pas als die weg is op de wachtlijst.
 * Opnieuw aanroepen voor iemand op de wachtlijst mailt de link nog eens.
 */
export async function nodigVerkoperUit(invoer: { email: string; naam?: string }, door: { userId: string }, nu: Date = new Date()): Promise<UitnodigUitkomst> {
  const email = normaliseerEmail(invoer.email);
  const naam = (invoer.naam ?? "").trim().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw AppError.validation("Vul een geldig e-mailadres in.");

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, fullName: true } });
  if (user) {
    await zetSalesPartner(user.id, true, door, nu);
    const gemaild = await mailVerkoper(email, naam || user.fullName, `${basis()}/login?callbackUrl=${encodeURIComponent("/partner")}`, true);
    return { status: "partner", gemaild };
  }

  const token = await tekenVerkoperToken({ email, naam });
  const gemaild = await mailVerkoper(email, naam, verkoperUitnodigingUrl(token), false);
  if (!gemaild) throw AppError.precondition("De uitnodiging kon niet gemaild worden. Controleer het e-mailadres en probeer het later opnieuw.");

  const set = await leesVerkoperUitnodigingen();
  const bestaand = set[email];
  set[email] = { naam: naam || bestaand?.naam || "", door: door.userId, op: bestaand?.op ?? nu.toISOString(), gemaildOp: nu.toISOString() };
  await schrijfUitnodigingen(set);
  await recordAudit({
    category: "ADMIN",
    action: "salespartner.uitgenodigd",
    actorUserId: door.userId,
    actorLabel: "user",
    summary: bestaand ? "Verkoper opnieuw uitgenodigd per mail (nog geen account)" : "Verkoper uitgenodigd per mail (nog geen account)",
    targetType: "user",
    targetId: door.userId,
  });
  return { status: "uitgenodigd" };
}

/** Het beheer trekt een uitnodiging in: de link in de mail doet dan niets meer. Geeft terug of er iets op de lijst stond. */
export async function trekVerkoperUitnodigingIn(rawEmail: string, door: { userId: string }): Promise<boolean> {
  const email = normaliseerEmail(rawEmail);
  const set = await leesVerkoperUitnodigingen();
  if (!Object.hasOwn(set, email)) return false;
  delete set[email];
  await schrijfUitnodigingen(set);
  await recordAudit({
    category: "ADMIN",
    action: "salespartner.uitnodiging.ingetrokken",
    actorUserId: door.userId,
    actorLabel: "user",
    summary: "Uitnodiging voor een verkoper ingetrokken",
    targetType: "user",
    targetId: door.userId,
  });
  return true;
}

/**
 * Na het aanmaken van een account (app/register/actions.ts) of bij het openen van /uitnodiging/verkoper met een account:
 * staat dit e-mailadres op de wachtlijst, dan wordt de gebruiker partner en gaat hij van de lijst. Gooit nooit.
 */
export async function activeerVerkoperNaAanmelden(userId: string, rawEmail: string, nu: Date = new Date()): Promise<boolean> {
  const email = normaliseerEmail(rawEmail);
  if (!email) return false;
  try {
    const set = await leesVerkoperUitnodigingen();
    const w = set[email];
    if (!w) return false;
    await zetSalesPartner(userId, true, { userId: w.door }, nu);
    delete set[email];
    await schrijfUitnodigingen(set);
    return true;
  } catch (err) {
    logger.warn("verkoper aanzetten na aanmelden mislukt", { userId, error: (err as Error).message });
    return false;
  }
}
