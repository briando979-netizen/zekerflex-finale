import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { recordAudit } from "@/lib/audit";
import { sendMail } from "@/lib/mail";
import { mailTaalVoorWerker } from "@/lib/mail/taal";
import { passwordResetEmailT, geenWachtwoordEmailT } from "@/lib/mail/werker/wachtwoord";
import { fixedWindow, privateRateLimitIdentifier } from "@/lib/rate-limit";
import { clearLoginFailures } from "@/lib/auth/login-throttle";
import { trekSessiesIn } from "@/lib/auth/sessie-intrekken";
import { isBreached, scorePassword } from "@/lib/auth/password";
import { wisPasskeysNaHerstel } from "@/lib/auth/passkey/beheer";

// ---------------------------------------------------------------------------
// Password reset. Tokens live in Postgres (PasswordResetToken), isolated from
// the e-mail-verification tokens. One-time use, 1 hour TTL. No user
// enumeration on the request step.
//
// Previously these tokens (and the request cooldown) lived on local disk / an
// in-process Map — both unreliable on Vercel's serverless functions, whose
// filesystem is read-only outside /tmp and whose /tmp is not shared across
// invocations, and whose process memory does not persist across cold starts.
// ---------------------------------------------------------------------------

const TTL_SECONDS = 60 * 60;

export async function requestPasswordReset(rawEmail: string, ip = "local"): Promise<void> {
  const email = rawEmail.toLowerCase().trim();

  // Redis-backed cooldown so the endpoint can't be used to blast mail — works
  // across every serverless instance, unlike an in-process Map.
  const gate = await fixedWindow(`password-reset:rl:${privateRateLimitIdentifier(email)}`, 1, 60);
  if (!gate.ok) return;
  // Ook per adres (IP): anders kan één bron per minuut onbeperkt verschillende
  // bestaande adressen laten mailen (mail-bombing via ons domein). 5 per 10 min, 30 per dag.
  if (ip !== "local") {
    const kort = await fixedWindow(`rl:ip:password-reset:${ip}`, 5, 600);
    const dag = await fixedWindow(`rl:ip:password-reset-dag:${ip}`, 30, 86_400);
    if (!kort.ok || !dag.ok) return;
  }

  const user = await prisma.user.findFirst({
    where: { email, disabledAt: null },
    select: { id: true, fullName: true, email: true, passwordHash: true },
  });
  // Onbekend adres: stil blijven (geen enumeratie van wie wel/niet bestaat).
  if (!user) return;
  const heeftWachtwoord = Boolean(user.passwordHash);

  const token = randomBytes(24).toString("base64url");
  await prisma.passwordResetToken.create({
    data: { id: token, userId: user.id, expiresAt: new Date(Date.now() + TTL_SECONDS * 1000) },
  });

  const link = `${env.APP_BASE_URL.replace(/\/+$/, "")}/wachtwoord-herstellen?token=${token}`;
  const taal = await mailTaalVoorWerker(user.id);
  // Account zonder wachtwoord (aangemeld met Google): een gewone herstelmail is
  // verwarrend en de persoon blijft buitengesloten (dit was eerder een stille
  // "return", waardoor Google-gebruikers nooit iets kregen). Stuur in plaats
  // daarvan uitleg "je logt in met Google" + dezelfde link om alsnog een
  // wachtwoord in te stellen (completePasswordReset zet er ook een als er nog
  // geen was).
  const tpl = heeftWachtwoord
    ? passwordResetEmailT(user.fullName, link, taal)
    : geenWachtwoordEmailT(user.fullName, link, taal);
  const res = await sendMail({ ...tpl, to: user.email }).catch((err: unknown) => {
    logger.warn("wachtwoordherstel: mail versturen mislukt", { userId: user.id, error: (err as Error).message });
    return null;
  });
  // Geen melding aan de aanvrager: die mag niet merken of een adres bestaat. Alleen in het log.
  if (res && !res.delivered) logger.warn("wachtwoordherstel: mail niet afgeleverd", { userId: user.id, transport: res.transport });

  await recordAudit({
    category: "SECURITY",
    action: heeftWachtwoord ? "auth.password.reset_requested" : "auth.password.reset_requested_oauth",
    actorUserId: user.id,
    actorLabel: "user",
    summary: heeftWachtwoord
      ? `Wachtwoordherstel aangevraagd voor ${user.email}`
      : `Inloglink gestuurd (Google-account zonder wachtwoord) voor ${user.email}`,
    targetType: "user",
    targetId: user.id,
  });
  logger.info("password reset requested", { userId: user.id, delivered: res?.delivered, wachtwoordAanwezig: heeftWachtwoord });
}

export interface ResetResult {
  ok: boolean;
  reason?: string;
}

async function consume(token: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  // Atomic delete-and-return: a concurrent second use of the same token
  // (double-click, replay) finds nothing to delete and fails closed.
  let rec: { userId: string; expiresAt: Date };
  try {
    rec = await prisma.passwordResetToken.delete({ where: { id: token } });
  } catch {
    return null;
  }
  if (rec.expiresAt.getTime() < Date.now()) return null;
  return rec.userId;
}

/** True when the token is still valid — used to show the form or an error. */
export async function isResetTokenValid(token: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return false;
  const rec = await prisma.passwordResetToken.findUnique({
    where: { id: token },
    select: { expiresAt: true },
  });
  return Boolean(rec && rec.expiresAt.getTime() >= Date.now());
}

export async function completePasswordReset(token: string, newPassword: string): Promise<ResetResult> {
  if (newPassword.length < 8) {
    return { ok: false, reason: "Kies een wachtwoord van minstens 8 tekens." };
  }
  if (!(await isResetTokenValid(token))) {
    return { ok: false, reason: "Deze herstellink is verlopen of al gebruikt. Vraag een nieuwe aan." };
  }

  const strength = scorePassword(newPassword);
  if (strength.score < 2) {
    return { ok: false, reason: strength.warnings[0] ?? "Kies een sterker wachtwoord." };
  }
  if (await isBreached(newPassword)) {
    return { ok: false, reason: "Dit wachtwoord staat in bekende datalekken. Kies een ander wachtwoord." };
  }

  const userId = await consume(token);
  if (!userId) {
    return { ok: false, reason: "Deze herstellink is verlopen of al gebruikt. Vraag een nieuwe aan." };
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
    select: { email: true },
  });
  // Proving account ownership via a mailed reset link is exactly the
  // recovery path a login-throttle lockout should respect — without this,
  // a locked-out user who correctly resets their password stays locked out
  // anyway for the full window, unable to ever place the one login attempt
  // that would otherwise have cleared it.
  await clearLoginFailures(updated.email.toLowerCase().trim());
  // wie zijn wachtwoord herstelt, verwacht dat een gestolen sessie niet blijft werken: alle bestaande sessies vervallen
  await trekSessiesIn(userId).catch((err) => logger.warn("sessies intrekken na wachtwoordherstel mislukt", { error: (err as Error).message }));
  await recordAudit({
    category: "SECURITY",
    action: "auth.password.reset",
    severity: "warning",
    actorUserId: userId,
    actorLabel: "user",
    summary: "Wachtwoord opnieuw ingesteld via herstellink",
    targetType: "user",
    targetId: userId,
  });
  // Wie zijn account terugpakt, moet ook een passkey kwijt die een ander er bij
  // heeft gezet: alle passkeys weg, met audit en mail (lib/auth/passkey/beheer.ts).
  // Het wachtwoord is op dit punt al gewijzigd en de link verbruikt: een fout hier
  // mag het herstel niet als mislukt melden, maar moet wel opvallen in het logboek.
  try {
    await wisPasskeysNaHerstel(userId);
  } catch (err) {
    logger.error("passkeys wissen na wachtwoordherstel mislukt", { userId, error: (err as Error).message });
  }
  logger.info("password reset completed", { userId });
  return { ok: true };
}
