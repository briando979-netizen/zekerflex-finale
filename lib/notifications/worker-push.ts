import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { notifyNearbyOpenShifts } from "@/lib/notifications/geo-push";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { pushDay, type WorkerPushTexts } from "@/lib/i18n/worker-push";
import type { Locale } from "@/lib/i18n/config";
import { ruimVerlopenReactiesOp } from "@/lib/offers/expire";
import { ruimPushMarkeringenOp } from "@/lib/notifications/push-eenmalig";
import { plekVoorWerker } from "@/lib/shifts/place-label";
import { incheckenVereist } from "@/lib/checkin/vereist";
import { afhandelRonde } from "@/lib/notifications/afhandel-ronde";
import { trekReactiesAutomatischIn } from "@/lib/shifts/auto-intrekken";
import { AFZEG_SEINTJE_VOOR_MS, afzegSeintjeAanDeBeurt, afzegSeintjeVenster } from "@/lib/shifts/afzeg-seintje";
import { ANNULEER_TERMIJNEN } from "@/lib/shifts/annuleertermijn";

// ---------------------------------------------------------------------------
// Push notifications for werknemers (app + web). Each one is sent at most
// once per assignment/user (KV "push-sent:<kind>:<id>", claimed BEFORE
// sending so two overlapping sweeps can't double-send):
//   selected  — "Je bent uitgekozen" right after an assignment is made
//   day       — the day before (≈24h) "bereid je goed voor"
//   soon      — ≈2 hours before
//   start     — at the start "check in"
//   end       — right after the end "dien je uren in" (9 dec 2026; alleen zolang er geen uren zijn ingediend)
//   profile   — "vul je gegevens in om te beginnen" (max 3×, ≥3 days apart)
//   notchosen — "helaas niet uitgekozen": een reactie waar niet op gekozen werd
//               terwijl de klus al begon (lib/offers/expire.ts ruimt die op)
//   auto-ingetrokken — de reactie vervalt op het moment dat de werker zelf koos
//               (lib/shifts/auto-intrekken.ts, 9 dec 2026)
//   afzeg-bijna — ±6 uur voordat kosteloos afzeggen niet meer kan (lib/shifts/afzeg-seintje.ts, 9 dec 2026)
// sweepWorkerPushes() runs from the frequent notifications poll (throttled to
// once per 4 minutes through KV) and from the daily cron, so it works without
// a high-frequency scheduler.
// ---------------------------------------------------------------------------

const TZ = "Europe/Amsterdam";
const dayFmt = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
const timeFmt = new Intl.DateTimeFormat("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const H = 3_600_000;

async function claim(kind: string, id: string, ttlNote = ""): Promise<boolean> {
  const key = `push-sent:${kind}:${id}`;
  if (await kvGet(key)) return false;
  await kvSet(key, { at: new Date().toISOString(), note: ttlNote });
  return true;
}

function shiftUrl(shiftId: string): string {
  return `/dashboard/klussen/${shiftId}`;
}

interface Row {
  id: string;
  acceptedAt: Date;
  freelancer: { userId: string };
  shift: { id: string; title: string; startsAt: Date; branch: { name: string; tenantId: string; tenant: { name: string } } };
  /** alleen bij de herinneringen: de "check in"-melding opent de incheckpagina van dit urenbriefje */
  timesheet?: { id: string } | null;
}

/** "bij X": bij een klus op een los adres de bedrijfsnaam, niet "Eenmalige locatie — adres" (lib/shifts/place-label.ts). */
const plek = (r: Row): string => plekVoorWerker(r.shift.branch.name, r.shift.branch.tenant.name);

/** One push in the worker's own app language (lib/i18n/worker-push.ts); Dutch when none is stored. */
async function send(
  userId: string,
  build: (t: WorkerPushTexts, locale: Locale) => { title: string; body: string },
  shiftId: string,
  tag: string,
  ttlSeconds: number,
  url: string = shiftUrl(shiftId),
): Promise<void> {
  await sendLocalizedPush([userId], (t, locale) => ({ ...build(t, locale), data: { type: "SHIFT", url, tag }, ttlSeconds }));
}

/** Dutch keeps the long form ("donderdag 5 november om 09:00"); other languages the short "cz 5/11 09:00". */
const whenFor = (locale: Locale, d: Date) => (locale === "nl" ? `${dayFmt.format(d)} om ${timeFmt.format(d)}` : pushDay(locale, d));

/** "Je bent uitgekozen" for assignments made in the last 6 hours. */
async function selectedPushes(now: Date): Promise<number> {
  const rows: Row[] = await prisma.shiftAssignment.findMany({
    where: { cancelledAt: null, acceptedAt: { gte: new Date(now.getTime() - 6 * H) }, shift: { startsAt: { gt: now } } },
    select: { id: true, acceptedAt: true, freelancer: { select: { userId: true } }, shift: { select: { id: true, title: true, startsAt: true, branch: { select: { name: true, tenantId: true, tenant: { select: { name: true } } } } } } },
    take: 500,
  });
  let n = 0;
  for (const a of rows) {
    if (!(await claim("selected", a.id))) continue;
    await send(
      a.freelancer.userId,
      (t, locale) => ({ title: t.selectedTitle, body: t.selectedBody(a.shift.title, plek(a), whenFor(locale, a.shift.startsAt)) }),
      a.shift.id,
      `selected-${a.id}`,
      24 * 3600,
    );
    n += 1;
  }
  return n;
}

const REMINDERS = [
  { kind: "day", before: 24 * H, window: 10 * H, title: (t: WorkerPushTexts) => t.dayTitle, body: (t: WorkerPushTexts, r: Row) => t.dayBody(r.shift.title, plek(r), timeFmt.format(r.shift.startsAt)) },
  { kind: "soon", before: 2 * H, window: 90 * 60_000, title: (t: WorkerPushTexts) => t.soonTitle, body: (t: WorkerPushTexts, r: Row) => t.soonBody(r.shift.title, plek(r), timeFmt.format(r.shift.startsAt)) },
  { kind: "start", before: 0, window: 30 * 60_000, title: (t: WorkerPushTexts) => t.startTitle, body: (t: WorkerPushTexts, r: Row) => t.startBody(r.shift.title, plek(r)) },
] as const;

/** Reminders before/at the start of upcoming klussen. */
async function reminderPushes(now: Date): Promise<number> {
  const rows: Row[] = await prisma.shiftAssignment.findMany({
    where: {
      cancelledAt: null,
      shift: { status: { notIn: ["CANCELLED", "COMPLETED", "DRAFT"] }, startsAt: { gt: new Date(now.getTime() - 30 * 60_000), lt: new Date(now.getTime() + 25 * H) } },
    },
    select: { id: true, acceptedAt: true, freelancer: { select: { userId: true } }, shift: { select: { id: true, title: true, startsAt: true, branch: { select: { name: true, tenantId: true, tenant: { select: { name: true } } } } } }, timesheet: { select: { id: true } } },
    take: 2000,
  });
  let n = 0;
  for (const r of rows) {
    const msUntil = r.shift.startsAt.getTime() - now.getTime();
    // newest-applicable reminder only (no "morgen" an hour before the start)
    const due = REMINDERS.find((x) => msUntil <= x.before && msUntil > x.before - x.window);
    if (!due) continue;
    // skip "day" when the assignment was made less than 12h ago — they just got "uitgekozen"
    if (due.kind === "day" && now.getTime() - r.acceptedAt.getTime() < 12 * H) continue;
    // "Vergeet niet in te checken" past niet bij een bedrijf dat inchecken uit heeft staan (lib/checkin/vereist.ts)
    if (due.kind === "start" && !(await incheckenVereist(r.shift.branch.tenantId))) continue;
    if (!(await claim(due.kind, r.id))) continue;
    // bij de start meteen naar inchecken (eigen pagina), anders naar de klus
    const url = due.kind === "start" && r.timesheet ? `/dashboard/inchecken/${r.timesheet.id}` : shiftUrl(r.shift.id);
    await send(r.freelancer.userId, (t) => ({ title: due.title(t), body: due.body(t, r) }), r.shift.id, `${due.kind}-${r.id}`, Math.max(600, Math.round(due.window / 1000)), url);
    n += 1;
  }
  return n;
}

/** Hoe lang na de eindtijd de melding "dien je uren in" nog mag komen; daarna volgt de herinnering van de autopilot (6–72 uur). */
const EINDE_VENSTER_MS = 3 * H;

/**
 * "Je dienst zit erop, dien je uren in": direct na de eindtijd, één keer per inschrijving, en alleen zolang er nog geen
 * uren zijn ingediend. Opent het urenbriefje zelf als dat er al is.
 */
async function endPushes(now: Date): Promise<number> {
  const rows: (Row & { shift: { endsAt: Date } })[] = await prisma.shiftAssignment.findMany({
    where: {
      cancelledAt: null,
      shift: { status: { notIn: ["CANCELLED", "DRAFT"] }, endsAt: { gt: new Date(now.getTime() - EINDE_VENSTER_MS), lte: now } },
      OR: [{ timesheet: null }, { timesheet: { status: "DRAFT" } }],
    },
    select: { id: true, acceptedAt: true, freelancer: { select: { userId: true } }, shift: { select: { id: true, title: true, startsAt: true, endsAt: true, branch: { select: { name: true, tenantId: true, tenant: { select: { name: true } } } } } }, timesheet: { select: { id: true } } },
    take: 2000,
  });
  let n = 0;
  for (const r of rows) {
    if (!(await claim("end", r.id))) continue;
    const url = r.timesheet ? `/dashboard/uren/${r.timesheet.id}` : "/dashboard/uren";
    await send(r.freelancer.userId, (t) => ({ title: t.endTitle, body: t.endBody(r.shift.title, plek(r)) }), r.shift.id, `end-${r.id}`, 12 * 3600, url);
    n += 1;
  }
  return n;
}

/** De langste annuleringstermijn (een week): zo ver vooruit kan het einde van het kosteloos afzeggen liggen. */
const LANGSTE_TERMIJN_MS = Math.max(...ANNULEER_TERMIJNEN) * H;

/**
 * "Kosteloos afzeggen kan bijna niet meer": ±6 uur voordat de termijn van het bedrijf afloopt (lib/shifts/afzeg-seintje.ts),
 * één keer per inschrijving, met een knop naar de klus. Valt onder de pushsoort "herinneringen" (tag afzeg-bijna-…).
 */
async function afzegBijnaPushes(now: Date): Promise<number> {
  const rows: (Row & { shift: { annuleerUren: number } })[] = await prisma.shiftAssignment.findMany({
    where: {
      cancelledAt: null,
      shift: {
        status: { notIn: ["CANCELLED", "COMPLETED", "DRAFT"] },
        startsAt: { gt: now, lt: new Date(now.getTime() + LANGSTE_TERMIJN_MS + AFZEG_SEINTJE_VOOR_MS) },
      },
    },
    select: { id: true, acceptedAt: true, freelancer: { select: { userId: true } }, shift: { select: { id: true, title: true, startsAt: true, annuleerUren: true, branch: { select: { name: true, tenantId: true, tenant: { select: { name: true } } } } } } },
    take: 2000,
  });
  let n = 0;
  for (const r of rows) {
    const invoer = { startsAt: r.shift.startsAt, annuleerUren: r.shift.annuleerUren, acceptedAt: r.acceptedAt };
    if (!afzegSeintjeAanDeBeurt(invoer, now)) continue;
    if (!(await claim("afzeg-bijna", r.id))) continue;
    const { deadline } = afzegSeintjeVenster(invoer);
    await send(
      r.freelancer.userId,
      (t, locale) => ({ title: t.afzegBijnaTitle(r.shift.title), body: t.afzegBijnaBody(whenFor(locale, deadline)) }),
      r.shift.id,
      `afzeg-bijna-${r.id}`,
      // na het einde van het kosteloos afzeggen heeft de push geen zin meer
      Math.max(600, Math.round((deadline.getTime() - now.getTime()) / 1000)),
    );
    n += 1;
  }
  return n;
}

/** "Vul je gegevens in om te beginnen" — freelancers that aren't verified yet. */
async function profilePushes(now: Date): Promise<number> {
  const users = await prisma.user.findMany({
    where: {
      disabledAt: null,
      kycStatus: { not: "VERIFIED" },
      createdAt: { lt: new Date(now.getTime() - 24 * H) },
      memberships: { some: { role: "FREELANCER" } },
      webPushSubscriptions: { some: { disabledAt: null } },
    },
    select: { id: true },
    take: 500,
  });
  let n = 0;
  for (const u of users) {
    const key = `push-profile:${u.id}`;
    const st = (await kvGet<{ count: number; last: string }>(key)) ?? { count: 0, last: "1970-01-01T00:00:00Z" };
    if (st.count >= 3 || now.getTime() - new Date(st.last).getTime() < 3 * 24 * H) continue;
    await kvSet(key, { count: st.count + 1, last: now.toISOString() });
    await sendLocalizedPush([u.id], (t) => ({
      title: t.profileTitle,
      body: t.profileBody,
      data: { type: "PROFILE", url: "/dashboard/verificatie", tag: "profile-nudge" },
      ttlSeconds: 24 * 3600,
    }));
    n += 1;
  }
  return n;
}

export async function sweepWorkerPushes(now = new Date()): Promise<{ selected: number; reminders: number; uren: number; profile: number; geo: number; verlopen: number; afhandel: number; ingetrokken: number; afzegBijna: number }> {
  const [selected, reminders] = [await selectedPushes(now), await reminderPushes(now)];
  // ±6 uur vóór het einde van het kosteloos afzeggen (lib/shifts/afzeg-seintje.ts); een storing houdt de rest niet tegen
  const afzegBijna = await afzegBijnaPushes(now).catch((err: unknown) => {
    logger.warn("seintje kosteloos afzeggen mislukt", { error: err instanceof Error ? err.message : String(err) });
    return 0;
  });
  // een storing hier mag de rest van de ronde niet tegenhouden
  const uren = await endPushes(now).catch((err: unknown) => {
    logger.warn("melding uren indienen mislukt", { error: err instanceof Error ? err.message : String(err) });
    return 0;
  });
  // reacties en vervangingsverzoeken die bleven openstaan terwijl de klus al begon
  const opruim = await ruimVerlopenReactiesOp(now).catch((err: unknown) => {
    logger.warn("opruimen verlopen reacties mislukt", { error: err instanceof Error ? err.message : String(err) });
    return { reacties: 0, seintjes: 0, vervangingen: 0 };
  });
  // reacties die de werker zelf automatisch liet intrekken (lib/shifts/auto-intrekken.ts), na het opruimen hierboven
  const intrek = await trekReactiesAutomatischIn(now).catch((err: unknown) => {
    logger.warn("automatisch intrekken reacties mislukt", { error: err instanceof Error ? err.message : String(err) });
    return { ingetrokken: 0, opgeruimd: 0 };
  });
  // the profile nudge only in daytime (09–20h Amsterdam)
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: TZ }).format(now));
  const profile = hour >= 9 && hour < 20 ? await profilePushes(now) : 0;
  // te laat, morgen (bedrijf), beoordelen en documenten die verlopen (lib/notifications/afhandel-ronde.ts); gooit nooit
  const ronde = await afhandelRonde(now, hour);
  const afhandel = ronde.laat + ronde.morgen + ronde.beoordeel + ronde.document;
  // geo-targeted push for soon-starting, still-open shifts (daytime only)
  const geo = hour >= 8 && hour < 21 ? await notifyNearbyOpenShifts(now).catch(() => 0) : 0;
  // de eenmalige pushmarkeringen (volgers, job-alerts, geo) na 30 dagen weg; hooguit één keer per dag
  await ruimPushMarkeringenOp(now).catch(() => 0);
  return { selected, reminders, uren, profile, geo, verlopen: opruim.reacties + opruim.vervangingen, afhandel, ingetrokken: intrek.ingetrokken, afzegBijna };
}

/** Called from frequently-hit endpoints: runs the sweep at most once per 4 minutes. */
export async function maybeSweepWorkerPushes(): Promise<void> {
  const key = "push-sweep:last";
  const last = await kvGet<string>(key).catch(() => null);
  if (last && Date.now() - new Date(last).getTime() < 4 * 60_000) return;
  await kvSet(key, new Date().toISOString());
  try {
    const r = await sweepWorkerPushes();
    if (r.selected + r.reminders + r.uren + r.profile + r.geo + r.verlopen + r.afhandel + r.ingetrokken + r.afzegBijna > 0) logger.info("worker pushes sent", r);
  } catch (err) {
    logger.warn("worker push sweep failed", { error: (err as Error).message });
  }
}

/** Direct push when a reaction is declined (the accept case is covered by selectedPushes). */
export async function pushOfferDeclined(userId: string, shift: { id: string; title: string }): Promise<void> {
  await sendLocalizedPush([userId], (t) => ({
    title: t.declinedTitle,
    body: t.declinedBody(shift.title),
    data: { type: "SHIFT", url: "/dashboard/klussen", tag: `declined-${shift.id}` },
    ttlSeconds: 24 * 3600,
  })).catch(() => 0);
}
