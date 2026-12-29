"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { zetAppBadge } from "./app-badge";
import { Avatar } from "./Avatar";
import { MessageBubble } from "./MessageBubble";
import { useMessageSearch } from "./useMessageSearch";
import { ChatSearchBar } from "./ChatSearchBar";
import { ForwardPicker } from "./ForwardPicker";
import { ChatPinnedBanner } from "./ChatPinnedBanner";
import { IconBack, IconPhone, IconSearch, IconVideo } from "./icons";
import { Composer, type OutgoingMessage } from "./Composer";
import { UserCard } from "./UserCard";
import { CallOverlay } from "./CallOverlay";
import { BinnenkomendGesprek } from "./BinnenkomendGesprek";
import { GroepsGesprek } from "./GroepsGesprek";
import { stopMetPollen } from "@/lib/app/sessie-verlopen";
import { Portal } from "./Portal";
import { makeRingtone } from "./ringtone";
import { ChatTekstenProvider, useChatTeksten } from "./ChatTekstenContext";
import type { ChatTeksten } from "@/lib/chat/teksten";
import { vulIn } from "@/lib/i18n/vul-in";
import {
  dayLabel,
  fmtTime,
  lastSeenLabel,
  toggleReaction,
  withReactions,
  type ChatUser,
  type Msg,
  type Presence,
  type ThreadRow,
} from "./shared";

const randId = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);

export function ChatDock({ texts }: { texts?: ChatTeksten | undefined } = {}) {
  return (
    <ChatTekstenProvider texts={texts}>
      <ChatDockInner />
    </ChatTekstenProvider>
  );
}

function ChatDockInner() {
  const chat = useChatTeksten();
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<{ userId: string; name: string; isAdmin: boolean } | null>(null);
  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [dir, setDir] = useState<Record<string, ChatUser>>({});
  const [presence, setPresence] = useState<Record<string, Presence>>({});
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [totalUnread, setTotalUnread] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [theirTyping, setTheirTyping] = useState(false);
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [editing, setEditing] = useState<Msg | null>(null);
  const [available, setAvailable] = useState(true);
  const [cardUser, setCardUser] = useState<string | null>(null);

  const [call, setCall] = useState<null | { threadId: string; callId: string; mode: "audio" | "video" | "screen"; role: "caller" | "callee"; peerName: string; peerUserId: string; peerRole: string }>(null);
  // groep: een groepsgesprek gaat over (29 dec 2026, lib/messaging/groepsgesprek.ts); opnemen opent dan GroepsGesprek
  const [incoming, setIncoming] = useState<null | { threadId: string; callId: string; mode: string; fromUserId: string; fromName: string; fromRole: string; groep?: { titel: string } }>(null);
  const [groepsgesprek, setGroepsgesprek] = useState<null | { threadId: string; callId?: string; mode: "audio" | "video"; titel: string }>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const search = useMessageSearch(messages);
  useEffect(() => {
    if (search.activeId) document.getElementById(`cd-msg-${search.activeId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [search.activeId]);
  const [forwarding, setForwarding] = useState<Msg | null>(null);
  const [pinned, setPinned] = useState<{ id: string; excerpt: string } | null>(null);
  const lastTypingPing = useRef(0);
  const activeRef = useRef<string | null>(null);
  activeRef.current = active;

  const loadThreads = useCallback(async () => {
    try {
      const r = await fetch(`/api/inbox${document.visibilityState === "visible" ? "?visible=1" : ""}`, { cache: "no-store" });
      // Mag het niet (meer)? Dan verdwijnt het paneel en stoppen we met vragen (lib/app/sessie-verlopen.ts):
      // 401 niet ingelogd, 403 rol of bedrijf gewijzigd. Zonder dat laatste bleef dit elke 8 seconden doorvragen
      // zolang het tabblad openstond — 28 nov gemeten in het Caddy-log: 6.364 van die 401's op één dag.
      if (stopMetPollen(r.status)) return setAvailable(false);
      if (!r.ok) return;
      const d = await r.json();
      setMe(d.me);
      setThreads(d.threads);
      setDir(d.directory);
      setPresence(d.presence ?? {});
      setAvatars(d.avatars ?? {});
      setTotalUnread(d.totalUnread);
      zetAppBadge(typeof d.totalUnread === "number" ? d.totalUnread : 0); // het getal op het app-icoon (components/chat/app-badge.ts)
    } catch {
      /* ignore */
    }
  }, []);

  const loadThread = useCallback(async (id: string) => {
    try {
      const r = await fetch(`/api/inbox/${id}`, { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setMessages((prev) => {
        const server: Msg[] = d.messages;
        const pending = prev.filter((m) => m.pending && !server.some((s) => s.text === m.text && s.from === m.from && s.kind === m.kind));
        return [...server, ...pending];
      });
      setDir((prev) => ({ ...prev, ...d.directory }));
      setPresence((prev) => ({ ...prev, ...d.presence }));
      setAvatars((prev) => ({ ...prev, ...d.avatars }));
      setQuickReplies(d.settings?.quickReplies ?? []);
      setPinned(d.pinned ?? null);
      void loadThreads();
    } catch {
      /* ignore */
    }
  }, [loadThreads]);

  const react = useCallback(
    async (msg: Msg, emoji: string) => {
      if (!active || !me) return;
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? toggleReaction(m, me.userId, emoji) : m)));
      try {
        const r = await fetch(`/api/inbox/${active}/react`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageId: msg.id, emoji }),
        });
        if (r.ok) {
          const reactions = ((await r.json()).reactions ?? {}) as Record<string, string[]>;
          setMessages((prev) => prev.map((m) => (m.id === msg.id ? withReactions(m, reactions) : m)));
        }
      } catch {
        /* optimistische staat blijft staan */
      }
    },
    [active, me],
  );

  const del = useCallback(
    async (msg: Msg) => {
      if (!active) return;
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, deleted: true } : m)));
      try {
        await fetch(`/api/inbox/${active}/delete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageId: msg.id }),
        });
      } catch {
        /* optimistische staat blijft staan */
      }
    },
    [active],
  );

  const doForward = useCallback(
    async (toThreadId: string) => {
      const msg = forwarding;
      setForwarding(null);
      if (!msg || !active) return;
      try {
        await fetch("/api/inbox/forward", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fromThreadId: active, messageId: msg.id, toThreadId }),
        });
      } catch {
        /* genegeerd */
      }
    },
    [forwarding, active],
  );

  const togglePin = useCallback(
    async (msg: Msg) => {
      if (!active) return;
      const toPin = pinned?.id === msg.id ? null : msg.id;
      setPinned(toPin ? { id: msg.id, excerpt: msg.text || "bericht" } : null);
      try {
        await fetch(`/api/inbox/${active}/pin`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageId: toPin }),
        });
        void loadThread(active);
      } catch {
        /* genegeerd */
      }
    },
    [active, pinned, loadThread],
  );

  // open via global event
  useEffect(() => {
    const handler = async (e: Event) => {
      const detail = (e as CustomEvent).detail ?? {};
      setOpen(true);
      try {
        if (detail.threadId) return setActive(detail.threadId);
        let body: Record<string, unknown> | null = null;
        if (detail.support) body = { support: true, text: detail.text ?? "Hallo, ik heb een vraag." };
        else if (detail.shiftId) body = { shiftId: detail.shiftId, text: detail.text ?? "Hallo, ik heb een vraag over deze klus." };
        else if (detail.toUserId) body = { toUserId: detail.toUserId, text: detail.text ?? "Hallo!" };
        if (!body) return;
        const r = await fetch("/api/inbox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const d = await r.json();
        if (r.ok && d.threadId) {
          await loadThreads();
          setActive(d.threadId);
        }
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("zf:chat", handler as EventListener);
    return () => window.removeEventListener("zf:chat", handler as EventListener);
  }, [loadThreads]);

  useEffect(() => {
    if (!available) return; // sessie verlopen (of geen chat): niet blijven vragen
    void loadThreads();
    const id = setInterval(loadThreads, 8000);
    return () => clearInterval(id);
  }, [loadThreads, available]);

  useEffect(() => {
    if (!active || !available) return;
    setMessages([]);
    void loadThread(active);
    const id = setInterval(() => activeRef.current && void loadThread(activeRef.current), 3000);
    return () => clearInterval(id);
  }, [active, available, loadThread]);

  useEffect(() => {
    if (!active || !available) return setTheirTyping(false);
    const id = setInterval(async () => {
      try {
        const r = await fetch(`/api/inbox/${active}/typing`, { cache: "no-store" });
        setTheirTyping(Boolean((await r.json()).typing));
      } catch {
        /* ignore */
      }
    }, 2000);
    return () => clearInterval(id);
  }, [active, available]);

  // Incoming-call poll. The dock is mounted once per dashboard layout and is
  // the only place calls are handled — InboxPage asks it to start one via the
  // "zf:call" event, so a call never rings twice on the berichten page.
  useEffect(() => {
    if (!available || !me || call || groepsgesprek) return;
    const check = async () => {
      try {
        const r = await fetch("/api/calls/incoming", { cache: "no-store" });
        if (r.status === 401) return setAvailable(false);
        if (r.ok) setIncoming((await r.json()).incoming);
      } catch {
        /* ignore */
      }
    };
    void check();
    const id = setInterval(check, 3000);
    return () => clearInterval(id);
  }, [call, groepsgesprek, available, me]);

  useEffect(() => {
    const onCall = (e: Event) => {
      const d = (e as CustomEvent<{ threadId: string; mode: "audio" | "video" | "screen"; peerName: string; peerUserId: string; peerRole: string }>).detail;
      if (!d?.threadId) return;
      setCall((cur) => cur ?? { threadId: d.threadId, callId: randId(), mode: d.mode, role: "caller", peerName: d.peerName, peerUserId: d.peerUserId, peerRole: d.peerRole });
    };
    window.addEventListener("zf:call", onCall);
    return () => window.removeEventListener("zf:call", onCall);
  }, []);

  // InboxPage start of opent een groepsgesprek met "zf:groepsgesprek" (knop in de kop van een groep, of Deelnemen)
  useEffect(() => {
    const onGroep = (e: Event) => {
      const d = (e as CustomEvent<{ threadId: string; mode: "audio" | "video"; titel: string; callId?: string }>).detail;
      if (!d?.threadId) return;
      setGroepsgesprek((cur) => cur ?? { threadId: d.threadId, mode: d.mode, titel: d.titel, ...(d.callId ? { callId: d.callId } : {}) });
    };
    window.addEventListener("zf:groepsgesprek", onGroep);
    return () => window.removeEventListener("zf:groepsgesprek", onGroep);
  }, []);

  // A ringing call also shows in the tab title, for a tab left in the background.
  useEffect(() => {
    if (!incoming || call) return;
    const original = document.title;
    document.title = `📞 ${incoming.fromName} belt…`;
    return () => {
      document.title = original;
    };
  }, [incoming, call]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, theirTyping, active]);

  // ringtone while an incoming call is waiting on accept/decline
  useEffect(() => {
    if (!incoming || call) return;
    const ringer = makeRingtone();
    ringer.start();
    return () => ringer.stop();
  }, [incoming, call]);

  const otherOf = (t: ThreadRow) => {
    if (t.kind === "support") return { userId: "support", name: "ZekerFlex Support", role: "support", support: true };
    if (t.kind === "group") return { userId: t.id, name: t.title || chat.dock.community, role: "employer", support: false };
    const id = t.participants.find((p) => p !== me?.userId) ?? t.participants[0]!;
    const u = dir[id];
    return { userId: id, name: u?.name ?? chat.dock.onbekend, role: u?.role ?? "employer", support: false };
  };
  const activeThread = threads.find((t) => t.id === active) ?? null;

  const pingTyping = () => {
    const now = Date.now();
    if (!active || now - lastTypingPing.current < 3000) return;
    lastTypingPing.current = now;
    fetch(`/api/inbox/${active}/typing`, { method: "POST" }).catch(() => undefined);
  };


  // another conversation opened: stop editing (the message belongs to the old one)
  useEffect(() => {
    setEditing(null);
  }, [active]);

  // your own message rewritten: shown at once, then the server's version (with its editedAt)
  const saveEdit = async (messageId: string, text: string) => {
    if (!active) return;
    const threadId = active;
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, text, editedAt: new Date().toISOString() } : m)));
    const r = await fetch(`/api/inbox/${threadId}/edit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, text }),
    }).catch(() => null);
    if (r?.ok) {
      const server = ((await r.json()) as { message: Msg }).message;
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, ...server } : m)));
    } else {
      const d = r ? await r.json().catch(() => ({})) : {};
      window.alert(d?.error?.message ?? chat.dock.bewerkenMislukt);
      await loadThread(threadId);
    }
  };

  const send = async (msg: OutgoingMessage) => {
    if (!active) return;
    if (msg.editId) return saveEdit(msg.editId, msg.text);
    setMessages((m) => [
      ...m,
      {
        id: "tmp-" + Date.now(),
        from: me?.userId ?? "me",
        at: new Date().toISOString(),
        text: msg.text,
        kind: msg.kind,
        pending: true,
        ...(msg.attachment ? { attachment: msg.attachment } : {}),
        // het berichtpaneel van de dock staat uit (hideDock); een live locatie toont hier als gewone plek
        ...(msg.location ? { location: { lat: msg.location.lat, lng: msg.location.lng, ...(msg.location.label ? { label: msg.location.label } : {}) } } : {}),
      },
    ]);
    await fetch(`/api/inbox/${active}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(msg) });
    await loadThread(active);
  };

  const startSupport = async () => {
    const existing = threads.find((t) => t.kind === "support");
    if (existing) return setActive(existing.id);
    const r = await fetch("/api/inbox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ support: true, text: "Hoi, ik heb een vraag." }) });
    const d = await r.json();
    if (r.ok && d.threadId) {
      await loadThreads();
      setActive(d.threadId);
    }
  };

  const startCall = (mode: "audio" | "video" | "screen") => {
    if (!activeThread || activeThread.kind !== "direct") return;
    const o = otherOf(activeThread);
    setCall({ threadId: activeThread.id, callId: randId(), mode, role: "caller", peerName: o.name, peerUserId: o.userId, peerRole: o.role });
  };

  const acceptIncoming = () => {
    if (!incoming) return;
    if (incoming.groep) {
      setGroepsgesprek({ threadId: incoming.threadId, callId: incoming.callId, mode: incoming.mode === "video" ? "video" : "audio", titel: incoming.groep.titel });
      setIncoming(null);
      return;
    }
    setOpen(true);
    fetch(`/api/inbox/${incoming.threadId}/call`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callId: incoming.callId, type: "accept", mode: incoming.mode }) }).catch(() => undefined);
    setCall({ threadId: incoming.threadId, callId: incoming.callId, mode: incoming.mode as "audio" | "video" | "screen", role: "callee", peerName: incoming.fromName, peerUserId: incoming.fromUserId, peerRole: incoming.fromRole });
    setIncoming(null);
  };
  const declineIncoming = () => {
    if (!incoming) return;
    if (incoming.groep) {
      // weigeren in een groep: alleen bij jou stopt het met overgaan, de anderen bellen door
      fetch(`/api/inbox/${incoming.threadId}/groepsgesprek`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callId: incoming.callId, type: "nee" }) }).catch(() => undefined);
      setIncoming(null);
      return;
    }
    fetch(`/api/inbox/${incoming.threadId}/call`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callId: incoming.callId, type: "decline", mode: incoming.mode }) }).catch(() => undefined);
    setIncoming(null);
  };
  // weigeren met een kort bericht in de chat, zoals bij WhatsApp
  const answerIncomingWithText = (text: string) => {
    if (!incoming) return;
    const threadId = incoming.threadId;
    declineIncoming();
    void fetch(`/api/inbox/${threadId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })
      .then(() => (active === threadId ? loadThread(threadId) : undefined))
      .catch(() => undefined);
  };
  // weigeren en de chat openen om zelf iets te schrijven (/berichten stuurt per rol door)
  const writeOwnReply = () => {
    if (!incoming) return;
    const threadId = incoming.threadId;
    declineIncoming();
    window.location.assign(`/berichten?thread=${encodeURIComponent(threadId)}`);
  };

  // Every page that mounts this component already has a full "Chat" entry in
  // its own nav (werkgever sidebar, freelancer bottom tabs, admin nav) — so
  // the floating launcher button/panel is always redundant and stays hidden.
  // This component still has to stay mounted everywhere for the incoming-call
  // ringtone/overlay below, which isn't gated by hideDock.
  const hideDock = true;
  if (!available) return null;

  return (
    <>
      {!hideDock && (
        // Below lg the freelancer shell shows a fixed bottom tab bar, so this
        // floating button sits above it instead of overlapping it there.
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-5 z-[55] flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-lift transition-transform hover:scale-105 lg:bottom-5"
          aria-label={open ? chat.dock.chatSluiten : chat.dock.chatOpenen}
        >
          {open ? <span className="text-xl">✕</span> : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-4 4v-4H5.5A1.5 1.5 0 0 1 4 14.5v-9Z" fill="currentColor" />
            </svg>
          )}
          {totalUnread > 0 && !open && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-crit px-1 text-[10px] font-bold text-white">
              {totalUnread > 9 ? "9+" : totalUnread}
            </span>
          )}
        </button>
      )}

      {open && !hideDock && (
        <div className="chat-surface fixed bottom-[calc(10rem+env(safe-area-inset-bottom))] right-5 z-[55] flex h-[min(34rem,calc(100vh-12rem))] w-[calc(100vw-2.5rem)] max-w-[24rem] flex-col overflow-hidden rounded-2xl border border-hairstrong bg-white shadow-lift animate-slide-up-fade lg:bottom-24 lg:h-[min(34rem,calc(100vh-8rem))]">
          {!activeThread ? (
            <>
              <div className="flex items-center justify-between border-b border-hair bg-brand-500 px-4 py-3 text-white">
                <div>
                  <p className="font-display text-sm font-bold">{chat.dock.berichten}</p>
                  <p className="text-[11px] text-white/70">{me?.name}</p>
                </div>
                <button type="button" onClick={startSupport} className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/25">{chat.dock.supportKnop}</button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {threads.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-neutralx-500">
                    <p className="font-medium text-ink">{chat.dock.nogGeenGesprekken}</p>
                    <p className="mt-1">{chat.dock.nogGeenGesprekkenUitleg}</p>
                    <button type="button" onClick={startSupport} className="btn-primary mt-4 text-sm">{chat.dock.startMetSupport}</button>
                  </div>
                ) : (
                  <ul className="divide-y divide-hair">
                    {threads.filter((t) => !t.archived).map((t) => {
                      const o = otherOf(t);
                      return (
                        <li key={t.id}>
                          <button type="button" onClick={() => setActive(t.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-paper-soft">
                            <Avatar userId={o.userId} name={o.name} role={o.role} avatars={avatars} size={48} support={o.support} online={t.kind === "direct" ? presence[o.userId]?.online ?? false : undefined} />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-semibold text-ink">{o.name}</span>
                                <span className="flex-shrink-0 text-[10px] text-neutralx-500">{t.lastMessage ? fmtTime(t.lastMessage.at, chat.shared) : ""}</span>
                              </span>
                              <span className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs text-neutralx-500">
                                  {t.lastMessage ? (t.lastMessage.from === me?.userId ? chat.dock.jijVoorvoegsel : "") + t.lastMessage.text : t.shiftTitle ?? chat.dock.nieuwGesprek}
                                </span>
                                {t.unread > 0 && <span className="grid h-5 min-w-5 flex-shrink-0 place-items-center rounded-full bg-[#25D366] px-1.5 text-[11px] font-bold text-white">{t.unread}</span>}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 border-b border-black/10 bg-[#008069] px-3 py-2 text-white">
                <button type="button" onClick={() => { setActive(null); setReplyTo(null); }} aria-label={chat.dock.terug} className="leading-none"><IconBack className="h-5 w-5" /></button>
                <Avatar userId={otherOf(activeThread).userId} name={otherOf(activeThread).name} role={otherOf(activeThread).role} avatars={avatars} size={30} support={otherOf(activeThread).support} />
                <button type="button" onClick={() => activeThread.kind === "direct" && setCardUser(otherOf(activeThread).userId)} className="min-w-0 flex-1 text-left leading-tight">
                  <p className="truncate text-sm font-semibold">{otherOf(activeThread).name}</p>
                  <p className="truncate text-[11px] text-white/70">
                    {theirTyping ? chat.dock.aanHetTypen : activeThread.kind === "direct" ? lastSeenLabel(presence[otherOf(activeThread).userId], undefined, chat.shared) : activeThread.shiftTitle ?? ""}
                  </p>
                </button>
                <button type="button" onClick={search.openSearch} aria-label={chat.dock.zoekInGesprek}><IconSearch className="h-5 w-5" /></button>
                {activeThread.kind === "direct" && (
                  <>
                    <button type="button" onClick={() => startCall("video")} aria-label={chat.dock.videobellen}><IconVideo className="h-5 w-5" /></button>
                    <button type="button" onClick={() => startCall("audio")} aria-label={chat.dock.bellen}><IconPhone className="h-5 w-5" /></button>
                  </>
                )}
              </div>
              {search.open && (
                <ChatSearchBar
                  query={search.query}
                  onQuery={search.setQuery}
                  count={search.count}
                  position={search.position}
                  onPrev={search.prev}
                  onNext={search.next}
                  onClose={search.close}
                />
              )}
              {pinned && (
                <ChatPinnedBanner
                  excerpt={pinned.excerpt}
                  onJump={() => document.getElementById(`cd-msg-${pinned.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}
                  onUnpin={() => {
                    setPinned(null);
                    if (active) void fetch(`/api/inbox/${active}/pin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messageId: null }) });
                  }}
                />
              )}

              <div
                ref={scrollRef}
                className="zf-chat-wall flex-1 space-y-1.5 overflow-y-auto px-3 py-3"
                data-wall="dots"
                style={{ background: "#EFEAE2", backgroundImage: "radial-gradient(rgba(12,14,18,0.04) 1px, transparent 1px)", backgroundSize: "20px 20px" }}
              >
                {messages.map((m, i) => {
                  const mine = Boolean(me && m.from === me.userId);
                  const showDay = i === 0 || dayLabel(messages[i - 1]!.at, undefined, chat.shared) !== dayLabel(m.at, undefined, chat.shared);
                  const showSender = activeThread.kind === "group" || activeThread.kind === "support";
                  const next = messages[i + 1];
                  const lastOfRun = !next || next.from !== m.from || next.kind === "system";
                  return (
                    <div key={m.id} id={`cd-msg-${m.id}`} className={search.activeId === m.id ? "rounded-xl ring-2 ring-brand-400/70" : undefined}>
                      {showDay && (
                        <div className="my-2 flex justify-center">
                          <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[10px] font-medium text-neutralx-500">{dayLabel(m.at, undefined, chat.shared)}</span>
                        </div>
                      )}
                      <MessageBubble
                        m={m}
                        mine={mine}
                        threadId={activeThread.id}
                        {...(!mine && dir[m.from]?.name ? { senderName: dir[m.from]!.name } : {})}
                        {...(!mine && dir[m.from]?.role ? { senderRole: dir[m.from]!.role } : {})}
                        showSender={showSender}
                        showAvatar={!mine && lastOfRun}
                        avatars={avatars}
                        onReply={setReplyTo}
                        onAvatarClick={setCardUser}
                        onReact={react}
                        onDelete={del}
                        onEdit={(m) => {
                          setReplyTo(null);
                          setEditing(m);
                        }}
                        onForward={setForwarding}
                        onPin={togglePin}
                        {...(me ? { myUserId: me.userId } : {})}
                        {...(pinned ? { pinnedId: pinned.id } : {})}
                      />
                    </div>
                  );
                })}
                {theirTyping && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-sm bg-white px-3 py-2 shadow-sm">
                      <span className="flex gap-1"><Dot /><Dot d="0.15s" /><Dot d="0.3s" /></span>
                    </div>
                  </div>
                )}
              </div>

              <Composer
                key={activeThread.id}
                threadId={activeThread.id}
                quickReplies={quickReplies}
                replyTo={replyTo}
                onClearReply={() => setReplyTo(null)}
                editing={editing}
                onCancelEdit={() => setEditing(null)}
                onSend={send}
                onTyping={pingTyping}
              />
            </>
          )}
        </div>
      )}

      {cardUser && (
        <UserCard
          userId={cardUser}
          onClose={() => setCardUser(null)}
          onMessage={(uid) => {
            setCardUser(null);
            window.dispatchEvent(new CustomEvent("zf:chat", { detail: { toUserId: uid } }));
          }}
          onCall={(uid, mode) => {
            setCardUser(null);
            window.dispatchEvent(new CustomEvent("zf:chat", { detail: { toUserId: uid } }));
            setTimeout(() => startCall(mode), 500);
          }}
        />
      )}

      {forwarding && (
        <Portal>
          <ForwardPicker
            items={threads.filter((t) => t.id !== active).map((t) => ({ id: t.id, label: otherOf(t).name }))}
            onPick={doForward}
            onClose={() => setForwarding(null)}
          />
        </Portal>
      )}
      {call && (
        <CallOverlay
          threadId={call.threadId}
          callId={call.callId}
          mode={call.mode}
          role={call.role}
          peerName={call.peerName}
          peerUserId={call.peerUserId}
          peerRole={call.peerRole}
          avatars={avatars}
          onEnd={() => {
            const endedThread = call.threadId;
            setCall(null);
            if (active) void loadThread(active);
            window.dispatchEvent(new CustomEvent("zf:call-ended", { detail: { threadId: endedThread } }));
          }}
        />
      )}
      {groepsgesprek && me && (
        <GroepsGesprek
          threadId={groepsgesprek.threadId}
          callId={groepsgesprek.callId}
          mode={groepsgesprek.mode}
          titel={groepsgesprek.titel}
          ikId={me.userId}
          avatars={avatars}
          onEnd={() => {
            const endedThread = groepsgesprek.threadId;
            setGroepsgesprek(null);
            if (active) void loadThread(active);
            window.dispatchEvent(new CustomEvent("zf:call-ended", { detail: { threadId: endedThread } }));
          }}
        />
      )}
      {incoming && !call && !groepsgesprek && (
        // Je wordt gebeld: volledig scherm op de telefoon, een kaart rechtsboven op de computer (components/chat/BinnenkomendGesprek.tsx).
        <Portal>
          <BinnenkomendGesprek
            oproep={incoming}
            avatars={avatars}
            onOpnemen={acceptIncoming}
            onWeigeren={declineIncoming}
            onAntwoord={answerIncomingWithText}
            onEigenBericht={writeOwnReply}
          />
        </Portal>
      )}
    </>
  );
}

function Dot({ d = "0s" }: { d?: string }) {
  return <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neutralx-400" style={{ animationDelay: d }} />;
}
