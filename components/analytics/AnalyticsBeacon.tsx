"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { bewaarLabel, eersteFocus, isBeheerPad, leesTrackCtx } from "@/lib/analytics/label-privacy";
import { leesCampagne, linkDoel } from "@/lib/analytics/link-doel";

// ---------------------------------------------------------------------------
// Sovereign analytics beacon. Cookie-free: the session id is a random string
// in sessionStorage (per tab, cleared when the tab closes). Sends pageviews on
// navigation and clicks on elements marked `data-track` (or plain buttons /
// links). Batched, best-effort, never blocks the page.
// ---------------------------------------------------------------------------

const SESSION_KEY = "zekerflex.analytics.sid";

interface QueuedEvent {
  type: "PAGEVIEW" | "CLICK" | "INTERACTION" | "CUSTOM";
  path: string;
  label?: string | undefined;
  referrer?: string | undefined;
  meta?: Record<string, unknown> | undefined;
}

function sessionId(): string {
  try {
    let sid = sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid =
        (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(
          /-/g,
          "",
        );
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return "no-storage";
  }
}

/** Eén keer per sessie (lib/i18n/taal-vraag.ts): de server leest zelf Accept-Language, wij sturen niets mee. */
function telTaalVraag() {
  try {
    if (sessionStorage.getItem("zekerflex.taalvraag")) return;
    sessionStorage.setItem("zekerflex.taalvraag", "1");
    void fetch("/api/analytics/taal-vraag", { method: "POST", keepalive: true }).catch(() => undefined);
  } catch {
    /* ignore */
  }
}

let queue: QueuedEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function flush(useBeacon = false) {
  if (queue.length === 0) return;
  const batch = queue.splice(0, 20);
  const body = JSON.stringify({ sessionId: sessionId(), events: batch });
  try {
    if (useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/analytics/track",
        new Blob([body], { type: "application/json" }),
      );
    } else {
      void fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    /* ignore */
  }
}

/** Velden waarvan de focus deze sessie al geteld is (pad|code); zie eersteFocus. */
const gezienFocus = new Set<string>();

function enqueue(e: QueuedEvent) {
  queue.push(e);
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flush();
  }, 1500);
}

export function trackEvent(
  type: QueuedEvent["type"],
  label?: string,
  meta?: Record<string, unknown>,
) {
  enqueue({
    type,
    path: typeof location !== "undefined" ? location.pathname : "/",
    ...(label ? { label } : {}),
    ...(meta ? { meta } : {}),
  });
}

// ---- attention: how long a page is really looked at -----------------------
// Visible time only (a tab in the background doesn't count), tab switched
// away/back, page left. Same anonymous session id; see lib/analytics/live.ts.

let visibleSince: number | null = null;
let currentPath = "/";

function ping(e: string, extra: Record<string, unknown> = {}) {
  try {
    const body = JSON.stringify({ id: sessionId(), e, p: currentPath, w: window.innerWidth, ...extra });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/analytics/ping", body);
    else void fetch("/api/analytics/ping", { method: "POST", body, keepalive: true }).catch(() => undefined);
  } catch {
    /* ignore */
  }
}

/** Visible milliseconds since the last report, and restart the clock. */
function takeVisible(): number {
  if (visibleSince === null) return 0;
  const now = performance.now();
  const ms = now - visibleSince;
  visibleSince = document.visibilityState === "visible" ? now : null;
  return Math.round(ms);
}

/** For nudges and other on-page prompts: shown / clicked. */
export function pingNudge(id: string, what: "shown" | "click") {
  ping(what === "shown" ? "nudge-shown" : "nudge-click", { n: id });
}

export function AnalyticsBeacon() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    if (lastPath.current !== null) {
      const ms = takeVisible();
      if (ms > 0) ping("beat", { ms }); // credit the page we're leaving
    }
    currentPath = pathname;
    visibleSince = document.visibilityState === "visible" ? performance.now() : null;
    if (lastPath.current === null) telTaalVraag();
    ping("view", lastPath.current === null && document.referrer ? { r: document.referrer } : {});
    // de campagne van een gedeelde link (?utm_source=tiktok&utm_campaign=kerst), alleen bij de eerste pagina van dit
    // bezoek en alleen als code (lib/analytics/link-doel.ts); de rest van het zoekdeel gaat nooit mee
    const campagne = lastPath.current === null ? leesCampagne(location.search) : {};
    lastPath.current = pathname;
    enqueue({
      type: "PAGEVIEW",
      path: pathname,
      referrer: document.referrer || undefined,
      ...(campagne.bron || campagne.campagne ? { meta: campagne } : {}),
    });
  }, [pathname]);

  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      const el = (ev.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-track], button, a",
      );
      if (!el) return;
      // een klik in een invoerveld telt niet als klik: de focus hieronder telt hem (één keer per veld per sessie)
      if (el.matches("input, select, textarea")) return;
      const pad = location.pathname;
      // op /admin en /studio alleen een data-track-code (daar staan namen in de rijen); elders de knoptekst, maar een
      // bestandsnaam, e-mailadres, IBAN of telefoonnummer wordt vervangen (lib/analytics/label-privacy.ts)
      const ruw = isBeheerPad(pad)
        ? el.getAttribute("data-track")
        : el.getAttribute("data-track") || el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 60) || el.tagName.toLowerCase();
      const label = bewaarLabel(pad, ruw);
      // context van het scherm, alleen vaste sleutels met codes (bijv. de ID-scan: stap, reden van "Opnieuw")
      const ctx = leesTrackCtx(el.closest<HTMLElement>("[data-track-ctx]")?.getAttribute("data-track-ctx"));
      // waar de link heen gaat: alleen het pad of de site, zonder zoekdeel (lib/analytics/link-doel.ts). Niet op
      // beheerschermen en in de chat: daar staan links van en over mensen.
      const link = isBeheerPad(pad) ? null : el.closest<HTMLAnchorElement>("a[href]");
      const naar = link ? linkDoel(link.getAttribute("href"), location.href) : null;
      const meta = { ...(ctx ? { ctx } : {}), ...(naar ? { naar } : {}) };
      enqueue({ type: "CLICK", path: pad, ...(label ? { label } : {}), ...(ctx || naar ? { meta } : {}) });
    };
    // Een veld met data-track-code aangeraakt: één keer per veld per sessie (lib/analytics/label-privacy.ts, eersteFocus),
    // als INTERACTION met alleen de code als label. Nooit de waarde van het veld.
    const onFocus = (ev: FocusEvent) => {
      const veld = (ev.target as HTMLElement | null)?.closest<HTMLElement>("input[data-track], select[data-track], textarea[data-track]");
      if (!veld) return;
      const pad = location.pathname;
      const code = veld.getAttribute("data-track");
      if (!eersteFocus(gezienFocus, pad, code)) return;
      const ctx = leesTrackCtx(veld.closest<HTMLElement>("[data-track-ctx]")?.getAttribute("data-track-ctx"));
      enqueue({ type: "INTERACTION", path: pad, label: code!, ...(ctx ? { meta: { ctx } } : {}) });
    };
    // Scroldiepte (20 nov 2026, Meetkamer: "wat doen ze op de voorpagina"): één keer per pagina per 25/50/75/100 %,
    // als INTERACTION met alleen de diepte als label. Niet op beheerschermen (daar tellen alleen data-track-codes).
    const scrolGezien = new Set<string>();
    let scrolTimer: ReturnType<typeof setTimeout> | null = null;
    const meetScrol = () => {
      scrolTimer = null;
      const pad = location.pathname;
      if (isBeheerPad(pad)) return;
      const doc = document.documentElement;
      const hoogte = Math.max(1, doc.scrollHeight - window.innerHeight);
      const diepte = Math.min(100, Math.round(((window.scrollY || doc.scrollTop) / hoogte) * 100));
      for (const stap of [25, 50, 75, 100]) {
        const sleutel = `${pad}|${stap}`;
        if (diepte >= stap && !scrolGezien.has(sleutel)) {
          scrolGezien.add(sleutel);
          enqueue({ type: "INTERACTION", path: pad, label: `scroll:${stap}` });
        }
      }
    };
    const onScroll = () => {
      if (scrolTimer) return;
      scrolTimer = setTimeout(meetScrol, 400);
    };
    const onHide = () => flush(true);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        onHide();
        ping("hide", { ms: takeVisible() });
      } else {
        visibleSince = performance.now();
        ping("show");
      }
    };
    const onLeave = () => {
      onHide();
      ping("leave", { ms: takeVisible() });
    };
    const beat = setInterval(() => {
      if (document.visibilityState === "visible") ping("beat", { ms: takeVisible() });
    }, 15_000);
    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("focusin", onFocus, { capture: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearInterval(beat);
      if (scrolTimer) clearTimeout(scrolTimer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("focusin", onFocus, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

  return null;
}
