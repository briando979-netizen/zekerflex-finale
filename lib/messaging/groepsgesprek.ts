import { randomUUID } from "node:crypto";
import { claimIdempotency, redis } from "@/lib/redis";
import { postMessage } from "@/lib/messaging/store";
import { GROEP_BEL_MAX, actieveLeden, gaatOverBij, type GroepMode } from "@/lib/chat/groepsgesprek";

// ---------------------------------------------------------------------------
// Groepsgesprekken (29 dec 2026): wie zit erin en welke signalen liggen klaar. Net als een gewoon gesprek
// (app/api/inbox/[threadId]/call/route.ts) alleen in Redis, met een korte levensduur; beeld en geluid gaan rechtstreeks
// tussen de deelnemers. Eigen sleutels (gcall:…), het gewone bellen blijft onaangeroerd.
//   gcall:<t>:active          -> callId van het lopende gesprek (verlengd door elk teken van leven)
//   gcall:<t>:<c>:meta        -> { starter, mode, start }
//   gcall:<t>:<c>:leden       -> hash userId -> laatste teken van leven (ms)
//   gcall:<t>:<c>:ooit        -> set: wie er ooit in zat (voor "gemist" of "beëindigd")
//   gcall:<t>:<c>:nee         -> set: wie weigerde (dan gaat het bij hem niet meer over)
//   gcall:<t>:<c>:sig         -> lijst met signalen { from, to, type, data }
// ---------------------------------------------------------------------------

const TTL_ACTIEF = 60;
const TTL = 4 * 60 * 60;

const actiefKey = (t: string) => `gcall:${t}:active`;
const metaKey = (t: string, c: string) => `gcall:${t}:${c}:meta`;
const ledenKey = (t: string, c: string) => `gcall:${t}:${c}:leden`;
const ooitKey = (t: string, c: string) => `gcall:${t}:${c}:ooit`;
const neeKey = (t: string, c: string) => `gcall:${t}:${c}:nee`;
const sigKey = (t: string, c: string) => `gcall:${t}:${c}:sig`;

export interface GroepMeta {
  starter: string;
  mode: GroepMode;
  start: number;
}

export interface GroepSignaalFrame {
  seq: number;
  from: string;
  to: string | null;
  type: string;
  data: unknown;
}

async function leesMeta(t: string, c: string): Promise<GroepMeta | null> {
  const raw = await redis.get(metaKey(t, c));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GroepMeta;
  } catch {
    return null;
  }
}

/** Het lopende gesprek in deze groep, of null. Alleen lezen: een gesprek zonder levende leden telt niet. */
export async function huidigGroepsgesprek(
  threadId: string,
  nu: number,
): Promise<{ callId: string; meta: GroepMeta; leden: string[] } | null> {
  const callId = await redis.get(actiefKey(threadId));
  if (!callId) return null;
  const meta = await leesMeta(threadId, callId);
  if (!meta) return null;
  const leden = actieveLeden(await redis.hgetall(ledenKey(threadId, callId)), nu);
  if (leden.length === 0) return null;
  return { callId, meta, leden };
}

async function zetLid(t: string, c: string, userId: string, nu: number): Promise<void> {
  await redis.hset(ledenKey(t, c), userId, String(nu));
  await redis.sadd(ooitKey(t, c), userId);
  await Promise.all([redis.expire(ledenKey(t, c), TTL), redis.expire(ooitKey(t, c), TTL), redis.expire(actiefKey(t), TTL_ACTIEF)]);
}

/**
 * Start een gesprek, of doe mee met het gesprek dat al loopt (twee mensen die tegelijk op bellen tikken, komen in hetzelfde
 * gesprek). `nieuw` = er ging net een gesprek van start: dan gaat het bij de anderen over.
 */
export async function startGroepsgesprek(
  threadId: string,
  userId: string,
  mode: GroepMode,
  nu: number,
): Promise<{ callId: string; nieuw: boolean } | "vol"> {
  const bestaand = await huidigGroepsgesprek(threadId, nu);
  if (bestaand) {
    const mee = await doeMeeGroepsgesprek(threadId, bestaand.callId, userId, nu);
    if (mee === "ok") return { callId: bestaand.callId, nieuw: false };
    if (mee === "vol") return "vol";
    // "weg": net afgelopen; dan begint hieronder een nieuw gesprek
  }
  // een oud gesprek zonder levende leden (iedereen viel weg) eerst netjes afsluiten, met zijn regel in de chat
  const oud = await redis.get(actiefKey(threadId));
  if (oud) await sluitGroepsgesprek(threadId, oud, nu);

  const callId = randomUUID().replace(/-/g, "").slice(0, 16);
  const gezet = await redis.set(actiefKey(threadId), callId, "EX", TTL_ACTIEF, "NX");
  if (gezet !== "OK") {
    // net tegelijk door een ander gestart: doe daarmee mee
    const ander = await redis.get(actiefKey(threadId));
    if (!ander) return "vol";
    const mee = await doeMeeGroepsgesprek(threadId, ander, userId, nu);
    return mee === "ok" ? { callId: ander, nieuw: false } : "vol";
  }
  const meta: GroepMeta = { starter: userId, mode, start: nu };
  await redis.set(metaKey(threadId, callId), JSON.stringify(meta), "EX", TTL);
  await zetLid(threadId, callId, userId, nu);
  return { callId, nieuw: true };
}

/** Meedoen. "vol" bij GROEP_BEL_MAX mensen, "weg" als dit gesprek niet meer loopt. */
export async function doeMeeGroepsgesprek(threadId: string, callId: string, userId: string, nu: number): Promise<"ok" | "vol" | "weg"> {
  if ((await redis.get(actiefKey(threadId))) !== callId) return "weg";
  const leden = actieveLeden(await redis.hgetall(ledenKey(threadId, callId)), nu);
  if (!leden.includes(userId) && leden.length >= GROEP_BEL_MAX) return "vol";
  await zetLid(threadId, callId, userId, nu);
  return "ok";
}

/**
 * Een teken van leven (elke poll): houdt jou in het gesprek, haalt wie te lang stil was eruit en geeft wie er nog in zit.
 * Zit er niemand meer in, dan is het gesprek voorbij.
 */
export async function hartslagGroepsgesprek(
  threadId: string,
  callId: string,
  userId: string,
  nu: number,
): Promise<{ actief: boolean; leden: string[]; sluiting: Awaited<ReturnType<typeof sluitGroepsgesprek>> }> {
  if ((await redis.get(actiefKey(threadId))) !== callId) return { actief: false, leden: [], sluiting: null };
  const ruw = await redis.hgetall(ledenKey(threadId, callId));
  if (Object.hasOwn(ruw, userId)) {
    ruw[userId] = String(nu);
    await redis.hset(ledenKey(threadId, callId), userId, String(nu));
    await redis.expire(actiefKey(threadId), TTL_ACTIEF);
  }
  const leden = actieveLeden(ruw, nu);
  const weg = Object.keys(ruw).filter((id) => !leden.includes(id));
  if (weg.length > 0) await redis.hdel(ledenKey(threadId, callId), ...weg);
  if (leden.length === 0) return { actief: false, leden: [], sluiting: await sluitGroepsgesprek(threadId, callId, nu) };
  return { actief: true, leden, sluiting: null };
}

/** Ophangen. Was jij de laatste, dan is het gesprek voorbij. */
export async function verlaatGroepsgesprek(
  threadId: string,
  callId: string,
  userId: string,
  nu: number,
): Promise<Awaited<ReturnType<typeof sluitGroepsgesprek>>> {
  await redis.hdel(ledenKey(threadId, callId), userId);
  const leden = actieveLeden(await redis.hgetall(ledenKey(threadId, callId)), nu);
  if (leden.length > 0) return null;
  return sluitGroepsgesprek(threadId, callId, nu);
}

/**
 * Het gesprek is voorbij: één regel in de chat (wie het ook als laatste merkt, de eerste claimt hem). Nam niemand op, dan is
 * het een gemiste oproep; de route stuurt daar de melding bij. Geeft null als een ander de regel al plaatste.
 */
export async function sluitGroepsgesprek(
  threadId: string,
  callId: string,
  nu: number,
): Promise<{ status: "ended" | "missed"; meta: GroepMeta } | null> {
  if ((await redis.get(actiefKey(threadId))) === callId) await redis.del(actiefKey(threadId));
  const meta = await leesMeta(threadId, callId);
  if (!meta) return null;
  if (!(await claimIdempotency(`gcall-log:${threadId}:${callId}`, TTL))) return null;
  const ooit = await redis.smembers(ooitKey(threadId, callId));
  const status: "ended" | "missed" = ooit.some((id) => id !== meta.starter) ? "ended" : "missed";
  const durationSec = Math.max(0, Math.round((nu - meta.start) / 1000));
  await postMessage(threadId, meta.starter, "", "call", {
    call: { mode: meta.mode, status, ...(status === "ended" ? { durationSec } : {}) },
  });
  return { status, meta };
}

/** Weigeren: dan gaat het bij jou niet meer over (de anderen bellen gewoon door). */
export async function weigerGroepsgesprek(threadId: string, callId: string, userId: string): Promise<void> {
  await redis.sadd(neeKey(threadId, callId), userId);
  await redis.expire(neeKey(threadId, callId), TTL);
}

export async function stuurGroepSignaal(
  threadId: string,
  callId: string,
  frame: { from: string; to: string | null; type: string; data: unknown },
): Promise<void> {
  await redis.rpush(sigKey(threadId, callId), JSON.stringify(frame));
  await redis.expire(sigKey(threadId, callId), TTL);
}

/** De signalen voor jou (aan jou of aan iedereen, niet je eigen) vanaf `since`; `volgende` is waar de volgende poll begint. */
export async function leesGroepSignalen(
  threadId: string,
  callId: string,
  userId: string,
  since: number,
): Promise<{ signalen: GroepSignaalFrame[]; volgende: number }> {
  const ruw = await redis.lrange(sigKey(threadId, callId), since, -1);
  const signalen: GroepSignaalFrame[] = [];
  ruw.forEach((f, i) => {
    try {
      const s = JSON.parse(f) as Omit<GroepSignaalFrame, "seq">;
      if (s.from !== userId && (s.to === null || s.to === userId)) signalen.push({ ...s, seq: since + i });
    } catch {
      /* een kapot signaal overslaan */
    }
  });
  return { signalen, volgende: since + ruw.length };
}

/**
 * Belt er iemand in één van deze groepen (voor de oproep-poll in de chat, /api/calls/incoming)? Geeft het eerste gesprek dat
 * bij jou overgaat.
 */
export async function groepBeltMij(
  threadIds: string[],
  userId: string,
  nu: number,
): Promise<{ threadId: string; callId: string; mode: GroepMode; starter: string } | null> {
  if (threadIds.length === 0) return null;
  const actief = await redis.mget(...threadIds.map(actiefKey));
  for (let i = 0; i < threadIds.length; i++) {
    const threadId = threadIds[i];
    const callId = actief[i];
    if (!threadId || !callId) continue;
    const meta = await leesMeta(threadId, callId);
    if (!meta) continue;
    const [ruw, nee] = await Promise.all([redis.hgetall(ledenKey(threadId, callId)), redis.smembers(neeKey(threadId, callId))]);
    const leden = actieveLeden(ruw, nu);
    if (gaatOverBij(userId, { starter: meta.starter, start: meta.start, leden, nee }, nu)) {
      return { threadId, callId, mode: meta.mode, starter: meta.starter };
    }
  }
  return null;
}
