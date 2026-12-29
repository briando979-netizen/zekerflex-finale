/* ZekerFlex service worker — push delivery + a minimal offline fallback.
 * Deliberately does NOT cache app HTML/JSON: this is an SSR app with a
 * per-request CSP nonce and auth-scoped data, so stale caches would be worse
 * than a spinner. Only a static offline page is precached. */

const OFFLINE_URL = "/offline.html";
const CACHE = "zf-shell-v3";
// Wat iemand vanuit een andere app naar ZekerFlex deelt (share_target in app/manifest.ts), tot hij een gesprek kiest.
const DELEN = "zf-delen";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE_URL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Ververs hier geen open vensters: activate draait ook bij iemands allereerste
  // bezoek, dus dat zou een half ingevuld formulier wissen.
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== DELEN).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Only intercept top-level navigations; everything else goes straight to the
// network. If the network is down, show the offline page.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method === "POST" && new URL(request.url).pathname === "/delen") {
    event.respondWith(ontvangDeling(request));
    return;
  }
  if (request.mode !== "navigate") return;
  event.respondWith(
    fetch(request).catch(() => caches.match(OFFLINE_URL, { ignoreSearch: true })),
  );
});

// Delen vanuit een andere app (zoals WhatsApp): bestanden en tekst gaan in een eigen cache, daarna kiest de gebruiker in de
// chat een gesprek (components/chat/InboxPage.tsx, ?delen=1). Niets gaat naar de server voordat hij een gesprek kiest.
async function ontvangDeling(request) {
  const naar = (q) => Response.redirect(new URL(`/berichten?delen=${q}`, self.location.origin).href, 303);
  try {
    const fd = await request.formData();
    const cache = await caches.open(DELEN);
    for (const k of await cache.keys()) await cache.delete(k);
    const bestanden = fd
      .getAll("bestanden")
      .filter((f) => f && typeof f === "object" && typeof f.size === "number" && f.size > 0)
      .slice(0, 10);
    const lijst = [];
    for (let i = 0; i < bestanden.length; i++) {
      const f = bestanden[i];
      const pad = `/__delen/${i}`;
      await cache.put(pad, new Response(f, { headers: { "content-type": f.type || "application/octet-stream" } }));
      lijst.push({ pad, naam: f.name || "bestand", type: f.type || "" });
    }
    const delen = [];
    for (const k of ["title", "text", "url"]) {
      const v = fd.get(k);
      if (typeof v !== "string" || !v.trim()) continue;
      const w = v.trim();
      if (delen.some((d) => d.includes(w))) continue; // Android zet de link vaak ook in de tekst
      delen.push(w);
    }
    const tekst = delen.join("\n").slice(0, 4000);
    if (!lijst.length && !tekst) return naar("mislukt");
    await cache.put("/__delen/meta", new Response(JSON.stringify({ tekst, bestanden: lijst, op: Date.now() }), { headers: { "content-type": "application/json" } }));
    return naar("1");
  } catch (_e) {
    return naar("mislukt");
  }
}

// Het getal op het app-icoon (Badging API): het aantal gesprekken met een melding. Met de app open zet de chat het precieze
// aantal ongelezen berichten (components/chat/app-badge.ts).
async function zetBadge() {
  const nav = self.navigator;
  if (!nav || typeof nav.setAppBadge !== "function") return;
  const open = (await self.registration.getNotifications()).filter((n) => n.data && n.data.threadId).length;
  if (open > 0) await nav.setAppBadge(open);
  else if (typeof nav.clearAppBadge === "function") await nav.clearAppBadge();
}

// --- Web Push (RFC 8291) — payload is JSON from lib/notifications/push -------
self.addEventListener("push", (event) => {
  // Server payload: { title, body, data: { type, shiftId?, url?, tag?, ... } }
  // type: SHIFT_OFFER | CALL | CALL_MISSED | CHAT
  let p = {};
  try {
    p = event.data ? event.data.json() : {};
  } catch (_e) {
    p = { title: "ZekerFlex", body: event.data ? event.data.text() : "" };
  }
  const d = p.data || {};
  const url =
    d.url ||
    (d.type === "SHIFT_OFFER" ? "/dashboard/klussen" : "/start");
  const tag = d.shiftId || d.tag || undefined;
  const ringing = d.type === "CALL";
  // een chatbericht krijgt twee knoppen, zoals bij WhatsApp; de teksten komen in de taal van de ontvanger mee
  const threadId = d.type === "CHAT" && typeof d.threadId === "string" ? d.threadId : "";

  const options = {
    body: p.body || "",
    icon: p.icon || "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag,
    renotify: Boolean(tag),
    data: threadId ? { url, threadId } : { url },
    actions: threadId
      ? [
          { action: "antwoord", title: d.actieAntwoord || "Beantwoorden" },
          { action: "gelezen", title: d.actieGelezen || "Gelezen" },
        ]
      : [],
    // A ringing call stays on screen until it's handled, like a phone call.
    requireInteraction: ringing,
    vibrate: ringing ? [400, 200, 400, 200, 400, 200, 400] : [80, 40, 80],
    timestamp: Date.now(),
  };
  event.waitUntil(
    self.registration
      .showNotification(p.title || "ZekerFlex", options)
      .then(() => (threadId ? zetBadge() : undefined))
      .catch(() => undefined),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const nd = event.notification.data || {};
  // "Gelezen": het gesprek ophalen markeert het als gelezen (GET /api/inbox/:id); ?melding=1 laat je daarbij niet online zien
  if (event.action === "gelezen" && nd.threadId) {
    event.waitUntil(
      fetch(`/api/inbox/${encodeURIComponent(nd.threadId)}?melding=1`, { credentials: "same-origin", cache: "no-store" })
        .catch(() => undefined)
        .then(() => zetBadge())
        .catch(() => undefined),
    );
    return;
  }
  // "Beantwoorden": het gesprek openen met het typveld klaar (?antwoord=1)
  const antwoord = event.action === "antwoord";
  const basis = nd.url || "/start";
  const target = antwoord ? `${basis}${basis.includes("?") ? "&" : "?"}antwoord=1` : basis;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
      if (nd.threadId) await zetBadge().catch(() => undefined);
      for (const client of clients) {
        if (!antwoord && client.url.includes(target) && "focus" in client) return client.focus();
      }
      // Reuse an open ZekerFlex window rather than stacking new tabs.
      for (const client of clients) {
        if ("navigate" in client && "focus" in client) {
          try {
            const moved = await client.navigate(target);
            return (moved || client).focus();
          } catch (_e) {
            /* uncontrolled client — fall through to a new window */
          }
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    }),
  );
});

// De pushdienst heeft de aanmelding vervangen of ingetrokken: meteen zelf opnieuw aanmelden en de
// nieuwe aan de server geven, ook als er geen venster open is (vroeger ging er een bericht naar de
// vensters, maar daar luisterde niemand naar). De sleutel komt van de oude aanmelding of van de server.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const oud = event.oldSubscription || null;
      let nieuw = event.newSubscription || null;
      if (!nieuw) {
        let sleutel = oud && oud.options ? oud.options.applicationServerKey : null;
        if (!sleutel) {
          const r = await fetch("/api/me/push", { credentials: "same-origin", cache: "no-store" });
          const d = r.ok ? await r.json() : null;
          sleutel = d && d.vapidPublicKey ? d.vapidPublicKey : null;
        }
        if (!sleutel) return;
        nieuw = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: sleutel });
      }
      const json = nieuw.toJSON();
      const vorig = oud && oud.endpoint !== json.endpoint ? { vorig: oud.endpoint } : {};
      await fetch("/api/me/push", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys, ...vorig }),
      });
    })().catch(() => undefined),
  );
});
