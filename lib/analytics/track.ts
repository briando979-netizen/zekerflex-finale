import { createHash } from "node:crypto";
import { AnalyticsEventType, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fixedWindow } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { bewaarLabel, schoonTrackCtx } from "@/lib/analytics/label-privacy";
import { isBotUa, schoonBron, schoonLinkDoel } from "@/lib/analytics/link-doel";

// ---------------------------------------------------------------------------
// Sovereign analytics ingestion. Local-only: no cookies, no third-party.
// ---------------------------------------------------------------------------

const MAX_BATCH = 20;
const RATE_PER_MIN = 240; // per session id

export interface RawEvent {
  type: AnalyticsEventType;
  path: string;
  label?: string | undefined;
  referrer?: string | undefined;
  meta?: Record<string, unknown> | undefined;
}

export interface TrackContext {
  sessionId: string;
  userId?: string | null;
  userAgent?: string | null;
}

function referrerHost(ref: string | undefined): string | null {
  if (!ref) return null;
  try {
    return new URL(ref).hostname || null;
  } catch {
    return null;
  }
}

/**
 * Alleen hele tekens: een emoji die door een `slice` (hier of in de browser) doormidden is geknipt, laat een losse
 * surrogaathelft achter, en daarop weigert Prisma de héle batch ("unexpected end of hex escape", foutenlogboek
 * 10 nov). Een NUL-teken past niet in Postgres-tekst. Beide gaan eruit; hele paren blijven staan.
 */
export function heleTekens(s: string): string {
  return s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]|\u0000/g, (m) => (m.length === 2 ? m : ""));
}

/** Zelfde voor elke tekst (sleutel en waarde) in de meta van de browser; diepte begrensd. */
function heleMeta(v: unknown, diepte = 0): unknown {
  if (typeof v === "string") return heleTekens(v);
  if (diepte > 6 || v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map((x) => heleMeta(x, diepte + 1));
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [heleTekens(k), heleMeta(x, diepte + 1)]));
}

/** De meta van de browser: de klikcontext (meta.ctx) alleen met vaste sleutels en codes, de rest zoals hij was. */
function veiligeMeta(meta: Record<string, unknown> | undefined): Record<string, unknown> {
  const m = { ...(meta ?? {}) };
  if ("ctx" in m) {
    const ctx = schoonTrackCtx(m.ctx);
    if (ctx) m.ctx = ctx;
    else delete m.ctx;
  }
  // het doel van een link en de campagne van een bezoek: alleen in de vaste vorm (lib/analytics/link-doel.ts)
  if ("naar" in m) {
    const naar = schoonLinkDoel(m.naar);
    if (naar) m.naar = naar;
    else delete m.naar;
  }
  for (const sleutel of ["bron", "campagne"] as const) {
    if (!(sleutel in m)) continue;
    const code = schoonBron(m[sleutel]);
    if (code) m[sleutel] = code;
    else delete m[sleutel];
  }
  // of dit een zoekmachine of script was bepaalt de server zelf (trackEvents), nooit de browser
  delete m.bot;
  return m;
}

function cleanPath(path: string): string {
  const p = heleTekens(path.trim().slice(0, 512));
  return p.startsWith("/") ? p : `/${p}`;
}

async function withinRate(sessionId: string): Promise<boolean> {
  // fail-open (fixedWindow default) - analytics must never block a page
  const key = `analytics:rate:${Math.floor(Date.now() / 60_000)}:${sessionId}`;
  const gate = await fixedWindow(key, RATE_PER_MIN, 90);
  return gate.ok;
}

export async function trackEvents(
  events: RawEvent[],
  ctx: TrackContext,
): Promise<{ accepted: number }> {
  if (!ctx.sessionId || events.length === 0) return { accepted: 0 };
  if (!(await withinRate(ctx.sessionId))) return { accepted: 0 };

  const uaHash = ctx.userAgent
    ? createHash("sha256").update(ctx.userAgent).digest("hex").slice(0, 16)
    : null;
  // een zoekmachine, een script of een headless browser: wel bewaren, maar gemerkt, zodat Weergaven & kliks ze overslaat
  const bot = isBotUa(ctx.userAgent);

  const rows: Prisma.AnalyticsEventCreateManyInput[] = events
    .slice(0, MAX_BATCH)
    .filter((e) => e.path)
    .map((e) => ({
      type: e.type,
      path: cleanPath(e.path),
      // ook hier: een oude tab stuurt nog een bestandsnaam of een naam uit een beheerscherm (lib/analytics/label-privacy.ts)
      label: typeof e.label === "string" ? bewaarLabel(cleanPath(e.path), heleTekens(e.label.slice(0, 200))) : null,
      referrerHost: referrerHost(e.referrer),
      sessionId: heleTekens(ctx.sessionId.slice(0, 64)),
      userId: ctx.userId ?? null,
      uaHash,
      meta: heleMeta({ ...veiligeMeta(e.meta), ...(bot ? { bot: true } : {}) }) as Prisma.InputJsonValue,
    }));

  if (rows.length === 0) return { accepted: 0 };

  try {
    await prisma.analyticsEvent.createMany({ data: rows });
  } catch (err) {
    logger.warn("analytics write failed", { error: (err as Error).message });
    return { accepted: 0 };
  }
  return { accepted: rows.length };
}

/**
 * A server-side conversion event (a whitepaper download, a demo request, …).
 * No session id, no rate limit — these are low-volume and triggered by our own
 * code, not the browser. Never throws; analytics must not break a response.
 */
export async function recordServerEvent(input: {
  path: string;
  label: string;
  type?: AnalyticsEventType;
  meta?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.analyticsEvent.create({
      data: {
        type: input.type ?? AnalyticsEventType.CUSTOM,
        path: cleanPath(input.path),
        label: heleTekens(input.label.slice(0, 200)),
        sessionId: "server",
        meta: heleMeta(input.meta ?? {}) as Prisma.InputJsonValue,
      },
    });
  } catch (err) {
    logger.warn("server analytics event failed", { label: input.label, error: (err as Error).message });
  }
}
