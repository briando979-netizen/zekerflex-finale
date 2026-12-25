import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { kvGet, kvListValues, kvSet } from "@/lib/storage/kv";
import { listSubscribers } from "@/lib/newsletter/store";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { zonderEigenTestAccounts } from "@/lib/admin/eigen-test-regel";
import { nieuwsbriefVoornaam } from "@/lib/newsletter/voornaam";

// ---------------------------------------------------------------------------
// Who an admin broadcast goes to. "subscribers" are the double-opt-in
// newsletter list; the account audiences are registered users with a verified
// address, mailed as existing customers (soft opt-in) — so every such mail
// carries a one-click opt-out, stored as "mail-optout:<sha256(email)>".
// Anyone who opted out here, or unsubscribed from the newsletter, is skipped
// for every audience.
// ---------------------------------------------------------------------------

export const AUDIENCES = ["subscribers", "users", "freelancers", "employers", "everyone"] as const;
export type Audience = (typeof AUDIENCES)[number];

export const AUDIENCE_LABEL: Record<Audience, string> = {
  subscribers: "Nieuwsbrief-abonnees",
  users: "Alle gebruikers",
  freelancers: "Freelancers",
  employers: "Werkgevers",
  everyone: "Iedereen (abonnees + gebruikers)",
};

export interface Recipient {
  email: string;
  /** unsubscribe token for the mail footer */
  token: string;
  /** why they get it — drives the footer text */
  reason: "subscriber" | "account";
  /** voornaam uit het account, voor {voornaam} in de mail (lib/newsletter/voornaam.ts); ontbreekt als we hem niet kennen */
  voornaam?: string;
}

const OPTOUT_PREFIX = "mail-optout:";
const hashEmail = (email: string) => createHash("sha256").update(email).digest("hex");

function sign(email: string): string {
  return createHmac("sha256", env.AUTH_SECRET).update(`optout:${email}`).digest("base64url").slice(0, 22);
}

/** Opt-out token for an account holder: "u.<base64url(email)>.<hmac>". */
export function accountOptOutToken(email: string): string {
  return `u.${Buffer.from(email).toString("base64url")}.${sign(email)}`;
}

/** Returns the e-mail address when the token is a valid account opt-out token. */
export function verifyAccountOptOutToken(token: string): string | null {
  const m = /^u\.([A-Za-z0-9_-]{4,400})\.([A-Za-z0-9_-]{22})$/.exec(token);
  if (!m) return null;
  const email = Buffer.from(m[1]!, "base64url").toString("utf8");
  const a = Buffer.from(sign(email));
  const b = Buffer.from(m[2]!);
  return a.length === b.length && timingSafeEqual(a, b) ? email : null;
}

export async function optOutAccountMail(email: string): Promise<void> {
  const key = `${OPTOUT_PREFIX}${hashEmail(email)}`;
  if (await kvGet(key)) return;
  await kvSet(key, { email, at: new Date().toISOString() });
}

async function optedOut(): Promise<Set<string>> {
  const rows = await kvListValues<{ email: string }>(OPTOUT_PREFIX, 50_000);
  return new Set(rows.map((r) => r.email.toLowerCase()));
}

async function accountEmails(audience: Audience): Promise<{ email: string; voornaam: string | null }[]> {
  const roles =
    audience === "freelancers"
      ? (["FREELANCER"] as const)
      : audience === "employers"
        ? (["HQ_ADMIN", "LOCAL_MANAGER"] as const)
        : null;
  const users = await prisma.user.findMany({
    where: {
      disabledAt: null,
      emailVerifiedAt: { not: null },
      ...(roles ? { memberships: { some: { role: { in: [...roles] } } } } : {}),
      // de privé-accounts van de eigenaar (lib/admin/eigen-test-regel.ts) staan niet in een nieuwsbrief
      ...zonderEigenTestAccounts(await leesEigenTest()),
    },
    select: { email: true, fullName: true },
  });
  return users.map((u) => ({ email: u.email.toLowerCase(), voornaam: nieuwsbriefVoornaam(u.fullName) }));
}

/** De voornamen van abonnees die ook een account hebben (adres in kleine letters → voornaam). */
async function voornamenVanAbonnees(emails: string[]): Promise<Map<string, string>> {
  const uit = new Map<string, string>();
  if (emails.length === 0) return uit;
  const users = await prisma.user.findMany({
    where: { email: { in: emails, mode: "insensitive" } },
    select: { email: true, fullName: true },
  });
  for (const u of users) {
    const v = nieuwsbriefVoornaam(u.fullName);
    if (v) uit.set(u.email.toLowerCase(), v);
  }
  return uit;
}

/**
 * Alle adressen die zich afmeldden: voor de nieuwsbrief (abonnee "unsubscribed") of via de afmeldlink van een mail aan
 * accounthouders (mail-optout:). Voor een eenmalige mail aan accounthouders buiten resolveAudience om (lib/newsletter/aanbrengbonus-melding.ts).
 */
export async function afgemeldeAdressen(): Promise<Set<string>> {
  const [subs, blocked] = await Promise.all([listSubscribers(), optedOut()]);
  for (const s of subs) if (s.status === "unsubscribed") blocked.add(s.email.toLowerCase());
  return blocked;
}

export async function resolveAudience(audience: Audience): Promise<Recipient[]> {
  const [subs, blocked] = await Promise.all([listSubscribers(), optedOut()]);
  for (const s of subs) if (s.status === "unsubscribed") blocked.add(s.email.toLowerCase());

  const out = new Map<string, Recipient>();
  if (audience === "subscribers" || audience === "everyone") {
    const abonnees = subs.filter((s) => s.status === "confirmed" && !blocked.has(s.email));
    const voornamen = await voornamenVanAbonnees(abonnees.map((s) => s.email));
    for (const s of abonnees) {
      const voornaam = voornamen.get(s.email);
      out.set(s.email, { email: s.email, token: s.token, reason: "subscriber", ...(voornaam ? { voornaam } : {}) });
    }
  }
  if (audience !== "subscribers") {
    for (const { email, voornaam } of await accountEmails(audience)) {
      if (blocked.has(email) || out.has(email)) continue;
      out.set(email, { email, token: accountOptOutToken(email), reason: "account", ...(voornaam ? { voornaam } : {}) });
    }
  }
  return [...out.values()];
}

/** Per doelgroep: hoeveel ontvangers, en hoeveel daarvan een bekende voornaam hebben (voor {voornaam} in de mail). */
export async function audienceTellingen(): Promise<{ aantal: Record<Audience, number>; metVoornaam: Record<Audience, number> }> {
  const lijsten = await Promise.all(AUDIENCES.map(async (a) => [a, await resolveAudience(a)] as const));
  return {
    aantal: Object.fromEntries(lijsten.map(([a, r]) => [a, r.length])) as Record<Audience, number>,
    metVoornaam: Object.fromEntries(lijsten.map(([a, r]) => [a, r.filter((x) => x.voornaam).length])) as Record<Audience, number>,
  };
}

export async function audienceCounts(): Promise<Record<Audience, number>> {
  return (await audienceTellingen()).aantal;
}
