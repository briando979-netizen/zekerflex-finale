import { randomUUID } from "node:crypto";
import { kvGet, kvListValues, kvSet } from "@/lib/storage/kv";

// ---------------------------------------------------------------------------
// Counter-offers ("tegenbod") — Postgres-backed (KeyValueStore, key
// "offer:<id>"). A freelancer can propose a different rate before accepting a
// shift. Was local disk, unreliable on Vercel's serverless functions.
// ---------------------------------------------------------------------------

/**
 * expired = niet uitgekozen omdat de klus begon (of verviel) zonder dat de
 * opdrachtgever een keuze maakte; gezet door lib/offers/expire.ts.
 */
export type OfferStatus = "pending" | "accepted" | "declined" | "withdrawn" | "expired";

export interface CounterOffer {
  id: string;
  at: string;
  userId: string;
  freelancerName: string;
  shiftId: string;
  shiftTitle: string;
  branch: string;
  listedRateCents: number;
  proposedRateCents: number;
  note: string;
  status: OfferStatus;
  respondedAt: string | null;
  /** true als de werker de reactie na het eerste verzenden heeft aangepast (potlood in de klus-pagina) */
  bewerkt?: boolean;
}

const key = (id: string) => `offer:${id}`;

// De Offerte-AI (lib/sales/offers.ts) bewaart onder hetzelfde voorvoegsel, plus
// "offer:seen:<uid>"-merktekens. Alleen echte tegenbiedingen tellen hier mee.
export const isCounterOffer = (value: unknown): value is CounterOffer => {
  const v = value as Partial<CounterOffer> | null;
  return Boolean(v) && typeof v?.id === "string" && typeof v.at === "string" && typeof v.userId === "string" && typeof v.shiftId === "string";
};

export async function createCounterOffer(
  input: Omit<CounterOffer, "id" | "at" | "status" | "respondedAt">,
): Promise<CounterOffer> {
  // one active offer per (user, shift): withdraw any existing first
  const mine = await listCounterOffers(500);
  for (const o of mine) {
    if (o.userId === input.userId && o.shiftId === input.shiftId && o.status === "pending") {
      await setOfferStatus(o.id, "withdrawn");
    }
  }
  const rec: CounterOffer = {
    id: randomUUID().slice(0, 12),
    at: new Date().toISOString(),
    status: "pending",
    respondedAt: null,
    ...input,
  };
  await kvSet(key(rec.id), rec);
  return rec;
}

export async function listCounterOffers(limit = 200): Promise<CounterOffer[]> {
  const rows = await kvListValues<CounterOffer>("offer:", 2000);
  return rows.filter(isCounterOffer).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, limit);
}

export async function offersForUser(userId: string): Promise<CounterOffer[]> {
  return (await listCounterOffers(500)).filter((o) => o.userId === userId);
}

/** The freelancer's current (non-withdrawn) offer for a shift, if any. */
export async function myOfferForShift(userId: string, shiftId: string): Promise<CounterOffer | null> {
  const mine = await offersForUser(userId);
  return (
    mine.find((o) => o.shiftId === shiftId && o.status !== "withdrawn") ?? null
  );
}

/**
 * stil = alleen de status rechtzetten (opruimronde), zonder antwoordmoment: de bel toont
 * antwoorden van de laatste week (lib/notifications/feed.ts), dus hier volgt geen melding uit.
 */
export async function setOfferStatus(id: string, status: OfferStatus, opts: { stil?: boolean } = {}): Promise<CounterOffer | null> {
  const rec = await kvGet<CounterOffer>(key(id.replace(/[^a-z0-9-]/gi, "")));
  if (!isCounterOffer(rec)) return null;
  rec.status = status;
  rec.respondedAt = status === "pending" || opts.stil ? null : new Date().toISOString();
  await kvSet(key(rec.id), rec);
  return rec;
}

/** Het bedrijf past het uurtarief van een openstaand tegenbod van de werker aan (30 nov 2026). Alleen als het nog open staat. */
export async function wijzigTegenbodTarief(id: string, proposedRateCents: number): Promise<CounterOffer | null> {
  const rec = await kvGet<CounterOffer>(key(id.replace(/[^a-z0-9-]/gi, "")));
  if (!isCounterOffer(rec) || rec.status !== "pending") return null;
  rec.proposedRateCents = proposedRateCents;
  rec.bewerkt = true;
  await kvSet(key(rec.id), rec);
  return rec;
}
