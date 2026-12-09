import { isTenantVerified } from "@/lib/company/verified";
import {
  MatchStatus,
  ShiftStatus,
  type Prisma,
  type TravelMode,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { redis, acquireLock } from "@/lib/redis";
import { logger } from "@/lib/logger";
import { AppError } from "@/lib/errors";
import { sendShiftOffer } from "@/lib/notifications/push";
import { mailKlusVoorstel } from "@/lib/notifications/klus-mail";
import { mayPingNow } from "@/lib/notifications/timing";
import { pushUitgezetVoor } from "@/lib/notifications/push-voorkeur";
import { recordEngagement } from "@/lib/engagement/events";
import { ensureModelAgreement } from "@/lib/agreements/model-agreement";
import { isBelgischeKlus } from "@/lib/belgie/klus-kern";
import { myOfferForShift } from "@/lib/offers/store";
import { leggReactieVast } from "@/lib/matching/reactie";
import { lockShiftSeats } from "@/lib/shifts/seat-lock";
import { isTestklus } from "@/lib/shifts/testklus";
import { isEigenTestKlus } from "@/lib/admin/eigen-test-kern";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { isEigenTestBedrijf } from "@/lib/admin/eigen-test-regel";
import { testklusOntvangers } from "@/lib/shifts/testklus-db";
import { findOverlappingShift, overlapMessageSelf } from "@/lib/shifts/worker-overlap";
import { dispatchWebhook } from "@/lib/webhooks/dispatcher";
import { plekVoorWerker } from "@/lib/shifts/place-label";
import { pushRate } from "@/lib/i18n/worker-push";
import { eisJongerenRegels } from "@/lib/jongeren/poort";
import { pushNiemandGevonden } from "@/lib/notifications/afhandel-push";

// ---------------------------------------------------------------------------
// Realtime notification dispatcher
//
// The matching engine hands us a score-ranked list of eligible freelancers.
// We push a first wave of offers immediately and stash the remainder in a
// Redis list. A follow-up job (sorted-set, scored by expiry) fires when the
// wave's TTL elapses: it expires the unanswered offers and promotes the next
// wave until the shift is filled or the queue is exhausted.
//
// Keys (all TTL'd to 24h):
//   zf:match:queue:<shiftId>   LIST  - remaining WaveCandidate JSON blobs
//   zf:match:state:<shiftId>   HASH  - { waveSize, offerTtlMinutes, wave, seats }
//   zf:match:followups         ZSET  - member "<shiftId>::<wave>", score = dueAtMs
// ---------------------------------------------------------------------------

export interface WaveCandidate {
  freelancerId: string;
  score: number;
  travelMinutes: number;
  travelMode: TravelMode;
}

interface WaveState {
  waveSize: number;
  offerTtlMinutes: number;
  wave: number;
  seats: number;
}

const MAX_WAVES = 25;
const KEY_TTL_SECONDS = 60 * 60 * 24;
const MATCHABLE: ShiftStatus[] = [
  ShiftStatus.OPEN,
  ShiftStatus.MATCHING,
  ShiftStatus.PARTIALLY_FILLED,
];

const queueKey = (id: string) => `zf:match:queue:${id}`;
const stateKey = (id: string) => `zf:match:state:${id}`;
const FOLLOWUP_ZSET = "zf:match:followups";

// --- helpers ---------------------------------------------------------------

async function readState(shiftId: string): Promise<WaveState | null> {
  const raw = await redis.hgetall(stateKey(shiftId));
  if (!raw || Object.keys(raw).length === 0) return null;
  return {
    waveSize: Number(raw.waveSize ?? "1") || 1,
    offerTtlMinutes: Number(raw.offerTtlMinutes ?? "20") || 20,
    wave: Number(raw.wave ?? "0") || 0,
    seats: Number(raw.seats ?? "0") || 0,
  };
}

async function seatInfo(
  shiftId: string,
): Promise<{ open: number; status: ShiftStatus } | null> {
  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    select: { positions: true, status: true },
  });
  if (!shift) return null;
  const taken = await prisma.shiftAssignment.count({
    where: { shiftId, cancelledAt: null },
  });
  return { open: shift.positions - taken, status: shift.status };
}

async function cleanup(shiftId: string): Promise<void> {
  await redis.del(queueKey(shiftId), stateKey(shiftId));
}

function lpopResult(value: string | string[] | null): string[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

/**
 * True when a shift has live wave state in Redis. A MATCHING shift with no
 * state left is orphaned - either every candidate was exhausted (handled by
 * `processMatchingFollowups`, which reverts to OPEN) or the hard `MAX_WAVES`
 * cap was hit, which today does NOT revert the status. Used by the
 * orchestration snapshot to surface shifts stuck this way.
 */
export async function hasActiveWaveState(shiftId: string): Promise<boolean> {
  return (await redis.exists(stateKey(shiftId))) > 0;
}

/** Count MATCHING shifts with no live wave state - the MAX_WAVES dead end. */
export async function countStuckMatchingShifts(): Promise<number> {
  const shifts = await prisma.shift.findMany({
    where: { status: ShiftStatus.MATCHING },
    select: { id: true },
    take: 200,
  });
  if (shifts.length === 0) return 0;
  const flags = await Promise.all(
    shifts.map((s) => hasActiveWaveState(s.id)),
  );
  return flags.filter((active) => !active).length;
}

// --- public API -----------------------------------------------------------

/**
 * Seed the queue for a shift and immediately dispatch the first wave.
 * Returns the number of offers actually pushed in wave 1.
 */
export async function enqueueShiftMatching(
  shiftId: string,
  ranked: WaveCandidate[],
  opts: { waveSize: number; offerTtlMinutes: number; seats: number },
): Promise<number> {
  if (opts.seats <= 0 || ranked.length === 0) return 0;

  const pipe = redis.multi();
  pipe.del(queueKey(shiftId));
  pipe.rpush(queueKey(shiftId), ...ranked.map((c) => JSON.stringify(c)));
  pipe.hset(stateKey(shiftId), {
    waveSize: String(Math.max(1, Math.floor(opts.waveSize))),
    offerTtlMinutes: String(Math.max(1, Math.floor(opts.offerTtlMinutes))),
    wave: "0",
    seats: String(opts.seats),
  });
  pipe.expire(queueKey(shiftId), KEY_TTL_SECONDS);
  pipe.expire(stateKey(shiftId), KEY_TTL_SECONDS);
  await pipe.exec();

  return dispatchNextWave(shiftId);
}

/**
 * Pop the next wave off the queue, mark the offers NOTIFIED, send the pushes and
 * schedule the follow-up. Safe to call concurrently - guarded by a Redis lock.
 */
export async function dispatchNextWave(shiftId: string): Promise<number> {
  const unlock = await acquireLock(`match:wave:${shiftId}`, 15_000);
  if (!unlock) return 0;
  const log = logger.child({ shiftId, module: "dispatcher" });

  try {
    const state = await readState(shiftId);
    if (!state) return 0;
    if (state.wave >= MAX_WAVES) {
      await cleanup(shiftId);
      return 0;
    }

    const seats = await seatInfo(shiftId);
    if (!seats || seats.open <= 0 || !MATCHABLE.includes(seats.status)) {
      await cleanup(shiftId);
      return 0;
    }

    // Notify enough people to plausibly fill the remaining seats.
    const takeCount = Math.max(state.waveSize, seats.open);
    const items = lpopResult(
      (await redis.lpop(queueKey(shiftId), takeCount)) as
        | string
        | string[]
        | null,
    );
    if (items.length === 0) {
      await cleanup(shiftId);
      return 0;
    }

    const candidates: WaveCandidate[] = [];
    for (const raw of items) {
      try {
        candidates.push(JSON.parse(raw) as WaveCandidate);
      } catch {
        /* skip a malformed queue entry */
      }
    }

    const [shift, contactWindows] = await Promise.all([
      prisma.shift.findUniqueOrThrow({
        where: { id: shiftId },
        select: {
          title: true,
          hourlyRateCents: true,
          createdAt: true,
          branch: { select: { name: true, city: true, tenantId: true, tenant: { select: { name: true } } } },
        },
      }),
      prisma.freelancerProfile.findMany({
        where: { id: { in: candidates.map((c) => c.freelancerId) } },
        select: {
          id: true,
          userId: true,
          timezone: true,
          quietHoursStart: true,
          quietHoursEnd: true,
          learnedActiveHours: true,
        },
      }),
    ]);
    const windowById = new Map(contactWindows.map((w) => [w.id, w]));
    // pushvoorkeuren (lib/notifications/push-voorkeur.ts): wie "Nieuwe klussen" uit zette, krijgt het voorstel wel in de app,
    // maar geen push en geen mail, net als in de stille uren. Een storing = gewoon sturen.
    const geenKlusPush = await pushUitgezetVoor(
      contactWindows.map((w) => w.userId).filter((u): u is string => typeof u === "string"),
      "nieuweKlussen",
    );

    // Een testklus nooit naar echte werkers, ook niet uit een wachtrij van vóór
    // die regel of uit de roosterplanner (lib/shifts/testklus-db.ts). Wie eruit
    // valt, houdt een stil voorstel (SCORED): geen push, geen mail.
    let golf = candidates;
    const eigenTest = await leesEigenTest();
    const eigenTestKlus = isEigenTestKlus(eigenTest, { tenantId: shift.branch.tenantId, createdAt: shift.createdAt });
    // een klus van een eigen-testbedrijf, ook van vóór de markering, gaat alleen naar interne en eigen-test-accounts
    if (isEigenTestBedrijf(eigenTest, shift.branch.tenantId) || isTestklus({ title: shift.title, bedrijf: shift.branch.tenant.name, eigenTest: eigenTestKlus })) {
      const intern = new Set((await testklusOntvangers(shift.branch.tenantId)).map((o) => o.freelancerId));
      golf = candidates.filter((c) => intern.has(c.freelancerId));
    }

    const nextWave = state.wave + 1;
    const expiresAt = new Date(Date.now() + state.offerTtlMinutes * 60_000);
    let dispatched = 0;
    let pushSuppressed = 0;

    for (const cand of golf) {
      const updated = await prisma.shiftMatch.updateMany({
        where: {
          shiftId,
          freelancerId: cand.freelancerId,
          status: { in: [MatchStatus.SCORED, MatchStatus.NOTIFIED] },
        },
        data: {
          status: MatchStatus.NOTIFIED,
          notifiedAt: new Date(),
          expiresAt,
        },
      });
      if (updated.count === 0) continue; // already responded / assigned

      // The offer is now live in-app either way. Skip only the push ping when
      // the freelancer is inside their local quiet-hours window.
      const w = windowById.get(cand.freelancerId);
      const mayPush =
        !w ||
        mayPingNow({
          timezone: w.timezone,
          quietHoursStart: w.quietHoursStart,
          quietHoursEnd: w.quietHoursEnd,
          learnedActiveHours: w.learnedActiveHours,
        });
      if (!mayPush || (w?.userId !== undefined && geenKlusPush.has(w.userId))) {
        pushSuppressed += 1;
        dispatched += 1;
        continue;
      }

      const bereikt = await sendShiftOffer({
        freelancerId: cand.freelancerId,
        shiftId,
        // in de app-taal van de werker, en bij een los adres de bedrijfsnaam (lib/shifts/place-label.ts)
        teksten: (t) => ({
          title: t.offerTitle(shift.title),
          body: t.offerBody(plekVoorWerker(shift.branch.name, shift.branch.tenant.name), shift.branch.city, pushRate(t, shift.hourlyRateCents), cand.travelMinutes),
        }),
        data: {
          score: cand.score.toFixed(3),
          wave: String(nextWave),
          travelMinutes: String(cand.travelMinutes),
          travelMode: cand.travelMode,
          expiresAt: expiresAt.toISOString(),
        },
      });
      // Geen pushmelding aangekomen: dan per mail (lib/notifications/klus-mail.ts). Los van deze
      // ronde, zodat het versturen het slot op de klus niet vasthoudt.
      if (!bereikt) {
        void mailKlusVoorstel({ freelancerId: cand.freelancerId, shiftId, travelMinutes: cand.travelMinutes }).catch((err: unknown) =>
          log.warn("klusvoorstel per mail mislukt", { freelancerId: cand.freelancerId, error: err instanceof Error ? err.message : String(err) }),
        );
      }
      dispatched += 1;
    }

    await redis.hset(stateKey(shiftId), {
      wave: String(nextWave),
      seats: String(seats.open),
    });
    await redis.zadd(
      FOLLOWUP_ZSET,
      String(Date.now() + state.offerTtlMinutes * 60_000),
      `${shiftId}::${nextWave}`,
    );

    if (
      dispatched > 0 &&
      seats.status !== ShiftStatus.MATCHING &&
      seats.status !== ShiftStatus.PARTIALLY_FILLED
    ) {
      await prisma.shift.update({
        where: { id: shiftId },
        data: { status: ShiftStatus.MATCHING },
      });
    }

    log.info("wave dispatched", {
      wave: nextWave,
      dispatched,
      pushSuppressed,
      seatsOpen: seats.open,
    });
    return dispatched;
  } finally {
    await unlock();
  }
}

/**
 * Follow-up worker tick. Processes every wave whose TTL has elapsed: expires
 * unanswered offers, then promotes the next wave (or cleans up).
 */
export async function processMatchingFollowups(
  nowMs: number = Date.now(),
): Promise<{ processed: number; redispatched: number; exhausted: number }> {
  const due = (await redis.zrangebyscore(
    FOLLOWUP_ZSET,
    "-inf",
    String(nowMs),
    "LIMIT",
    0,
    100,
  )) as string[];

  let processed = 0;
  let redispatched = 0;
  let exhausted = 0;

  for (const member of due) {
    await redis.zrem(FOLLOWUP_ZSET, member);
    const shiftId = member.split("::")[0];
    if (!shiftId) continue;
    processed += 1;

    await prisma.shiftMatch.updateMany({
      where: {
        shiftId,
        status: MatchStatus.NOTIFIED,
        expiresAt: { lte: new Date() },
      },
      data: { status: MatchStatus.EXPIRED },
    });

    const seats = await seatInfo(shiftId);
    if (!seats || seats.open <= 0 || !MATCHABLE.includes(seats.status)) {
      await cleanup(shiftId);
      continue;
    }

    const remaining = await redis.llen(queueKey(shiftId));
    if (remaining === 0) {
      // Nobody left to try - hand back to manual sourcing.
      await prisma.shift.updateMany({
        where: { id: shiftId, status: ShiftStatus.MATCHING },
        data: { status: ShiftStatus.OPEN },
      });
      await cleanup(shiftId);
      // het bedrijf hoort dat er nog plek is, in plaats van dat het zoeken stil stopt
      void pushNiemandGevonden(shiftId);
      exhausted += 1;
      continue;
    }

    if ((await dispatchNextWave(shiftId)) > 0) redispatched += 1;
  }

  return { processed, redispatched, exhausted };
}

/**
 * Record a freelancer's response to a live offer. ACCEPT creates a seat-checked
 * assignment (+ its draft timesheet); DECLINE frees the slot and opportunistically
 * promotes the next candidate.
 * `opts.voorAanmaken`: draait in dezelfde transactie, vlak vóór de ShiftAssignment wordt gemaakt (na de plek- en
 * overlapcontrole). Zelf reageren op een proefklus zet hier het slot per werker en telt opnieuw
 * (eisProefklusInSlot, lib/fiscal/eligibility.ts); een fout daar draait alles terug.
 */
export async function recordOfferResponse(
  shiftId: string,
  freelancerId: string,
  decision: "ACCEPTED" | "DECLINED",
  opts: { voorAanmaken?: (tx: Prisma.TransactionClient) => Promise<void> } = {},
): Promise<{ status: MatchStatus; shiftFilled: boolean; pendingCompanyVerification?: boolean }> {
  void recordEngagement(freelancerId, "OFFER_RESPONDED");

  if (decision === "DECLINED") {
    await prisma.shiftMatch.updateMany({
      where: {
        shiftId,
        freelancerId,
        status: { in: [MatchStatus.NOTIFIED, MatchStatus.VIEWED] },
      },
      data: { status: MatchStatus.DECLINED, respondedAt: new Date() },
    });
    void dispatchNextWave(shiftId).catch(() => undefined);
    return { status: MatchStatus.DECLINED, shiftFilled: false };
  }

  const outcome = await prisma.$transaction(async (tx) => {
    // Serialise against every other seat-taker for this shift (see seat-lock.ts).
    await lockShiftSeats(tx, shiftId);

    const match = await tx.shiftMatch.findUnique({
      where: { shiftId_freelancerId: { shiftId, freelancerId } },
    });
    if (
      !match ||
      (match.status !== MatchStatus.NOTIFIED &&
        match.status !== MatchStatus.VIEWED)
    ) {
      throw AppError.conflict("Dit aanbod staat niet meer open.");
    }
    if (match.expiresAt && match.expiresAt.getTime() < Date.now()) {
      throw AppError.precondition("Dit aanbod is verlopen.");
    }

    const shift = await tx.shift.findUniqueOrThrow({
      where: { id: shiftId },
      include: { branch: { select: { tenantId: true, postalCode: true } } },
    });
    if (!(await isTenantVerified(shift.branch.tenantId))) {
      // Een bedrijf dat nog niet is gecontroleerd (23 nov 2026): de reactie gaat niet verloren. De match blijft staan als
      // "geïnteresseerd" (VIEWED, geen verloopmoment) en hieronder volgt een gewone reactie bij het bedrijf. Alleen het
      // inplannen zelf, de ShiftAssignment, wacht op de poort.
      await tx.shiftMatch.update({ where: { id: match.id }, data: { status: MatchStatus.VIEWED, expiresAt: null } });
      return { wacht: true as const };
    }
    const taken = await tx.shiftAssignment.count({
      where: { shiftId, cancelledAt: null },
    });
    if (taken >= shift.positions) {
      throw AppError.conflict("Deze dienst is al vol.");
    }
    // Not on two shifts at once (the offer may predate another booking).
    const overlap = await findOverlappingShift(tx, freelancerId, { shiftId, startsAt: shift.startsAt, endsAt: shift.endsAt });
    if (overlap) throw AppError.conflict(overlapMessageSelf(overlap));
    // onder de 18: de wettelijke grenzen (lib/jongeren/poort.ts); wie 18 of ouder is merkt hier niets van
    await eisJongerenRegels(tx, freelancerId, shiftId);
    if (opts.voorAanmaken) await opts.voorAanmaken(tx);

    const assignment = await tx.shiftAssignment.create({
      data: { shiftId, freelancerId, source: MatchStatus.ACCEPTED },
    });
    await tx.shiftMatch.update({
      where: { id: match.id },
      data: { status: MatchStatus.ACCEPTED, respondedAt: new Date() },
    });
    await tx.timesheet.create({
      data: {
        assignmentId: assignment.id,
        freelancerId,
        branchId: shift.branchId,
        scheduledStart: shift.startsAt,
        scheduledEnd: shift.endsAt,
        breakMinutes: shift.breakMinutes,
        hourlyRateCents: shift.hourlyRateCents,
      },
    });

    // Provision the Wet DBA model agreement for this freelancer <-> client pair.
    // The freelancer's "Reageren" moment (and the client's acceptance of it, if
    // there was a tegenbod) are the electronic signatures.
    const fp = await tx.freelancerProfile.findUnique({
      where: { id: freelancerId },
      select: { userId: true },
    });
    const offer = fp ? await myOfferForShift(fp.userId, shiftId) : null;
    // Niet bij een klus in België (lib/belgie/klus-kern.ts): daar is de werker werknemer van het bedrijf (student of flexi-job),
    // met een Belgisch contract van het bedrijf; een Nederlandse modelovereenkomst voor een zzp'er zou het tegendeel zeggen.
    if (!isBelgischeKlus(shift.branch.postalCode)) await ensureModelAgreement(tx, {
      freelancerId,
      tenantId: shift.branch.tenantId,
      branchId: shift.branchId,
      shiftId,
      assignmentId: assignment.id,
      hourlyRateCents: shift.hourlyRateCents,
      scopeDescription: shift.title,
      ...(offer ? { freelancerSignedAt: new Date(offer.at) } : {}),
      ...(offer?.respondedAt ? { clientSignedAt: new Date(offer.respondedAt) } : {}),
    });

    const filled = taken + 1 >= shift.positions;
    await tx.shift.update({
      where: { id: shiftId },
      data: {
        status: filled ? ShiftStatus.FILLED : ShiftStatus.PARTIALLY_FILLED,
      },
    });
    if (filled) {
      // Withdraw every other live offer for this shift.
      await tx.shiftMatch.updateMany({
        where: {
          shiftId,
          status: { in: [MatchStatus.NOTIFIED, MatchStatus.VIEWED] },
          freelancerId: { not: freelancerId },
        },
        data: { status: MatchStatus.EXPIRED },
      });
    }
    return { wacht: false as const, filled, open: shift.positions - (taken + 1), tenantId: shift.branch.tenantId };
  });

  if (outcome.wacht) {
    const profiel = await prisma.freelancerProfile.findUnique({ where: { id: freelancerId }, select: { userId: true } });
    if (profiel) await leggReactieVast(profiel.userId, shiftId);
    return { status: MatchStatus.VIEWED, shiftFilled: false, pendingCompanyVerification: true };
  }

  void dispatchWebhook("shift.matched", outcome.tenantId, {
    shiftId,
    freelancerId,
    source: "ACCEPTED",
  }).catch(() => undefined);

  if (outcome.filled) {
    await cleanup(shiftId);
  } else {
    await redis
      .hset(stateKey(shiftId), { seats: String(outcome.open) })
      .catch(() => undefined);
  }

  return { status: MatchStatus.ACCEPTED, shiftFilled: outcome.filled };
}
