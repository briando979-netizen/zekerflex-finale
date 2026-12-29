"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Avatar } from "./Avatar";
import { MessageBubble } from "./MessageBubble";
import { useMessageSearch } from "./useMessageSearch";
import { useStickyScroll } from "./useStickyScroll";
import { useVertalingen } from "./useVertalingen";
import type { Locale } from "@/lib/i18n/config";
import { beoordeelPollAntwoord, metSince, sinceQuery } from "@/lib/messaging/poll-since";
import { ChatSearchBar } from "./ChatSearchBar";
import { ForwardPicker } from "./ForwardPicker";
import { ChatPinnedBanner } from "./ChatPinnedBanner";
import { ImageViewer } from "./ImageViewer";
import { AlbumBlok } from "./AlbumBlok";
import { HerinnerKiezer } from "./HerinnerKiezer";
import type { HerinnerKeuze } from "@/lib/chat/herinner-tijd";
import { leesDeling, wisDeling, type Deling } from "./deling";
import { zoekAlbums } from "@/lib/chat/album";
import { GROEP_BEL_MAX } from "@/lib/chat/groepsgesprek";
import {
  IconSearch,
  IconDots,
  IconPhone,
  IconVideo,
  IconScreenShare,
  IconChatBubble,
  IconBell,
  IconBriefcase,
  IconPencil,
  IconChevronDown,
  IconClose,
  IconStar,
  IconBack,
  IconPin,
} from "./icons";
import { MAX_VASTGEZET, moetGeluid, ongelezenVoorGeluid, pastInFilter, vastgezetBoven } from "@/lib/chat/gesprekkenlijst";
import type { BerichtStatus } from "@/lib/chat/leesstatus";
import { geluidAan, speelBerichtGeluid } from "./meldingsgeluid";
import { stopMetPollen } from "@/lib/app/sessie-verlopen";
import { Composer, type OutgoingMessage } from "./Composer";
import { UserCard } from "./UserCard";
import { PeoplePicker, CommunityCreateModal, CommunityManageModal, ChatSettingsModal } from "./modals";
import { SwipeRow, ThreadMenuSheet, PinModal, type MenuAction } from "./ThreadMenu";
import { MediaOverzicht } from "./MediaOverzicht";
import { SelectieBalk } from "./SelectieBalk";
import { BerichtInfo } from "./BerichtInfo";
import { RondzendModal } from "./RondzendModal";
import { rondzendKandidaten } from "@/lib/messaging/rondzenden";
import { ChatSettingsPanel, readLook, type ChatLook } from "./ChatSettingsPanel";
import { Portal } from "./Portal";
import { ChatTekstenProvider, useChatTeksten } from "./ChatTekstenContext";
import { vulIn } from "@/lib/i18n/vul-in";
import type { ChatTeksten } from "@/lib/chat/teksten";
import { BrainChat } from "@/components/brain/BrainChat";
import { amsterdamClock, amsterdamDayKey } from "@/lib/time/amsterdam";
import { allDrafts, DRAFT_EVENT } from "./drafts";
import { maakPeiling, sluitPeiling, stem } from "@/lib/messaging/poll";
import { annuleerAfspraak, maakAfspraak, zetAntwoord, type Antwoord } from "@/lib/messaging/afspraak";
import { isLiveActief, startLive, type Plek } from "@/lib/messaging/live-locatie";
import { AfstandProvider } from "./AfstandContext";
import { useLiveLocatieZender } from "./live-locatie-zender";
import { GeplandBalk } from "./GeplandBalk";
import { SupportBalk, type SupportBalkActie } from "./SupportBalk";
import { SUPPORT_AI_ID, type SupportVoorClient } from "@/lib/messaging/support-stand";
import { ZakelijkPaneel } from "./ZakelijkPaneel";
import { labelKlasse, labelsMetVoorstellen } from "@/lib/chat/zakelijk";
import type { GeplandBericht } from "@/lib/messaging/gepland-tijd";
import {
  canDeleteForAll,
  canEdit,
  canShareScreen,
  dayLabel,
  fmtTime,
  isOngelezen,
  lastSeenLabel,
  listTime,
  threadMatches,
  toggleReaction,
  withReactions,
  type ChatUser,
  type Msg,
  type Presence,
  type SavedMsg,
  type ThreadRow,
} from "./shared";

type Tab = "chats" | "updates" | "calls" | "tools" | "settings";
interface SavedContact { userId: string; label?: string; favourite: boolean }
interface CommunityRow { id: string; name: string; threadId: string | null; memberCount: number; myRole: string }

/** Tells the server this tab is in view, so it doesn't also push the messages it shows. */
const visibleQuery = () => (document.visibilityState === "visible" ? "?visible=1" : "");
/** Opening a conversation: only "read" while the tab is in view (otherwise no read receipt, unread stays). */
const threadQuery = () => (document.visibilityState === "visible" ? "?visible=1" : "?seen=0");
/** Both panes side by side (md+): then the newest chat may open by itself. */
const twoPanes = () => window.matchMedia("(min-width: 768px)").matches;

interface InboxPageProps {
  /** Tailwind height class below md, where the inbox is one pane at a time (the shell's chrome differs per area) */
  mobileHeight?: string;
  /** Tailwind md: height class — the employer shell has more chrome above the chat than the freelancer app */
  desktopHeight?: string;
  /** Teksten in de taal van de werker; zonder: Nederlands (opdrachtgever, beheer) */
  texts?: ChatTeksten | undefined;
  /** de zakelijke weergave, zoals WhatsApp Business (lib/chat/zakelijk.ts): voor bedrijven; werkers houden de gewone */
  zakelijk?: boolean;
  /** de naam van het bedrijf, bovenaan de chatlijst in de zakelijke weergave */
  bedrijfsnaam?: string;
  /** In een voorbeeld (read-only demo): de tekst onder de chat; typen/versturen/reageren slaat niets op (anders loopt het op de 423 vast). Leeg = gewone chat. */
  demoNotice?: string;
  /**
   * De werker-app (29 dec 2026, eigenaar: "de balk met chats, updates, oproepen en tools beneden, zoals WhatsApp"): op de
   * telefoon verbergt de app op het chatscherm zijn eigen onderbalk (components/app/FreelancerShell.tsx), dus staan de tabs
   * van de chat onderin, met deze knop vooraan als weg terug naar de app. Vanaf md is de onderbalk van de app er weer en valt
   * de knop weg. Zonder deze prop (opdrachtgever, beheer) is er geen extra knop.
   */
  appTerug?: { href: string; label: string } | undefined;
  /**
   * De app-taal van de lezer (25 dec 2026): berichten van anderen in een andere taal verschijnen vanzelf vertaald
   * (components/chat/useVertalingen.ts, lib/chat/vertalen.ts). Zonder deze prop wordt er niets vertaald.
   */
  leesTaal?: Locale | undefined;
}

// De teksten komen uit een context: de inhoud draait daarom binnen de provider.
/** Wat je kunt doorsturen (gelijk aan FORWARDABLE in app/api/inbox/forward/route.ts). */
const FORWARDABLE: Msg["kind"][] = ["text", "image", "file", "voice", "location", "sticker"];

export function InboxPage({ texts, ...rest }: InboxPageProps = {}) {
  return (
    <ChatTekstenProvider texts={texts}>
      <InboxPageInner {...rest} />
    </ChatTekstenProvider>
  );
}

function InboxPageInner({
  mobileHeight = "h-[calc(100dvh-12rem)]",
  desktopHeight = "md:h-[calc(100vh-15rem)]",
  zakelijk = false,
  bedrijfsnaam = "",
  demoNotice,
  appTerug,
  leesTaal,
}: Omit<InboxPageProps, "texts">) {
  const chat = useChatTeksten();
  const ib = chat.inbox;
  const tabTitle: Record<Tab, string> = { chats: ib.tabChats, updates: ib.tabUpdates, calls: ib.tabCalls, tools: ib.tabTools, settings: ib.tabSettings };
  const [me, setMe] = useState<{ userId: string; name: string; isAdmin: boolean } | null>(null);
  // Below md there's room for one pane: the list, or the open conversation (WhatsApp-style).
  const [pane, setPane] = useState<"list" | "conversation">("list");
  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [dir, setDir] = useState<Record<string, ChatUser>>({});
  const [presence, setPresence] = useState<Record<string, Presence>>({});
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [eigenFotoMist, setEigenFotoMist] = useState(false);
  const [contacts, setContacts] = useState<SavedContact[]>([]);
  const [communities, setCommunities] = useState<CommunityRow[]>([]);
  const [tab, setTab] = useState<Tab>("chats");
  const [toolsView, setToolsView] = useState<"main" | "saved">("main");
  const [listQuery, setListQuery] = useState("");
  // unsent text per conversation (drafts.ts): shown as "Concept: …" in the list
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  useEffect(() => {
    setDrafts(allDrafts());
    const on = () => setDrafts(allDrafts());
    window.addEventListener(DRAFT_EVENT, on);
    return () => window.removeEventListener(DRAFT_EVENT, on);
  }, []);
  // a file dragged onto the conversation goes to the composer's preview
  const [dragOver, setDragOver] = useState(false);
  const [dropped, setDropped] = useState<File | null>(null);
  const clearDropped = useCallback(() => setDropped(null), []);

  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessagesRaw] = useState<Msg[]>([]);
  // de versie van de lijst uit het laatste volledige antwoord van de server (lib/messaging/poll-since.ts); null = eerst de hele lijst
  const versieRef = useRef<string | null>(null);
  // elke lokale wijziging (sturen, bewerken, reageren, intrekken, stemmen) maakt de onthouden versie ongeldig: de volgende
  // poll haalt weer de volledige lijst, zodat de server het laatste woord houdt. Alleen de poll zelf gebruikt setMessagesRaw.
  const setMessages: Dispatch<SetStateAction<Msg[]>> = useCallback((v) => {
    versieRef.current = null;
    setMessagesRaw(v);
  }, []);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  // supportgesprek: antwoordt de assistent of een medewerker (lib/messaging/support-ai.ts)
  const [support, setSupport] = useState<SupportVoorClient | null>(null);
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [editing, setEditing] = useState<Msg | null>(null);

  const [cardUser, setCardUser] = useState<string | null>(null);
  const [picker, setPicker] = useState<null | "chat" | "community-invite">(null);
  const [showCommunityCreate, setShowCommunityCreate] = useState(false);
  const [rondzendOpen, setRondzendOpen] = useState(false);
  const [manageCommunity, setManageCommunity] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [zakelijkOpen, setZakelijkOpen] = useState(false);
  const [showBrain, setShowBrain] = useState(false);
  const [viewer, setViewer] = useState<{ src: string; filename: string; reeks?: { src: string; filename: string }[]; start?: number } | null>(null);
  // albums die iemand met "Los bekijken" weer als losse foto's wil zien (lib/chat/album.ts)
  const [losseAlbums, setLosseAlbums] = useState<ReadonlySet<string>>(() => new Set());
  // delen vanuit een andere app (public/sw.js, ?delen=1): eerst een gesprek kiezen; meerdere bestanden gaan één voor één
  const [deling, setDeling] = useState<Deling | null>(null);
  const [deelTekst, setDeelTekst] = useState<{ id: number; tekst: string } | null>(null);
  const deelWachtrij = useRef<File[]>([]);
  // "Herinner me hieraan" op een bericht (lib/messaging/herinnering.ts)
  const [herinnerVoor, setHerinnerVoor] = useState<Msg | null>(null);
  // short message at the bottom ("Gekopieerd", "Doorgestuurd naar …", an error) instead of window.alert
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((text: string, error = false) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice({ text, error });
    noticeTimer.current = setTimeout(() => setNotice(null), error ? 6000 : 2500);
  }, []);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);

  // per-user chat settings: archive, mute, lock (PIN), favourites, lists, block
  const [chatPrefs, setChatPrefs] = useState<{ lists: string[]; hasPin: boolean; lockedCount: number; pinOk: boolean; blocked: string[] }>({
    lists: [],
    hasPin: false,
    lockedCount: 0,
    pinOk: false,
    blocked: [],
  });
  const [view, setView] = useState<"main" | "archived" | "locked">("main");
  const [filter, setFilter] = useState<string>("all");
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [pinAsk, setPinAsk] = useState<null | { mode: "set" | "unlock"; then?: () => void }>(null);
  const pinRef = useRef<string | null>(null);
  // look & feel chosen in Instellingen → Chats (this browser only)
  const [look, setLook] = useState<ChatLook>({ font: "m", wallpaper: "dots" });
  useEffect(() => {
    setLook(readLook());
    const on = (e: Event) => setLook((e as CustomEvent<ChatLook>).detail);
    window.addEventListener("zf:chat-look", on);
    return () => window.removeEventListener("zf:chat-look", on);
  }, []);
  const pinHeaders = (): Record<string, string> => (pinRef.current ? { "x-chat-pin": pinRef.current } : {});
  // WhatsApp-style tabs: updates (ZekerFlex meldingen) and call history
  const [updates, setUpdates] = useState<{ id: string; kind: string; title: string; body: string; href: string; at: string; urgent: boolean }[] | null>(null);
  const [calls, setCalls] = useState<{ threadId: string; peerUserId: string; at: string; mode: string; status: string; outgoing: boolean; durationSec: number | null }[] | null>(null);
  useEffect(() => {
    if (tab === "updates") {
      fetch("/api/me/notifications", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setUpdates(d.items ?? []))
        .catch(() => setUpdates([]));
    }
    if (tab === "calls") {
      fetch("/api/inbox/calls", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          setCalls(d.calls ?? []);
          setDir((p) => ({ ...p, ...d.directory }));
        })
        .catch(() => setCalls([]));
    }
    if (tab !== "tools") setToolsView("main");
  }, [tab]);

  // messages saved with a star (lib/messaging/bewaard.ts); perThread is always the server's version
  const [saved, setSaved] = useState<SavedMsg[] | null>(null);
  const [savedPerThread, setSavedPerThread] = useState<Record<string, string[]>>({});
  const loadSaved = useCallback(async () => {
    const r = await fetch("/api/inbox/bewaard", { cache: "no-store" }).catch(() => null);
    if (!r?.ok) return setSaved((s) => s ?? []);
    const d = (await r.json()) as { bewaard: SavedMsg[]; perThread: Record<string, string[]> };
    setSaved(d.bewaard);
    setSavedPerThread(d.perThread);
  }, []);
  useEffect(() => {
    void loadSaved();
  }, [loadSaved]);
  const toggleSaved = async (threadId: string, messageId: string, on: boolean) => {
    const r = await fetch("/api/inbox/bewaard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId, messageId, aan: on }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) return say(d?.error?.message ?? ib.bewarenMislukt, true);
    setSavedPerThread(d.perThread ?? {});
    setSaved((list) => {
      const rest = (list ?? []).filter((b) => !(b.threadId === threadId && b.messageId === messageId));
      return on && d.bewaard ? [d.bewaard as SavedMsg, ...rest] : rest;
    });
    say(on ? ib.bewaard : ib.nietMeerBewaard);
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const search = useMessageSearch(messages);
  useEffect(() => {
    if (search.activeId) document.getElementById(`ip-msg-${search.activeId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [search.activeId]);
  const [forwarding, setForwarding] = useState<Msg[] | null>(null);
  // meerdere berichten selecteren (zoals WhatsApp): de gekozen ids, null = de modus staat uit
  const [selectie, setSelectie] = useState<string[] | null>(null);
  const [pinned, setPinned] = useState<{ id: string; excerpt: string } | null>(null);
  const activeRef = useRef<string | null>(null);
  activeRef.current = active;
  const threadsRef = useRef<ThreadRow[]>([]);
  threadsRef.current = threads;
  const lastPing = useRef(0);
  // failed messages keep what was sent, so "Opnieuw" can send it again
  const outbox = useRef(new Map<string, OutgoingMessage>());

  // unread count when a conversation opens: the "N ongelezen berichten" line
  const [unreadAtOpen, setUnreadAtOpen] = useState(0);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [infoVan, setInfoVan] = useState<string | null>(null);
  useEffect(() => {
    setSelectie(null);
  }, [active]);
  useEffect(() => {
    if (!selectie) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectie(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectie]);
  useEffect(() => {
    setUnreadAtOpen(threadsRef.current.find((t) => t.id === active)?.unread ?? 0);
  }, [active]);
  const sticky = useStickyScroll({
    scrollRef,
    contentRef,
    messages,
    threadId: active,
    myUserId: me?.userId,
    unreadAtOpen,
    typing,
    idPrefix: "ip-msg-",
  });

  // briefly highlight a message after jumping to it (quoted reply, saved message)
  const [flashId, setFlashId] = useState<string | null>(null);
  const jumpTo = useCallback((id: string): boolean => {
    const el = document.getElementById(`ip-msg-${id}`);
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlashId(id);
    setTimeout(() => setFlashId((f) => (f === id ? null : f)), 1600);
    return true;
  }, []);
  const pendingJump = useRef<{ threadId: string; messageId: string } | null>(null);
  useEffect(() => {
    const j = pendingJump.current;
    if (!j || j.threadId !== active || messages.length === 0) return;
    pendingJump.current = null;
    // after the opening scroll of useStickyScroll
    requestAnimationFrame(() => {
      if (!jumpTo(j.messageId)) say(ib.verderTerug);
    });
  }, [messages, active, jumpTo, say, ib]);

  // de versie van de gesprekslijst uit het laatste volledige antwoord (lib/messaging/poll-since.ts); de lijst wordt alleen hier
  // gezet, dus er is geen lokale wijziging die de versie ongeldig hoeft te maken: een handeling verandert de server, en de
  // server geeft dan een nieuwe versie met de hele lijst
  const lijstVersieRef = useRef<string | null>(null);
  // meldingsgeluid: de ongelezen berichten van de vorige volledige lijst (null = nog geen stand; lib/chat/gesprekkenlijst.ts)
  const geluidStandRef = useRef<number | null>(null);
  // 401 of 403 (sessie verlopen, of geen toegang meer): alle polls van de chat houden op, geen reeks 403's (AGENTS.md,
  // lib/app/sessie-verlopen.ts; een 401 stuurt het tabblad ook één keer naar de inlogpagina)
  const pollStopRef = useRef(false);
  const loadThreads = useCallback(async () => {
    if (pollStopRef.current) return;
    const since = lijstVersieRef.current;
    const r = await fetch(`/api/inbox${metSince(visibleQuery(), since)}`, { cache: "no-store", headers: pinHeaders() });
    if (!r.ok) {
      if (stopMetPollen(r.status)) pollStopRef.current = true;
      return;
    }
    const d = await r.json();
    const uitslag = beoordeelPollAntwoord(d, since, "threads");
    if (uitslag.soort === "ongewijzigd") {
      setPresence((p) => ({ ...p, ...d.presence }));
      return;
    }
    if (uitslag.soort === "opnieuw-volledig") {
      lijstVersieRef.current = null;
      if (since) void loadThreads();
      return;
    }
    lijstVersieRef.current = uitslag.versie;
    // een nieuw bericht in een ander gesprek (niet gedempt of gearchiveerd): een kort geluid, alleen als je kijkt (anders
    // komt de push met zijn eigen geluid) en als het op dit apparaat aan staat (Tools → Snelle antwoorden & afwezig-bericht)
    const ongelezenNu = ongelezenVoorGeluid(d.threads as ThreadRow[], activeRef.current);
    if (moetGeluid(geluidStandRef.current, ongelezenNu) && document.visibilityState === "visible" && geluidAan()) speelBerichtGeluid();
    geluidStandRef.current = ongelezenNu;
    setMe(d.me);
    setThreads(d.threads);
    if (d.chatPrefs) setChatPrefs(d.chatPrefs);
    setDir((p) => ({ ...p, ...d.directory }));
    setPresence((p) => ({ ...p, ...d.presence }));
    setAvatars((p) => ({ ...p, ...d.avatars }));
    setContacts(d.contacts ?? []);
    setActive((a) => {
      if (a) return a;
      // ?thread= comes from a call/message notification
      const wanted = new URLSearchParams(window.location.search).get("thread");
      const rows: ThreadRow[] = d.threads;
      if (wanted && rows.some((t) => t.id === wanted)) return wanted;
      // on a phone you only see the list: opening (and so reading) the top chat by itself
      // gave the sender blue ticks for a message nobody saw
      return twoPanes() ? (rows[0]?.id ?? null) : null;
    });
  }, []);

  const loadCommunities = useCallback(async () => {
    const r = await fetch("/api/communities", { cache: "no-store" });
    if (!r.ok) return;
    const d = await r.json();
    setCommunities(d.communities ?? []);
    setDir((p) => ({ ...p, ...d.directory }));
  }, []);

  const loadThread = useCallback(async (id: string) => {
    // ?since=<versie>: bij "ongewijzigd" komt alleen de aanwezigheid terug en blijft de lijst staan (lib/messaging/poll-since.ts)
    if (pollStopRef.current) return;
    const since = versieRef.current;
    const r = await fetch(`/api/inbox/${id}${threadQuery()}${sinceQuery(since)}`, { cache: "no-store", headers: pinHeaders() });
    if (!r.ok) {
      if (stopMetPollen(r.status)) pollStopRef.current = true;
      return;
    }
    const d = await r.json();
    // a late answer for a conversation you already left must not fill the open one
    if (activeRef.current !== id) return;
    const uitslag = beoordeelPollAntwoord(d, since);
    if (uitslag.soort === "ongewijzigd") {
      setPresence((p) => ({ ...p, ...d.presence }));
      return;
    }
    if (uitslag.soort === "opnieuw-volledig") {
      // bij twijfel de volledige lijst, zonder since (en niet nog een keer als dat ook misgaat)
      versieRef.current = null;
      if (since) void loadThread(id);
      return;
    }
    versieRef.current = uitslag.versie;
    setMessagesRaw((prev) => {
      const server: Msg[] = d.messages;
      const local = prev.filter((m) => (m.pending || m.failed) && !server.some((s) => s.text === m.text && s.from === m.from && s.kind === m.kind));
      return [...server, ...local];
    });
    setDir((p) => ({ ...p, ...d.directory }));
    setPresence((p) => ({ ...p, ...d.presence }));
    setAvatars((p) => ({ ...p, ...d.avatars }));
    setQuickReplies(d.settings?.quickReplies ?? []);
    setPinned(d.pinned ?? null);
    setSupport(d.support ?? null);
    void loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    void loadThreads();
    void loadCommunities();
    const i = setInterval(loadThreads, 8000);
    return () => clearInterval(i);
  }, [loadThreads, loadCommunities]);

  // opened from a call/message notification: straight into that conversation
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("thread")) setPane("conversation");
  }, []);

  const openThread = (id: string) => {
    setActive(id);
    setPane("conversation");
  };

  // "Beantwoorden" onder een melding (public/sw.js, ?antwoord=1): het gesprek open met het typveld klaar
  const antwoordUitMelding = useRef(false);
  useEffect(() => {
    const adres = new URL(window.location.href);
    if (adres.searchParams.get("antwoord") !== "1") return;
    antwoordUitMelding.current = true;
    adres.searchParams.delete("antwoord");
    window.history.replaceState(window.history.state, "", `${adres.pathname}${adres.search}`);
  }, []);
  useEffect(() => {
    if (!antwoordUitMelding.current || !active || pane !== "conversation") return;
    antwoordUitMelding.current = false;
    const t = setTimeout(() => document.querySelector<HTMLTextAreaElement>("[data-chat-invoer]")?.focus(), 400);
    return () => clearTimeout(t);
  }, [active, pane]);

  // Delen vanuit een andere app (?delen=1): de service worker bewaarde de bestanden en tekst in de browser (components/chat/deling.ts)
  useEffect(() => {
    const adres = new URL(window.location.href);
    const q = adres.searchParams.get("delen");
    if (!q) return;
    adres.searchParams.delete("delen");
    window.history.replaceState(window.history.state, "", `${adres.pathname}${adres.search}`);
    if (q !== "1") {
      say(chat.zoek.delenMislukt, true);
      return;
    }
    void leesDeling().then((d) => (d ? setDeling(d) : say(chat.zoek.delenMislukt, true)));
  }, [say, chat.zoek.delenMislukt]);
  const zetHerinnering = async (m: Msg, keuze: HerinnerKeuze) => {
    setHerinnerVoor(null);
    if (!active) return;
    try {
      const r = await fetch(`/api/inbox/${active}/herinner`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: m.id, keuze }),
      });
      const d = (await r.json().catch(() => null)) as { op?: string } | null;
      if (!r.ok || !d?.op) throw new Error("herinner");
      const andereDag = amsterdamDayKey(d.op) !== amsterdamDayKey(new Date());
      say(vulIn(andereDag ? chat.bubble.herinnerGezetMorgen : chat.bubble.herinnerGezet, { tijd: amsterdamClock(d.op) }));
    } catch {
      say(chat.bubble.herinnerMislukt, true);
    }
  };

  const kiesDeling = (id: string) => {
    const d = deling;
    setDeling(null);
    void wisDeling();
    if (!d) return;
    openThread(id);
    if (d.tekst) setDeelTekst({ id: Date.now(), tekst: d.tekst });
    deelWachtrij.current = d.bestanden.slice(1);
    const eerste = d.bestanden[0];
    if (eerste) setDropped(eerste);
  };

  useEffect(() => {
    if (!active) return;
    setMessagesRaw([]);
    setSupport(null);
    versieRef.current = null;
    void loadThread(active);
    const i = setInterval(() => activeRef.current && loadThread(activeRef.current), 3000);
    return () => clearInterval(i);
  }, [active, loadThread]);

  useEffect(() => {
    if (!active) return;
    const i = setInterval(async () => {
      if (pollStopRef.current) return;
      try {
        const r = await fetch(`/api/inbox/${active}/typing`, { cache: "no-store" });
        if (stopMetPollen(r.status)) {
          pollStopRef.current = true;
          return;
        }
        setTyping(Boolean((await r.json()).typing));
      } catch {
        /* ignore */
      }
    }, 2000);
    return () => {
      clearInterval(i);
      setTyping(false);
    };
  }, [active]);

  // the call log line shows up right away instead of on the next poll
  useEffect(() => {
    const onEnded = (e: Event) => {
      const t = (e as CustomEvent<{ threadId: string }>).detail?.threadId;
      if (t && t === activeRef.current) void loadThread(t);
    };
    window.addEventListener("zf:call-ended", onEnded);
    // back to this tab: read what came in meanwhile right away (instead of on the next poll)
    const onVisible = () => {
      if (document.visibilityState === "visible" && activeRef.current) void loadThread(activeRef.current);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("zf:call-ended", onEnded);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadThread]);

  const otherOf = (t: ThreadRow): { userId: string; name: string; role: string; support: boolean } => {
    if (t.kind === "support") return { userId: "support", name: "ZekerFlex Support", role: "support", support: true };
    if (t.kind === "group") return { userId: t.id, name: t.title || "Community", role: "employer", support: false };
    const id = t.participants.find((p) => p !== me?.userId) ?? t.participants[0]!;
    const u = dir[id];
    return { userId: id, name: u?.name ?? "…", role: u?.role ?? "employer", support: false };
  };
  const activeThread = threads.find((t) => t.id === active) ?? null;

  // Loopt er een groepsgesprek in de open groep? Dan staat er een balk met Deelnemen, zoals bij WhatsApp (29 dec 2026,
  // lib/messaging/groepsgesprek.ts). Elke 5 s, alleen met het tabblad in beeld; stopt bij geen toegang (geen reeks 403's).
  const [groepGesprek, setGroepGesprek] = useState<null | { threadId: string; callId: string; mode: "audio" | "video"; aantal: number; ikErin: boolean }>(null);
  const groepId = activeThread?.kind === "group" ? activeThread.id : null;
  useEffect(() => {
    if (!groepId) return;
    let uit = false;
    let id: ReturnType<typeof setInterval> | null = null;
    const kijk = async () => {
      try {
        const r = await fetch(`/api/inbox/${groepId}/groepsgesprek`, { cache: "no-store" });
        if (r.status === 401 || r.status === 403 || r.status === 404) {
          if (id) clearInterval(id);
          return;
        }
        if (!r.ok || uit) return;
        const d = (await r.json()) as { gesprek: { callId: string; mode: "audio" | "video"; aantal: number; ikErin: boolean } | null };
        if (!uit) setGroepGesprek(d.gesprek ? { ...d.gesprek, threadId: groepId } : null);
      } catch {
        /* volgende keer weer */
      }
    };
    void kijk();
    id = setInterval(() => {
      if (document.visibilityState === "visible") void kijk();
    }, 5000);
    return () => {
      uit = true;
      if (id) clearInterval(id);
    };
  }, [groepId]);
  const groepBalk = groepGesprek && groepGesprek.threadId === groepId && !groepGesprek.ikErin ? groepGesprek : null;
  // berichten van anderen vanzelf in de taal van de lezer; in een voorbeeld (demo) niet
  const vertalingen = useVertalingen({ threadId: active, messages, myUserId: me?.userId ?? null, taal: demoNotice ? undefined : leesTaal });

  const doAction = async (threadId: string, a: MenuAction): Promise<void> => {
    // vastzetten: hooguit MAX_VASTGEZET (de server controleert het ook; dit geeft de melding in de eigen taal)
    if (a.action === "vastzetten" && threads.filter((t) => t.vastgezet != null && t.id !== threadId).length >= MAX_VASTGEZET) {
      say(vulIn(ib.maxVastgezet, { aantal: MAX_VASTGEZET }), true);
      return;
    }
    if (a.action === "lock" && !chatPrefs.hasPin) {
      setPinAsk({ mode: "set", then: () => void doAction(threadId, a) });
      return;
    }
    if (a.action === "media") {
      // Media, links en documenten: uit de geladen berichten van het gesprek (components/chat/media-overzicht.ts)
      if (active !== threadId) openThread(threadId);
      setMediaOpen(true);
      return;
    }
    if (a.action === "export") {
      // Chat exporteren: het gesprek als tekstbestand (lib/messaging/export.ts)
      const r = await fetch(`/api/inbox/${threadId}/export`, { cache: "no-store", headers: pinHeaders() }).catch(() => null);
      if (!r?.ok) {
        const d = await r?.json().catch(() => ({}));
        say(d?.error?.message ?? ib.exporterenMislukt, true);
        return;
      }
      const naam = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? "ZekerFlex-chat.txt";
      const url = URL.createObjectURL(await r.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = naam;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      say(ib.chatGeexporteerd);
      return;
    }
    // "Markeer als ongelezen" op het open gesprek: eerst terug naar de lijst, anders leest de volgende poll hem meteen weer
    if (a.action === "mark-unread" && active === threadId) {
      setActive(null);
      setPane("list");
    }
    const r = await fetch(`/api/inbox/${threadId}/prefs`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(a) });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      say(d?.error?.message ?? ib.datLukteNiet, true);
      return;
    }
    if ((a.action === "delete" || a.action === "lock" || a.action === "archive") && active === threadId) {
      setActive(null);
      setPane("list");
    }
    const done: Partial<Record<MenuAction["action"], string>> = {
      archive: ib.gearchiveerdMelding,
      unarchive: ib.uitArchief,
      mute: ib.gedempMelding,
      unmute: ib.dempenOpgeheven,
      favorite: ib.toegevoegdFavorieten,
      unfavorite: ib.uitFavorieten,
      lock: ib.vergrendeld,
      clear: ib.gewist,
      delete: ib.verwijderd,
      block: ib.geblokkeerd,
      unblock: ib.gedeblokkeerd,
      vastzetten: ib.vastgezetMelding,
      losmaken: ib.losgemaaktMelding,
    };
    const msg = done[a.action];
    if (msg) say(msg);
    await loadThreads();
    if (active === threadId && a.action !== "delete" && a.action !== "mark-unread") void loadThread(threadId);
  };

  // deblokkeren uit de lijst "Geblokkeerde contacten" (Tools → Snelle antwoorden & afwezig-bericht), ook als het gesprek weg is
  const deblokkeer = async (userId: string) => {
    const r = await fetch("/api/inbox/prefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "unblock", userId }),
    }).catch(() => null);
    if (!r?.ok) {
      const d = r ? await r.json().catch(() => ({})) : {};
      say(d?.error?.message ?? (r ? ib.datLukteNiet : ib.geenVerbindingOpnieuw), true);
      return;
    }
    say(ib.gedeblokkeerd);
    await loadThreads();
    if (active) void loadThread(active);
  };

  const q = listQuery.trim();
  const inView = (t: ThreadRow) => (view === "locked" ? t.locked : view === "archived" ? t.archived && !t.locked : !t.archived && !t.locked);
  const listed = q
    ? // searching looks through every chat you can see, archived ones included
      threads.filter((t) => threadMatches(q, otherOf(t).name, t.lastMessage?.text, t.shiftTitle, t.title))
    : // vastgezette chats bovenaan, ook binnen een filter (lib/chat/gesprekkenlijst.ts)
      vastgezetBoven(threads.filter(inView).filter((t) => pastInFilter(t, filter)));
  const archivedCount = threads.filter((t) => t.archived && !t.locked).length;
  const unreadChats = threads.filter((t) => !t.archived && !t.locked && isOngelezen(t)).length;
  // de knop Groepen alleen als je in een groep zit (zoals WhatsApp)
  const heeftGroepen = threads.some((t) => t.kind === "group" && !t.archived && !t.locked);
  const menuThread = menuFor ? (threads.find((t) => t.id === menuFor) ?? null) : null;

  const emptyText = q
    ? vulIn(ib.leegZoek, { zoek: q })
    : threads.length === 0
      ? ib.leegGeen
      : view === "archived"
        ? ib.leegArchief
        : view === "locked"
          ? ib.leegVergrendeld
          : filter === "unread"
            ? ib.leegGelezen
            : filter === "fav"
              ? ib.leegFavorieten
              : filter === "groups"
                ? ib.leegGroepen
                : filter.startsWith("list:")
                  ? ib.leegLijst
                  : ib.leegHier;

  const pingTyping = () => {
    const n = Date.now();
    if (!active || n - lastPing.current < 3000) return;
    lastPing.current = n;
    fetch(`/api/inbox/${active}/typing`, { method: "POST" }).catch(() => undefined);
  };

  // another conversation opened: stop editing/replying (that message belongs to the old one)
  useEffect(() => {
    setEditing(null);
    setReplyTo(null);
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
      say(d?.error?.message ?? ib.bewerkenMislukt, true);
      await loadThread(threadId);
    }
  };

  const liveZender = useLiveLocatieZender();
  // later versturen: je eigen geplande berichten in het open gesprek (lib/messaging/gepland.ts); elke minuut opnieuw, want
  // de cron verstuurt ze op de achtergrond
  const [gepland, setGepland] = useState<GeplandBericht[]>([]);
  const laadGepland = useCallback(async (threadId: string) => {
    const r = await fetch(`/api/inbox/${encodeURIComponent(threadId)}/gepland`, { cache: "no-store" }).catch(() => null);
    const d = r?.ok ? await r.json().catch(() => null) : null;
    if (d && Array.isArray(d.gepland)) setGepland(d.gepland as GeplandBericht[]);
  }, []);
  useEffect(() => {
    setGepland([]);
    if (!active) return;
    const threadId = active;
    void laadGepland(threadId);
    const klok = window.setInterval(() => void laadGepland(threadId), 60_000);
    return () => window.clearInterval(klok);
  }, [active, laadGepland]);
  const plan = async (text: string, wanneer: string): Promise<string | null> => {
    if (!active) return ib.datLukteNietOpnieuw;
    const threadId = active;
    const r = await fetch(`/api/inbox/${encodeURIComponent(threadId)}/gepland`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, wanneer }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) return d?.error?.message ?? (r ? ib.datLukteNietOpnieuw : ib.geenVerbindingOpnieuw);
    say(ib.geplandGelukt);
    void laadGepland(threadId);
    return null;
  };
  const annuleerGepland = async (id: string) => {
    if (!active) return;
    const threadId = active;
    setGepland((prev) => prev.filter((g) => g.id !== id));
    const r = await fetch(`/api/inbox/${encodeURIComponent(threadId)}/gepland?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    // 404: al verstuurd; dan staat hij in het gesprek
    if (!r || (!r.ok && r.status !== 404)) say(r ? ib.datLukteNietOpnieuw : ib.geenVerbindingOpnieuw, true);
    void laadGepland(threadId);
  };
  const send = async (msg: OutgoingMessage) => {
    if (!active) return;
    // voorbeeld (read-only demo): niet versturen, alleen zeggen dat het een demo is
    if (demoNotice) return say(demoNotice, true);
    if (msg.editId) return saveEdit(msg.editId, msg.text);
    const threadId = active;
    const tmpId = "tmp" + Date.now();
    const peiling = msg.kind === "poll" && msg.poll ? maakPeiling(msg.text, msg.poll.options, msg.poll.multi) : null;
    // live locatie: meteen als live tonen; de server zet de echte tijden
    const voorlopigePlek: Plek | undefined = msg.location
      ? (() => {
          const { live, ...plek } = msg.location;
          const voorlopig = live ? startLive(live.minuten) : null;
          return voorlopig ? { ...plek, live: voorlopig } : plek;
        })()
      : undefined;
    const voorlopigeAfspraak = msg.kind === "afspraak" && msg.afspraak ? maakAfspraak(msg.text, msg.afspraak.begin, msg.afspraak.duur, msg.afspraak.plek)?.afspraak : undefined;
    const optimistic: Msg = {
      id: tmpId,
      from: me?.userId ?? "me",
      at: new Date().toISOString(),
      text: msg.text,
      kind: msg.kind,
      pending: true,
      ...(msg.attachment ? { attachment: msg.attachment } : {}),
      ...(voorlopigePlek ? { location: voorlopigePlek } : {}),
      ...(peiling ? { poll: peiling.poll } : {}),
      ...(voorlopigeAfspraak ? { afspraak: voorlopigeAfspraak } : {}),
      ...(msg.sticker ? { sticker: msg.sticker } : {}),
      ...(msg.mentions?.length ? { mentions: msg.mentions } : {}),
      ...(msg.contact ? { contact: { userId: msg.contact.userId, naam: msg.text } } : {}),
    };
    outbox.current.set(tmpId, msg);
    setMessages((m) => [...m, optimistic]);
    const r = await fetch(`/api/inbox/${threadId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(msg),
    }).catch(() => null);
    if (!r?.ok) {
      // stays in the conversation with a reason and "Opnieuw", instead of a clock that never goes away
      const d = r ? await r.json().catch(() => ({})) : {};
      const reason: string = d?.error?.message ?? (r ? ib.verzendFoutIets : ib.verzendFoutVerbinding);
      setMessages((prev) => prev.map((m) => (m.id === tmpId ? { ...m, pending: false, failed: reason } : m)));
      return;
    }
    outbox.current.delete(tmpId);
    if (msg.location?.live) {
      // vanaf nu meesturen zolang ZekerFlex open is (components/chat/live-locatie-zender.ts)
      const d = await r.json().catch(() => null);
      const nieuw = d?.message as Msg | undefined;
      if (nieuw?.id && nieuw.location?.live) liveZender.start({ threadId, messageId: nieuw.id, tot: nieuw.location.live.tot });
    }
    await loadThread(threadId);
  };
  // live locatie stoppen: daarna de serverversie overnemen (de laatste plek staat dan in het bericht)
  const stopLive = async (msg: Msg) => {
    if (!active) return;
    const threadId = active;
    const uit = await liveZender.stop(threadId, msg.id);
    if (uit.location) {
      const plek = uit.location;
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, location: plek } : m)));
      return;
    }
    if (uit.status !== 410) say(uit.fout ?? (uit.status ? ib.datLukteNietOpnieuw : ib.geenVerbindingOpnieuw), true);
    void loadThread(threadId);
  };

  const retry = (m: Msg) => {
    const original = outbox.current.get(m.id);
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
    outbox.current.delete(m.id);
    if (original) void send(original);
  };
  // Peiling: meteen zichtbaar, daarna de serverversie overnemen (met de stemmen van anderen erin)
  const updatePollRemote = async (msg: Msg, body: { optionIds: string[] } | { sluit: true }, optimistic: (p: NonNullable<Msg["poll"]>) => NonNullable<Msg["poll"]>) => {
    if (!active || !msg.poll) return;
    const threadId = active;
    setMessages((prev) => prev.map((m) => (m.id === msg.id && m.poll ? { ...m, poll: optimistic(m.poll) } : m)));
    const r = await fetch(`/api/inbox/${threadId}/poll`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: msg.id, ...body }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && d?.poll) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, poll: d.poll } : m)));
      return;
    }
    say(d?.error?.message ?? (r ? ib.datLukteNietOpnieuw : ib.geenVerbindingOpnieuw), true);
    void loadThread(threadId);
  };
  const votePoll = (msg: Msg, optionIds: string[]) => {
    if (me) void updatePollRemote(msg, { optionIds }, (p) => stem(p, me.userId, optionIds));
  };
  const closePoll = (msg: Msg) => void updatePollRemote(msg, { sluit: true }, (p) => sluitPeiling(p));
  // afspraak: optimistisch bijwerken, daarna de serverversie overnemen (AGENTS.md)
  const updateAfspraakRemote = async (msg: Msg, body: { antwoord: Antwoord | null } | { annuleer: true }) => {
    if (!active || !msg.afspraak || !me) return;
    const threadId = active;
    const nieuw = "annuleer" in body ? annuleerAfspraak(msg.afspraak) : zetAntwoord(msg.afspraak, me.userId, body.antwoord);
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, afspraak: nieuw } : m)));
    const r = await fetch(`/api/inbox/${threadId}/afspraak`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messageId: msg.id, ...body }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && d?.afspraak) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, afspraak: d.afspraak } : m)));
      return;
    }
    say(d?.error?.message ?? (r ? ib.datLukteNietOpnieuw : ib.geenVerbindingOpnieuw), true);
    void loadThread(threadId);
  };
  const dirNames: Record<string, string> = Object.fromEntries(Object.entries(dir).map(([id, u]) => [id, u.name]));

  const discard = (m: Msg) => {
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
    outbox.current.delete(m.id);
  };

  const react = async (msg: Msg, emoji: string) => {
    if (!active || !me) return;
    // voorbeeld (read-only demo): een reactie slaat niets op
    if (demoNotice) return say(demoNotice, true);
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
  };

  const del = async (msg: Msg) => {
    if (!active) return;
    // voorbeeld (read-only demo): niets verwijderen
    if (demoNotice) return say(demoNotice, true);
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, deleted: true } : m)));
    const r = await fetch(`/api/inbox/${active}/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: msg.id }),
    }).catch(() => null);
    if (!r?.ok) {
      say(ib.verwijderenMislukt, true);
      void loadThread(active);
    }
  };

  const hide = async (msg: Msg) => {
    if (!active) return;
    const threadId = active;
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    const r = await fetch(`/api/inbox/${threadId}/prefs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "hide-message", messageId: msg.id }),
    }).catch(() => null);
    if (!r?.ok) {
      say(ib.verwijderenMislukt, true);
      void loadThread(threadId);
      return;
    }
    say(ib.verborgen);
  };

  // spraakbericht uitschrijven: de server geeft het bijgewerkte bericht terug, dat nemen we over (AGENTS.md)
  const transcribe = async (msg: Msg): Promise<boolean> => {
    if (!active) return false;
    const r = await fetch(`/api/inbox/${active}/transcript`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: msg.id }),
    }).catch(() => null);
    const d = r?.ok ? ((await r.json().catch(() => null)) as { message?: Msg } | null) : null;
    const nieuw = d?.message;
    if (!nieuw) return false;
    setMessages((prev) => prev.map((m) => (m.id === nieuw.id ? { ...m, ...nieuw } : m)));
    return true;
  };

  const doForward = async (toThreadId: string) => {
    const lijst = forwarding;
    setForwarding(null);
    if (!lijst?.length || !active) return;
    let goed = 0;
    // één voor één, zodat de volgorde in het andere gesprek dezelfde blijft
    for (const msg of lijst) {
      const r = await fetch("/api/inbox/forward", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromThreadId: active, messageId: msg.id, toThreadId }),
      }).catch(() => null);
      if (r?.ok) goed++;
    }
    const to = threads.find((t) => t.id === toThreadId);
    const naam = to ? otherOf(to).name : ib.hetGesprek;
    if (goed === lijst.length) say(lijst.length === 1 ? vulIn(ib.doorgestuurdNaar, { naam }) : vulIn(ib.doorgestuurdMeerNaar, { aantal: goed, naam }));
    else say(ib.doorsturenMislukt, true);
  };

  // contactkaart: het gedeelde contact bewaren bij je eigen contacten
  const bewaarContact = async (userId: string) => {
    const r = await fetch("/api/contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }) }).catch(() => null);
    if (!r?.ok) {
      say(ib.contactOpslaanMislukt, true);
      return;
    }
    say(ib.contactOpgeslagen);
    void loadThreads();
  };

  // eenmalig bekijken: één keer ophalen (de server legt vast dat jij hem opende) en als blob tonen
  const openEenmalig = async (msg: Msg) => {
    if (!active || !msg.attachment) return;
    const r = await fetch(`/api/inbox/${active}/media/${msg.attachment.mediaId}?eenmalig=1`, { cache: "no-store" }).catch(() => null);
    if (!r?.ok) {
      say(r?.status === 410 ? ib.eenmaligAlBekeken : ib.eenmaligMislukt, true);
      void loadThread(active);
      return;
    }
    const url = URL.createObjectURL(await r.blob());
    setViewer({ src: url, filename: msg.attachment.filename });
    void loadThread(active);
  };

  // ── meerdere berichten selecteren
  const kiesBericht = (m: Msg) =>
    setSelectie((s) => {
      if (!s) return [m.id];
      const n = s.includes(m.id) ? s.filter((x) => x !== m.id) : [...s, m.id];
      return n.length ? n : null;
    });
  const gekozen = selectie ? messages.filter((m) => selectie.includes(m.id)) : [];
  const kopieerGekozen = () => {
    const tekst = gekozen.filter((m) => m.text).map((m) => m.text).join("\n\n");
    void navigator.clipboard?.writeText(tekst).then(
      () => say(vulIn(ib.gekopieerdMeer, { aantal: gekozen.filter((m) => m.text).length })),
      () => say(chat.bubble.copyFailed, true),
    );
    setSelectie(null);
  };
  const bewaarGekozen = async () => {
    if (!active) return;
    const threadId = active;
    setSelectie(null);
    for (const m of gekozen) if (!savedHere.includes(m.id)) await toggleSaved(threadId, m.id, true);
  };
  const verbergGekozen = async () => {
    if (!active || !gekozen.length || !window.confirm(vulIn(ib.verbergenMeerConfirm, { aantal: gekozen.length }))) return;
    const threadId = active;
    const weg = gekozen.map((m) => m.id);
    setSelectie(null);
    setMessages((prev) => prev.filter((m) => !weg.includes(m.id)));
    const r = await fetch(`/api/inbox/${threadId}/prefs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "hide-messages", messageIds: weg.slice(0, 100) }),
    }).catch(() => null);
    if (!r?.ok) {
      say(ib.verwijderenMislukt, true);
      void loadThread(threadId);
      return;
    }
    say(ib.verborgen);
  };
  const verwijderGekozenVoorIedereen = async () => {
    if (!gekozen.length || !window.confirm(vulIn(ib.verwijderenMeerConfirm, { aantal: gekozen.length }))) return;
    const lijst = gekozen;
    setSelectie(null);
    for (const m of lijst) await del(m);
  };

  const togglePin = async (msg: Msg) => {
    if (!active) return;
    const toPin = pinned?.id === msg.id ? null : msg.id;
    setPinned(toPin ? { id: msg.id, excerpt: msg.text || ib.bericht } : null);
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
  };

  const startThreadWith = async (userId: string, extra?: { contextKey?: string | undefined; subject?: string | undefined }): Promise<string | null> => {
    setPicker(null);
    // already talking: open that chat (this used to post another 👋 every time)
    const existing = threads.find((t) => t.kind === "direct" && t.participants.includes(userId));
    if (existing) {
      if (existing.archived) void doAction(existing.id, { action: "unarchive" });
      setTab("chats");
      setView("main");
      openThread(existing.id);
      return existing.id;
    }
    const r = await fetch("/api/inbox", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toUserId: userId, text: "👋", ...(extra?.contextKey ? { contextKey: extra.contextKey } : {}), ...(extra?.subject ? { subject: extra.subject } : {}) }),
    });
    if (r.ok) {
      const d = await r.json();
      await loadThreads();
      setTab("chats");
      openThread(d.threadId);
      return (d.threadId as string) ?? null;
    }
    const d = await r.json().catch(() => ({}));
    say(d?.error?.message ?? ib.gesprekStartenMislukt, true);
    return null;
  };

  // calling from someone's profile card: dial THAT person (startCall reads the chat that was open)
  const callUser = async (userId: string, mode: "audio" | "video") => {
    const threadId = await startThreadWith(userId);
    if (!threadId) return;
    const u = dir[userId];
    window.dispatchEvent(
      new CustomEvent("zf:call", { detail: { threadId, mode, peerName: u?.name ?? "", peerUserId: userId, peerRole: u?.role ?? "employer" } }),
    );
  };

  const startSupport = async () => {
    // Already talking to Support → just open that conversation (this used to post
    // "Hoi, ik heb een vraag." again on every click).
    setTab("chats");
    const existing = threads.find((t) => t.kind === "support");
    if (existing) {
      openThread(existing.id);
      return;
    }
    const r = await fetch("/api/inbox", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ support: true, text: ib.supportVraag }),
    });
    const d = await r.json();
    if (r.ok) {
      await loadThreads();
      openThread(d.threadId);
    }
  };

  // ?support=1 komt uit het hulpcentrum van de werker-app (components/app/HulpCentrum.tsx):
  // meteen het gesprek met Support, één keer, en daarna uit de adresbalk (herladen opent het niet opnieuw)
  // Ook ?met=<gebruiker> (de knop "Bericht" bij een kandidaat of in het beheer, met ?context= en ?onderwerp=) en ?klus=<klus>
  // (de werker bericht de opdrachtgever): lib/chat/berichten-adres.ts. Die knoppen stuurden vroeger een signaal naar het
  // chatvenster in de hoek, maar dat staat uit (hideDock): er gebeurde niets zichtbaars (17 nov 2026).
  // de knoppen van de supportbalk: de stand die de server teruggeeft, en het gesprek opnieuw (de systeemregel)
  const supportActie = async (actie: SupportBalkActie) => {
    const id = active;
    if (!id) return;
    const r = await fetch(`/api/inbox/${id}/support`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actie }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) {
      say(d?.error?.message ?? ib.datLukteNietOpnieuw, true);
      return;
    }
    if (activeRef.current !== id) return;
    setSupport(d.support ?? null);
    versieRef.current = null;
    void loadThread(id);
  };

  const startKlusThread = async (shiftId: string) => {
    setTab("chats");
    const r = await fetch("/api/inbox", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shiftId, text: ib.klusVraag }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      say(d?.error?.message ?? ib.gesprekStartenMislukt, true);
      return;
    }
    await loadThreads();
    openThread(d.threadId);
  };
  const uitAdresKlaar = useRef(false);
  const uitAdresRef = useRef<(q: URLSearchParams) => void>(() => undefined);
  useEffect(() => {
    uitAdresRef.current = (q) => {
      const met = q.get("met");
      const klus = q.get("klus");
      if (q.get("support") === "1") void startSupport();
      else if (met) void startThreadWith(met, { contextKey: q.get("context") ?? undefined, subject: q.get("onderwerp") ?? undefined });
      else if (klus) void startKlusThread(klus);
    };
  });
  useEffect(() => {
    if (!me || uitAdresKlaar.current) return;
    const adres = new URL(window.location.href);
    const q = new URLSearchParams(adres.search);
    if (!["support", "met", "klus"].some((k) => q.has(k))) return;
    uitAdresKlaar.current = true;
    for (const k of ["support", "met", "klus", "context", "onderwerp"]) adres.searchParams.delete(k);
    window.history.replaceState(window.history.state, "", `${adres.pathname}${adres.search}`);
    uitAdresRef.current(q);
  }, [me]);

  // The layout's ChatDock owns calls (ringing, the call screen); this only asks it to dial.
  const startCall = (mode: "audio" | "video" | "screen") => {
    if (!activeThread || activeThread.kind !== "direct") return;
    const o = otherOf(activeThread);
    window.dispatchEvent(
      new CustomEvent("zf:call", {
        detail: { threadId: activeThread.id, mode, peerName: o.name, peerUserId: o.userId, peerRole: o.role },
      }),
    );
  };

  // Een groepsgesprek starten of meedoen (callId = Deelnemen aan wat al loopt); ChatDock opent het scherm.
  const startGroepsgesprek = (mode: "audio" | "video", callId?: string) => {
    if (!activeThread || activeThread.kind !== "group") return;
    window.dispatchEvent(
      new CustomEvent("zf:groepsgesprek", {
        detail: { threadId: activeThread.id, mode, titel: otherOf(activeThread).name, ...(callId ? { callId } : {}) },
      }),
    );
  };

  const openSaved = (b: SavedMsg) => {
    pendingJump.current = { threadId: b.threadId, messageId: b.messageId };
    setTab("chats");
    if (active === b.threadId) {
      setPane("conversation");
      pendingJump.current = null;
      if (!jumpTo(b.messageId)) say(ib.verderTerug);
      return;
    }
    if (!threads.some((t) => t.id === b.threadId)) {
      pendingJump.current = null;
      say(ib.gesprekNietInLijst, true);
      return;
    }
    openThread(b.threadId);
  };

  const headerSub = (() => {
    if (!activeThread) return "";
    if (activeThread.kind === "group") return vulIn(ib.ledenAantal, { aantal: activeThread.participants.length });
    if (activeThread.kind === "support") return ib.supportSub;
    return [lastSeenLabel(presence[otherOf(activeThread).userId], undefined, chat.shared), activeThread.shiftTitle].filter(Boolean).join(" · ");
  })();
  const activeOther = activeThread ? otherOf(activeThread) : null;
  const savedHere = active ? (savedPerThread[active] ?? []) : [];

  const iconBtn = "grid h-9 w-9 flex-shrink-0 place-items-center rounded-full text-neutralx-500 hover:bg-paper-soft hover:text-ink";
  const rowBtn = "flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-ink hover:bg-paper-soft";
  const sectionHead = "px-4 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-neutralx-400";

  // De tabs van de chat: één balk onderaan de lijst, zoals bij WhatsApp, voor iedereen. In de werker-app (appTerug) staat de
  // onderbalk van de app op de telefoon niet op het chatscherm, dus is dit daar de enige balk onderin; de eerste knop gaat
  // terug naar Ontdekken. Binnen een geopend gesprek is er geen balk, net als bij WhatsApp.
  // vier of meer foto's achter elkaar: één album (lib/chat/album.ts); niet tijdens selecteren, en niet als iemand ze los wil zien
  const albumVan = new Map<string, Msg[]>();
  const albumVerborgen = new Set<string>();
  if (!selectie) {
    for (const [eerste, fotos] of zoekAlbums(messages)) {
      if (losseAlbums.has(eerste)) continue;
      albumVan.set(eerste, fotos);
      for (const f of fotos.slice(1)) albumVerborgen.add(f.id);
    }
  }
  const fotoAdres = (f: Msg) => `/api/inbox/${active ?? ""}/media/${encodeURIComponent(f.attachment?.mediaId ?? "")}`;

  const tabBalk = (
    <nav aria-label={ib.navLabel} className={`grid flex-shrink-0 border-t border-hair bg-white ${appTerug ? "grid-cols-5 md:grid-cols-4" : "grid-cols-4"}`}>
      {appTerug && (
        <Link href={appTerug.href} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-neutralx-500 hover:text-ink md:hidden">
          <span className="grid h-7 w-12 place-items-center rounded-full">
            <IconSearch className="h-5 w-5" />
          </span>
          {appTerug.label}
        </Link>
      )}
      {(
        [
          ["chats", IconChatBubble, ib.tabChats],
          ["updates", IconBell, ib.tabUpdates],
          ["calls", IconPhone, ib.tabCalls],
          ["tools", IconBriefcase, ib.tabTools],
          // de knop Instellingen is uit de balk (7 dec 2026, eigenaar: "bij chat moet die instellingen weg")
        ] as const
      ).map(([k, Ico, label]) => {
        const badge = k === "chats" ? threads.filter((t) => !t.archived && !t.muted && isOngelezen(t)).length : 0;
        return (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            aria-current={tab === k ? "page" : undefined}
            className={`relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${tab === k ? "text-brand-700" : "text-neutralx-500 hover:text-ink"}`}
          >
            <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${tab === k ? "bg-brand-50" : ""}`}><Ico className="h-5 w-5" /></span>
            {label}
            {badge > 0 && <span className="absolute right-[18%] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#1DA851] px-1 text-[9px] font-bold text-white" aria-label={vulIn(ib.badgeOngelezenChats, { aantal: badge })}>{badge}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    // One column with a fixed height: the push banner takes what it needs and
    // the chat gets the rest — so the composer never slides under the bottom
    // tab bar on a phone (the banner used to come on top of the chat height).
    <div className={`flex ${mobileHeight} min-h-[26rem] flex-col gap-3 ${desktopHeight}`}>
    <div className="flex-shrink-0 empty:hidden">
    </div>
    <div className="chat-surface relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-hair bg-white shadow-card md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      {/* ─── left pane ─── */}
      <div className={`${pane === "conversation" && activeThread ? "hidden md:flex" : "flex"} min-h-0 flex-col border-hair md:border-r`}>
        <div className="flex items-center gap-2 px-4 pb-2 pt-3">
          {tab === "tools" && toolsView === "saved" ? (
            <button type="button" onClick={() => setToolsView("main")} className="-ml-2 flex items-center gap-1 rounded-lg px-1 font-display text-lg font-bold text-ink hover:bg-paper-soft" aria-label={ib.terugNaarTools}>
              <IconBack className="h-5 w-5" /> {ib.bewaardeBerichten}
            </button>
          ) : (
            <>
              {/* je eigen profielfoto, dezelfde als op je profiel (7 dec 2026, eigenaar); zonder foto niets */}
              {me && !eigenFotoMist && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/profile/${me.userId}/avatar`} alt="" onError={() => setEigenFotoMist(true)} className="h-8 w-8 flex-shrink-0 rounded-full object-cover" />
              )}
              <h2 className="min-w-0 truncate font-display text-lg font-bold text-ink">{zakelijk && tab === "chats" && bedrijfsnaam ? bedrijfsnaam : tabTitle[tab]}</h2>
              {/* zakelijk: zoals WhatsApp Business, met een herkenbaar label */}
              {zakelijk && <span className="flex-shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">{ib.zakelijkBadge}</span>}
            </>
          )}
          <div className="ml-auto flex items-center gap-1">
            {zakelijk && (
              <button type="button" onClick={() => setZakelijkOpen(true)} className={iconBtn} aria-label={ib.zakelijkeTools} title={ib.zakelijkeTools}>
                <span aria-hidden className="text-lg leading-none">
                  💼
                </span>
              </button>
            )}
            <button type="button" onClick={() => setPicker("chat")} className={iconBtn} aria-label={ib.nieuwGesprek} title={ib.nieuwGesprek}>
              <IconPencil className="h-5 w-5" />
            </button>
          </div>
        </div>

        {tab === "chats" && (
          <div className="flex-shrink-0 px-3 pb-2">
            <label className="flex items-center gap-2 rounded-full bg-paper-soft px-3 py-2 focus-within:ring-2 focus-within:ring-brand-400">
              <IconSearch className="h-4 w-4 flex-shrink-0 text-neutralx-400" />
              <input
                type="text"
                inputMode="search"
                value={listQuery}
                onChange={(e) => setListQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setListQuery("")}
                placeholder={ib.zoekPlaceholder}
                aria-label={ib.zoekLabel}
                className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-neutralx-400 md:text-sm"
              />
              {listQuery && (
                <button type="button" onClick={() => setListQuery("")} className="grid h-5 w-5 place-items-center rounded-full text-neutralx-400 hover:text-ink" aria-label={ib.zoekWissen}>
                  <IconClose className="h-3.5 w-3.5" />
                </button>
              )}
            </label>
            {!q && view === "main" && (
              <div className="-mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none]">
                {[
                  ["all", ib.filterAlle],
                  ["unread", unreadChats ? vulIn(ib.filterOngelezenMetAantal, { aantal: unreadChats }) : ib.filterOngelezen],
                  ["fav", ib.filterFavorieten],
                  ...(heeftGroepen || filter === "groups" ? [["groups", ib.filterGroepen]] : []),
                  ...chatPrefs.lists.map((l) => [`list:${l}`, l]),
                ].map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k!)}
                    aria-pressed={filter === k}
                    className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${filter === k ? "bg-brand-500 text-white" : "bg-paper-soft text-neutralx-600 hover:bg-black/[0.06]"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-hair">
          {tab === "chats" && (
            <>
              {!q && view !== "main" && (
                <button
                  type="button"
                  onClick={() => {
                    if (view === "locked") {
                      pinRef.current = null;
                      void loadThreads();
                    }
                    setView("main");
                  }}
                  className="flex w-full items-center gap-2 border-b border-hair px-4 py-2.5 text-left text-sm font-semibold text-ink hover:bg-paper-soft"
                >
                  <IconBack className="h-4 w-4" /> {view === "archived" ? ib.gearchiveerd : ib.vergrendeldeChats}
                </button>
              )}
              {!q && view === "main" && (
                <>
                  {/* 21 nov (eigenaar: "haal bij chat weg mijn status, niet relevant"): geen statusrij zoals in WhatsApp meer
                      boven de gesprekken (components/chat/StatusRij.tsx blijft bestaan, maar staat nergens meer) */}
                  {chatPrefs.lockedCount > 0 && (
                    <button type="button" onClick={() => setPinAsk({ mode: "unlock" })} className={rowBtn}>
                      <span className="w-10 text-center" aria-hidden>🔒</span>{ib.vergrendeldeChats} <span className="ml-auto text-xs text-neutralx-400">{chatPrefs.lockedCount}</span>
                    </button>
                  )}
                  {archivedCount > 0 && (
                    <button type="button" onClick={() => setView("archived")} className={rowBtn}>
                      <span className="w-10 text-center" aria-hidden>🗄</span>{ib.gearchiveerd} <span className="ml-auto text-xs text-neutralx-400">{archivedCount}</span>
                    </button>
                  )}
                </>
              )}
              {listed.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm text-neutralx-500">{emptyText}</p>
                  {threads.length === 0 && !q && (
                    <div className="mt-4 flex flex-col items-center gap-2">
                      <button type="button" onClick={() => setPicker("chat")} className="btn-primary px-4 py-2 text-sm">
                        {ib.beginGesprek}
                      </button>
                      <button type="button" onClick={() => void startSupport()} className="text-sm font-semibold text-brand-600 hover:underline">
                        {ib.chatSupport}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <ul className="[&>li:last-child_.zf-row-line]:border-transparent">
                  {listed.map((t) => {
                    const o = otherOf(t);
                    const pres = presence[o.userId];
                    const unread = isOngelezen(t);
                    return (
                      <li key={t.id}>
                        <SwipeRow archived={Boolean(t.archived)} onArchive={() => void doAction(t.id, { action: t.archived ? "unarchive" : "archive" })} onMore={() => setMenuFor(t.id)}>
                        <div className="group relative">
                        <button
                          type="button"
                          onClick={() => openThread(t.id)}
                          aria-current={active === t.id ? "true" : undefined}
                          className={`flex w-full items-center gap-3 pl-4 text-left ${active === t.id ? "bg-brand-50" : "hover:bg-paper-soft"}`}
                        >
                          <Avatar userId={o.userId} name={o.name} role={o.role} avatars={avatars} size={44} support={o.support} online={t.kind === "direct" ? pres?.online ?? false : undefined} />
                          <span className="zf-row-line min-w-0 flex-1 border-b border-hair py-3 pr-4">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="truncate text-[15px] font-semibold text-ink md:text-sm">{o.name}</span>
                              <span className={`flex-shrink-0 text-[11px] ${unread && !t.muted ? "font-semibold text-[#1DA851]" : "text-neutralx-500"}`}>{t.lastMessage ? listTime(t.lastMessage.at, undefined, chat.shared) : ""}</span>
                            </span>
                            <span className="mt-0.5 flex items-center justify-between gap-2">
                              <span className={`truncate text-[13px] md:text-xs ${unread ? "font-medium text-neutralx-600" : "text-neutralx-500"}`}>
                                {drafts[t.id] && t.id !== active ? (
                                  <>
                                    <span className="font-semibold text-[#1DA851]">{ib.concept}</span>
                                    {drafts[t.id]}
                                  </>
                                ) : t.lastMessage ? (
                                  <>
                                    {/* je eigen laatste bericht: de vinkjes, zoals WhatsApp (lib/chat/leesstatus.ts) */}
                                    {t.lastMessage.from === me?.userId && t.lastStatus && <RijVinkjes status={t.lastStatus} />}
                                    {(t.lastMessage.from === me?.userId ? ib.jijVoorvoegsel : "") + t.lastMessage.text}
                                  </>
                                ) : (
                                  t.shiftTitle ?? "—"
                                )}
                              </span>
                              <span className="flex flex-shrink-0 items-center gap-1">
                                {q && t.archived && <span className="rounded bg-paper-soft px-1 text-[10px] text-neutralx-500">{ib.archiefLabel}</span>}
                                {t.vastgezet != null && (
                                  <span role="img" aria-label={ib.vastgezet} title={ib.vastgezet} className="text-neutralx-400">
                                    <IconPin className="h-3.5 w-3.5" />
                                  </span>
                                )}
                                {t.favorite && <span className="text-[11px] text-amber-500" aria-label={ib.favoriet}>★</span>}
                                {t.muted && <span className="text-[11px]" title={ib.gedemptTitel} aria-label={ib.gedempt}>🔕</span>}
                                {unread && (
                                  <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold text-white ${t.muted ? "bg-neutralx-400" : "bg-[#1DA851]"}`} aria-label={t.unread > 0 ? vulIn(ib.ongelezenAantal, { aantal: t.unread }) : ib.gemarkeerdOngelezen}>
                                    {t.unread > 0 ? t.unread : ""}
                                  </span>
                                )}
                              </span>
                            </span>
                            {zakelijk && (t.lists?.length ?? 0) > 0 && (
                              <span className="mt-1 flex flex-wrap gap-1">
                                {(t.lists ?? []).slice(0, 3).map((l) => (
                                  <span key={l} className={`rounded-full px-1.5 py-px text-[10px] font-medium ${labelKlasse(l, ib.zakelijkeLabels)}`}>
                                    {l}
                                  </span>
                                ))}
                              </span>
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMenuFor(t.id)}
                          // onzichtbaar tot je de rij aanwijst, maar wel met Tab bereikbaar (display:none kan geen focus krijgen); op de
                          // telefoon niet aantikbaar (daar lang drukken of vegen), behalve met het toetsenbord
                          className="pointer-events-none absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white text-neutralx-500 opacity-0 shadow-sm hover:text-ink focus-visible:pointer-events-auto focus-visible:opacity-100 md:pointer-events-auto md:group-hover:opacity-100"
                          aria-label={vulIn(ib.meerOptiesVoor, { naam: o.name })}
                        >
                          <IconChevronDown className="h-4 w-4" />
                        </button>
                        </div>
                        </SwipeRow>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {tab === "tools" && toolsView === "saved" && (
            <ul className="divide-y divide-hair">
              {saved === null && <p className="px-5 py-10 text-center text-sm text-neutralx-400">{ib.laden}</p>}
              {saved?.length === 0 && (
                <p className="px-6 py-12 text-center text-sm text-neutralx-500">
                  {ib.nietsBewaardVoor}<strong>{ib.nietsBewaardKeuze}</strong>{ib.nietsBewaardNa}
                </p>
              )}
              {saved?.map((b) => {
                const t = threads.find((x) => x.id === b.threadId);
                const fromName = b.from === me?.userId ? ib.jij : (dir[b.from]?.name ?? "…");
                return (
                  <li key={b.threadId + b.messageId} className="flex items-start gap-3 px-4 py-3 hover:bg-paper-soft">
                    <Avatar userId={b.from} name={fromName} role={dir[b.from]?.role ?? "employer"} avatars={avatars} size={36} />
                    <button type="button" onClick={() => openSaved(b)} className="min-w-0 flex-1 text-left">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink">
                          {fromName}
                          {t ? <span className="font-normal text-neutralx-500"> · {otherOf(t).name}</span> : null}
                        </span>
                        <span className="flex-shrink-0 text-[11px] text-neutralx-500">{listTime(b.at, undefined, chat.shared)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-3 block text-[13px] text-neutralx-600">{b.excerpt || ib.bericht}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleSaved(b.threadId, b.messageId, false)}
                      className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full text-amber-500 hover:bg-black/5"
                      aria-label={ib.nietMeerBewaren}
                      title={ib.nietMeerBewaren}
                    >
                      ★
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === "tools" && toolsView === "main" && (
            <>
              <p className={sectionHead}>{ib.toolsKop}</p>
              <button type="button" onClick={() => setShowBrain(true)} className={rowBtn}>
                <span className="w-8 text-center text-lg" aria-hidden>✨</span>
                <span>
                  {ib.assistent}
                  <span className="block text-xs text-neutralx-500">{ib.assistentUitleg}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setToolsView("saved");
                  void loadSaved();
                }}
                className={rowBtn}
              >
                <span className="grid w-8 place-items-center text-amber-500" aria-hidden><IconStar className="h-5 w-5" /></span>
                <span className="flex-1">
                  {ib.bewaardeBerichten}
                  <span className="block text-xs text-neutralx-500">{ib.bewaardeUitleg}</span>
                </span>
                {saved && saved.length > 0 && <span className="text-xs text-neutralx-400">{saved.length}</span>}
              </button>
              <button type="button" onClick={() => setShowSettings(true)} className={rowBtn}>
                <span className="w-8 text-center text-lg" aria-hidden>⚡</span>
                <span>
                  {ib.snelleAntwoorden}
                  <span className="block text-xs text-neutralx-500">{ib.snelleAntwoordenUitleg}</span>
                </span>
              </button>
              <button type="button" onClick={() => setRondzendOpen(true)} className={rowBtn}>
                <span className="w-8 text-center text-lg" aria-hidden>📣</span>
                <span>
                  {ib.rondzenden}
                  <span className="block text-xs text-neutralx-500">{ib.rondzendenKort}</span>
                </span>
              </button>
              <button type="button" onClick={() => void startSupport()} className={rowBtn}>
                <span className="w-8 text-center text-lg" aria-hidden>🛟</span>
                <span>
                  {ib.chatSupport}
                  <span className="block text-xs text-neutralx-500">{ib.supportUitleg}</span>
                </span>
              </button>

              <p className={`${sectionHead} border-t border-hair`}>{ib.contacten}</p>
              {contacts.length === 0 ? (
                <p className="px-5 py-6 text-center text-sm text-neutralx-400">{ib.geenContacten}</p>
              ) : (
                <ul>
                  {contacts.map((c) => {
                    const u = dir[c.userId];
                    return (
                      <li key={c.userId}>
                        <button type="button" onClick={() => startThreadWith(c.userId)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-paper-soft">
                          <Avatar userId={c.userId} name={u?.name ?? "…"} role={u?.role ?? "employer"} avatars={avatars} size={40} online={presence[c.userId]?.online ?? false} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink">{c.favourite ? "★ " : ""}{u?.name ?? ib.onbekend}</span>
                            <span className="block truncate text-xs text-neutralx-500">{c.label || u?.meta || ""}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className={`${sectionHead} flex items-center border-t border-hair`}>
                {ib.communities}
                <button type="button" onClick={() => setShowCommunityCreate(true)} className="ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold normal-case tracking-normal text-brand-600 hover:bg-paper-soft">
                  {ib.nieuweCommunity}
                </button>
              </div>
              {communities.length === 0 ? (
                <p className="px-5 py-6 text-center text-sm text-neutralx-400">{ib.geenCommunities}</p>
              ) : (
                <ul>
                  {communities.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => { if (c.threadId) { setTab("chats"); openThread(c.threadId); void loadThreads(); } }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-paper-soft">
                        <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-brand-500 text-sm font-bold text-white">{c.name.slice(0, 2).toUpperCase()}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{c.name}</span>
                          <span className="block truncate text-xs text-neutralx-500">{vulIn(ib.ledenAantal, { aantal: c.memberCount })} · {c.myRole === "owner" ? ib.rolEigenaar : c.myRole === "admin" ? chat.modals.beheerder : chat.modals.lid}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {tab === "updates" && (
            <ul className="divide-y divide-hair">
              {updates === null && <p className="px-5 py-10 text-center text-sm text-neutralx-400">{ib.laden}</p>}
              {updates?.length === 0 && <p className="px-5 py-10 text-center text-sm text-neutralx-400">{ib.geenUpdates}</p>}
              {updates?.map((u) => (
                <li key={u.id}>
                  <a href={u.href} className="flex gap-3 px-4 py-3 hover:bg-paper-soft">
                    <span className={`mt-0.5 grid h-10 w-10 flex-shrink-0 place-items-center rounded-full text-lg ${u.urgent ? "bg-warn/20" : "bg-brand-50"}`} aria-hidden>
                      {{ chat: "💬", shift: "📋", offer: "🤝", action: "⚡", verification: "🛡", info: "ℹ️" }[u.kind] ?? "ℹ️"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink">{u.title}</span>
                        <span className="flex-shrink-0 text-[11px] text-neutralx-500">{listTime(u.at, undefined, chat.shared)}</span>
                      </span>
                      <span className="line-clamp-2 text-xs text-neutralx-500">{u.body}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}

          {tab === "calls" && (
            <ul className="divide-y divide-hair">
              {calls === null && <p className="px-5 py-10 text-center text-sm text-neutralx-400">{ib.laden}</p>}
              {calls?.length === 0 && <p className="px-5 py-10 text-center text-sm text-neutralx-400">{ib.geenOproepen}</p>}
              {calls?.map((c, i) => {
                const u = dir[c.peerUserId];
                const missed = c.status === "missed" || c.status === "declined";
                const ring = (mode: "audio" | "video") =>
                  window.dispatchEvent(
                    new CustomEvent("zf:call", { detail: { threadId: c.threadId, mode, peerName: u?.name ?? "", peerUserId: c.peerUserId, peerRole: u?.role ?? "employer" } }),
                  );
                return (
                  <li key={c.threadId + c.at + i} className="flex items-center gap-3 px-4 py-2.5">
                    <Avatar userId={c.peerUserId} name={u?.name ?? "…"} role={u?.role ?? "employer"} avatars={avatars} size={40} />
                    <button type="button" onClick={() => { setTab("chats"); openThread(c.threadId); }} className="min-w-0 flex-1 text-left">
                      <span className={`block truncate text-sm font-semibold ${missed && !c.outgoing ? "text-crit" : "text-ink"}`}>{u?.name ?? ib.onbekend}</span>
                      <span className="block text-xs text-neutralx-500">
                        <span aria-hidden className={missed && !c.outgoing ? "text-crit" : "text-[#1DA851]"}>{c.outgoing ? "↗" : "↙"}</span>{" "}
                        {missed ? (c.outgoing ? ib.nietOpgenomen : ib.gemist) : c.durationSec ? `${Math.floor(c.durationSec / 60)}:${String(c.durationSec % 60).padStart(2, "0")}` : ib.beeindigd} · {dayLabel(c.at, undefined, chat.shared)} {fmtTime(c.at, chat.shared)}
                      </span>
                    </button>
                    <button type="button" onClick={() => ring(c.mode === "video" ? "video" : "audio")} className="grid h-10 w-10 place-items-center rounded-full text-brand-600 hover:bg-paper-soft" aria-label={vulIn(ib.terugbellen, { naam: u?.name ?? ib.contact })}>
                      {c.mode === "video" ? <IconVideo className="h-5 w-5" /> : <IconPhone className="h-5 w-5" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === "settings" && (
            <ChatSettingsPanel
              me={{ name: me?.name ?? "", userId: me?.userId }}
              blocked={chatPrefs.blocked}
              names={Object.fromEntries(Object.entries(dir).map(([id, u]) => [id, u.name]))}
              hasPin={chatPrefs.hasPin}
              employer={Boolean(me && dir[me.userId]?.role === "employer")}
              onUnblock={(uid) => void deblokkeer(uid)}
              onSetPin={() => setPinAsk({ mode: "set" })}
              onSupport={() => void startSupport()}
              onChanged={() => void loadThreads()}
            />
          )}
        </div>

        {/* de balk onderin, zoals bij WhatsApp (zie tabBalk) */}
        {tabBalk}
      </div>

      {/* ─── conversation ─── */}
      {!activeThread || !activeOther ? (
        <div className="hidden place-items-center bg-paper-soft/40 md:grid">
          <div className="max-w-xs text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600" aria-hidden><IconChatBubble className="h-7 w-7" /></span>
            <p className="mt-3 font-display text-base font-bold text-ink">{ib.kiesGesprek}</p>
            <p className="mt-1 text-sm text-neutralx-500">{ib.kiesGesprekUitleg}</p>
            <button type="button" onClick={() => setPicker("chat")} className="btn-primary mt-4 px-4 py-2 text-sm">{ib.nieuwGesprek}</button>
          </div>
        </div>
      ) : (
        <div
          className={`${pane === "list" ? "hidden md:flex" : "flex"} relative min-h-0 flex-col`}
          onDragOver={(e) => {
            if (!Array.from(e.dataTransfer.types).includes("Files")) return;
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
          }}
          onDrop={(e) => {
            if (!e.dataTransfer.files.length) return;
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files[0];
            if (f) setDropped(f);
          }}
        >
          {dragOver && (
            <div className="pointer-events-none absolute inset-2 z-[6] grid place-items-center rounded-2xl border-2 border-dashed border-brand-500 bg-white/85 text-sm font-semibold text-brand-700">
              {ib.loslaten}
            </div>
          )}
          <div className="flex items-center gap-1 border-b border-hair px-2 py-2 sm:gap-2 sm:px-3">
            <button
              type="button"
              onClick={() => {
                // phone: the conversation closes, so it stops reading new messages while you're in the list
                setPane("list");
                setActive(null);
              }}
              className={`${iconBtn} md:hidden`}
              aria-label={ib.terugNaarGesprekken}
            >
              <IconBack className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeThread.kind === "direct") setCardUser(activeOther.userId);
                else if (activeThread.kind === "group" && activeThread.communityId) setManageCommunity(activeThread.communityId);
              }}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-0.5 text-left hover:bg-paper-soft"
              title={activeThread.kind === "direct" ? ib.profielBekijken : activeThread.kind === "group" ? ib.communityBeheren : undefined}
            >
              <Avatar userId={activeOther.userId} name={activeOther.name} role={activeOther.role} avatars={avatars} size={38} support={activeOther.support} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink">{activeOther.name}</span>
                <span className={`block truncate text-xs ${typing ? "font-medium text-[#1DA851]" : "text-neutralx-500"}`}>{typing ? ib.aanHetTypen : headerSub}</span>
              </span>
            </button>
            <div className="flex flex-shrink-0 items-center">
              {activeThread.kind === "direct" && (
                <>
                  <button type="button" onClick={() => startCall("video")} className={iconBtn} aria-label={ib.videobellen} title={ib.videobellen}><IconVideo className="h-5 w-5" /></button>
                  <button type="button" onClick={() => startCall("audio")} className={iconBtn} aria-label={ib.bellen} title={ib.bellen}><IconPhone className="h-5 w-5" /></button>
                  {/* the header only renders after the threads load in the browser, so no hydration mismatch */}
                  {canShareScreen() && (
                    <button type="button" onClick={() => startCall("screen")} className={`${iconBtn} hidden sm:grid`} aria-label={ib.schermDelen} title={ib.schermDelen}><IconScreenShare className="h-5 w-5" /></button>
                  )}
                </>
              )}
              {activeThread.kind === "group" && (
                <>
                  <button type="button" onClick={() => startGroepsgesprek("video")} className={iconBtn} aria-label={ib.groepVideobellen} title={ib.groepVideobellen}><IconVideo className="h-5 w-5" /></button>
                  <button type="button" onClick={() => startGroepsgesprek("audio")} className={iconBtn} aria-label={ib.groepBellen} title={ib.groepBellen}><IconPhone className="h-5 w-5" /></button>
                </>
              )}
              {activeThread.kind === "group" && activeThread.communityId && (
                <button type="button" onClick={() => setManageCommunity(activeThread.communityId!)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-600 hover:bg-paper-soft">
                  {ib.beheer}
                </button>
              )}
              <button type="button" onClick={search.openSearch} className={iconBtn} aria-label={ib.zoekInGesprek} title={ib.zoekInGesprek}>
                <IconSearch className="h-5 w-5" />
              </button>
              <button type="button" onClick={() => setMenuFor(activeThread.id)} className={iconBtn} aria-label={ib.meerOpties} title={ib.meerOpties}>
                <IconDots className="h-5 w-5" />
              </button>
            </div>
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
          {activeThread.kind === "support" && support && (
            <SupportBalk support={support} beheer={Boolean(me?.isAdmin) && activeThread.participants[0] !== me?.userId} onActie={supportActie} />
          )}
          {groepBalk && (
            <div className="flex items-center gap-2 border-b border-hair bg-brand-50 px-3 py-2 text-sm">
              {groepBalk.mode === "video" ? <IconVideo className="h-4 w-4 flex-shrink-0 text-brand-600" /> : <IconPhone className="h-4 w-4 flex-shrink-0 text-brand-600" />}
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{vulIn(ib.groepBezig, { aantal: groepBalk.aantal })}</span>
              {groepBalk.aantal >= GROEP_BEL_MAX ? (
                <span className="flex-shrink-0 text-xs text-neutralx-500">{ib.groepVol}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => startGroepsgesprek(groepBalk.mode, groepBalk.callId)}
                  className="flex-shrink-0 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  {ib.groepDeelnemen}
                </button>
              )}
            </div>
          )}
          {pinned && (
            <ChatPinnedBanner
              excerpt={pinned.excerpt}
              onJump={() => jumpTo(pinned.id)}
              onUnpin={() => {
                setPinned(null);
                if (active) void fetch(`/api/inbox/${active}/pin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messageId: null }) });
              }}
            />
          )}

          <div className="relative min-h-0 flex-1">
            <div
              ref={scrollRef}
              onScroll={sticky.onScroll}
              className={`zf-chat-wall absolute inset-0 overflow-y-auto overscroll-contain px-3 py-3 sm:px-6 ${look.font === "s" ? "text-[14px]" : look.font === "l" ? "text-[19px]" : "text-[16px]"}`}
              data-wall={look.wallpaper}
              style={
                look.wallpaper === "plain"
                  ? { background: "#FFFFFF" }
                  : look.wallpaper === "mint"
                    ? { background: "#E4F8EF" }
                    : look.wallpaper === "dark"
                      ? { background: "#14161A" }
                      : { background: "#EFEAE2", backgroundImage: "radial-gradient(rgba(12,14,18,0.04) 1px, transparent 1px)", backgroundSize: "20px 20px" }
              }
            >
              <div ref={contentRef} className="mx-auto max-w-3xl space-y-1">
                <AfstandProvider mijnLive={mijnLivePlek(messages, me?.userId)} nodig={Boolean(me && messages.some((x) => x.kind === "location" && x.location && x.from !== me.userId))}>
                {messages.map((m, i) => {
                  // een foto die in een album staat: alleen een anker, het album zelf staat bij de eerste foto
                  if (albumVerborgen.has(m.id)) return <span key={m.id} id={`ip-msg-${m.id}`} hidden />;
                  const album = albumVan.get(m.id);
                  const mine = Boolean(me && m.from === me.userId);
                  const prev = messages[i - 1];
                  const showDay = !prev || amsterdamDayKey(prev.at) !== amsterdamDayKey(m.at);
                  const showSender = activeThread.kind === "group" || activeThread.kind === "support";
                  const next = messages[i + 1];
                  const lastOfRun = !next || next.from !== m.from || next.kind === "system";
                  // a new speaker gets a little more room, like WhatsApp
                  const firstOfRun = !prev || prev.from !== m.from || prev.kind === "system" || showDay;
                  const highlighted = search.activeId === m.id || flashId === m.id;
                  return (
                    <div key={m.id} id={`ip-msg-${m.id}`} className={`${firstOfRun && i > 0 ? "pt-1.5" : ""} rounded-xl transition-shadow ${highlighted ? "ring-2 ring-brand-400/70" : ""}`}>
                      {showDay && (
                        <div className="my-2 flex justify-center">
                          <span className="rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-neutralx-600 shadow-sm">{dayLabel(m.at, undefined, chat.shared)}</span>
                        </div>
                      )}
                      {(sticky.dividerId === m.id || Boolean(album?.some((f) => f.id === sticky.dividerId))) && (
                        <div className="my-2 flex items-center gap-2" role="separator">
                          <span className="h-px flex-1 bg-black/10" />
                          <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-neutralx-600 shadow-sm">
                            {unreadAtOpen === 1 ? ib.ongelezenEen : vulIn(ib.ongelezenMeer, { aantal: unreadAtOpen })}
                          </span>
                          <span className="h-px flex-1 bg-black/10" />
                        </div>
                      )}
                      {album ? (
                        <AlbumBlok
                          fotos={album}
                          mine={mine}
                          threadId={activeThread.id}
                          onOpen={(index) => {
                            const reeks = album.map((f) => ({ src: fotoAdres(f), filename: f.attachment?.filename ?? chat.bubble.photoName }));
                            const eerste = reeks[index] ?? reeks[0];
                            if (eerste) setViewer({ ...eerste, reeks, start: index });
                          }}
                          onLos={() => setLosseAlbums((oud) => new Set(oud).add(m.id))}
                        />
                      ) : (
                      <MessageBubble
                        m={m}
                        mine={mine}
                        threadId={activeThread.id}
                        {...(!mine && dir[m.from]?.name ? { senderName: dir[m.from]!.name } : {})}
                        {...(!mine && dir[m.from]?.role ? { senderRole: dir[m.from]!.role } : {})}
                        showSender={showSender}
                        showAvatar={!mine && lastOfRun}
                        avatars={avatars}
                        onReply={(r) => {
                          setEditing(null);
                          setReplyTo(r);
                        }}
                        onAvatarClick={(id) => {
                          // de assistent van de supportchat heeft geen profiel
                          if (id !== SUPPORT_AI_ID) setCardUser(id);
                        }}
                        onReact={react}
                        onDelete={del}
                        onHide={hide}
                        onTranscribe={transcribe}
                        selecting={Boolean(selectie)}
                        selected={Boolean(selectie?.includes(m.id))}
                        onSelect={kiesBericht}
                        onInfo={(i) => setInfoVan(i.id)}
                        onOpenEenmalig={(e) => void openEenmalig(e)}
                        onStartChat={(uid) => void startThreadWith(uid)}
                        onSaveContact={(uid) => void bewaarContact(uid)}
                        onAfspraakAntwoord={(am, ant) => void updateAfspraakRemote(am, { antwoord: ant })}
                        onAfspraakAnnuleer={(am) => void updateAfspraakRemote(am, { annuleer: true })}
                        onStopLive={(lm) => void stopLive(lm)}
                        onEdit={(e) => {
                          setReplyTo(null);
                          setEditing(e);
                        }}
                        onForward={(f) => setForwarding([f])}
                        onPin={togglePin}
                        onRetry={retry}
                        onDiscard={discard}
                        onJumpTo={(id) => {
                          if (!jumpTo(id)) say(ib.verderTerugDat);
                        }}
                        onOpenImage={(src, filename) => setViewer({ src, filename })}
                        onNotice={say}
                        onStar={(s) => void toggleSaved(activeThread.id, s.id, !savedHere.includes(s.id))}
                        onHerinner={setHerinnerVoor}
                        starred={savedHere.includes(m.id)}
                        {...(vertalingen[m.id] ? { vertaling: vertalingen[m.id] } : {})}
                        onPollVote={votePoll}
                        onPollClose={closePoll}
                        {...(m.kind === "poll" || m.kind === "afspraak" || m.mentions?.length ? { names: dirNames } : {})}
                        {...(me ? { myUserId: me.userId } : {})}
                        {...(pinned ? { pinnedId: pinned.id } : {})}
                      />
                      )}
                    </div>
                  );
                })}
                </AfstandProvider>
                {typing && (
                  <div className="flex justify-start pt-1">
                    <div className="rounded-2xl rounded-tl-none bg-white px-3 py-2.5 shadow-sm" aria-label={ib.aanHetTypen}>
                      <span className="flex gap-1">
                        <Dot /><Dot d="0.15s" /><Dot d="0.3s" />
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {!sticky.atBottom && messages.length > 0 && (
              <button
                type="button"
                onClick={() => sticky.toBottom()}
                className="absolute bottom-3 right-3 z-[3] grid h-10 w-10 place-items-center rounded-full bg-white text-neutralx-600 shadow-lift ring-1 ring-black/5 hover:text-ink"
                aria-label={sticky.newCount ? vulIn(ib.naarNieuwsteMeerdere, { aantal: sticky.newCount }) : ib.naarNieuwste}
                title={ib.naarNieuwste}
              >
                <IconChevronDown className="h-5 w-5" />
                {sticky.newCount > 0 && (
                  <span className="absolute -right-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#1DA851] px-1 text-[11px] font-bold text-white">{sticky.newCount}</span>
                )}
              </button>
            )}
          </div>

          {activeThread.kind === "direct" && chatPrefs.blocked.includes(activeOther.userId) ? (
            <div className="flex items-center justify-center gap-3 border-t border-hair px-4 py-3 text-sm text-neutralx-600">
              {vulIn(ib.geblokkeerdVoor, { naam: activeOther.name })}
              <button type="button" onClick={() => void doAction(activeThread.id, { action: "unblock" })} className="font-semibold text-brand-600 underline">
                {ib.deblokkeer}
              </button>
            </div>
          ) : selectie ? (
            <SelectieBalk
              aantal={gekozen.length}
              kanKopieren={gekozen.some((m) => m.text)}
              kanDoorsturen={gekozen.some((m) => FORWARDABLE.includes(m.kind))}
              kanVoorIedereen={gekozen.length > 0 && gekozen.every((m) => canDeleteForAll(m, me?.userId))}
              onKopieer={kopieerGekozen}
              onBewaar={() => void bewaarGekozen()}
              onDoorsturen={() => {
                setForwarding(gekozen.filter((m) => FORWARDABLE.includes(m.kind)));
                setSelectie(null);
              }}
              onVoorMij={() => void verbergGekozen()}
              onVoorIedereen={() => void verwijderGekozenVoorIedereen()}
              onStop={() => setSelectie(null)}
            />
          ) : demoNotice ? (
          <div className="border-t border-hair bg-paper-soft px-4 py-3 text-center text-sm text-neutralx-500" role="note">
            {demoNotice}
          </div>
          ) : (
          <>
          <GeplandBalk gepland={gepland} onAnnuleer={(id) => void annuleerGepland(id)} />
          <Composer
            key={activeThread.id}
            onPlan={plan}
            zakelijk={zakelijk}
            threadId={activeThread.id}
            quickReplies={quickReplies}
            replyTo={replyTo}
            onClearReply={() => setReplyTo(null)}
            editing={editing}
            onCancelEdit={() => setEditing(null)}
            onSend={send}
            onTyping={pingTyping}
            contactKandidaten={rondzendKandidaten(contacts, threads, me?.userId ?? "", (id) => dir[id]?.name)}
            members={
              activeThread.kind === "group"
                ? activeThread.participants.filter((id) => id !== me?.userId).map((id) => ({ userId: id, name: dir[id]?.name ?? "" })).filter((l) => l.name)
                : []
            }
            lastIncoming={[...messages].reverse().find((m) => m.from !== me?.userId && m.text)?.text ?? ""}
            {...(replyTo ? { replyName: replyTo.from === me?.userId ? ib.jezelf : (dir[replyTo.from]?.name ?? (activeThread.kind === "support" ? ib.support : activeOther.name)) } : {})}
            onEditLast={() => {
              const last = [...messages].reverse().find((m) => canEdit(m, me?.userId));
              if (last) {
                setReplyTo(null);
                setEditing(last);
              }
            }}
            droppedFile={dropped}
            onDropHandled={clearDropped}
            // gedeeld vanuit een andere app: de tekst in het typveld, de volgende foto zodra de vorige weg is
            gedeeldeTekst={deelTekst}
            onPreviewDone={() => {
              const volgende = deelWachtrij.current.shift();
              if (volgende) setDropped(volgende);
            }}
          />
          </>
          )}
        </div>
      )}

      {notice && (
        <div className="pointer-events-none absolute inset-x-0 bottom-20 z-[5] flex justify-center px-4">
          <p role={notice.error ? "alert" : "status"} className={`pointer-events-auto rounded-full px-4 py-2 text-sm font-medium shadow-lift ${notice.error ? "bg-crit text-white" : "bg-[#1F2C34] text-white"}`}>
            {notice.text}
          </p>
        </div>
      )}

      {/* ─── overlays ─── */}
      {infoVan && activeThread && <BerichtInfo threadId={activeThread.id} messageId={infoVan} onClose={() => setInfoVan(null)} />}
      {mediaOpen && activeThread && (
        <MediaOverzicht
          threadId={activeThread.id}
          messages={messages}
          onClose={() => setMediaOpen(false)}
          onOpenImage={(src, filename) => setViewer({ src, filename })}
          onJump={(id) => {
            setMediaOpen(false);
            if (!jumpTo(id)) say(ib.verderTerugDat);
          }}
        />
      )}
      {menuThread && (
        <ThreadMenuSheet
          name={otherOf(menuThread).name}
          flags={menuThread}
          direct={menuThread.kind === "direct"}
          blocked={chatPrefs.blocked.includes(otherOf(menuThread).userId)}
          lists={zakelijk ? labelsMetVoorstellen(chatPrefs.lists, ib.zakelijkeLabels) : chatPrefs.lists}
          onAction={(a) => void doAction(menuThread.id, a)}
          onClose={() => setMenuFor(null)}
        />
      )}
      {pinAsk && (
        <PinModal
          mode={pinAsk.mode}
          onClose={() => setPinAsk(null)}
          onDone={async (pin) => {
            const r = await fetch("/api/inbox/pin", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: pinAsk.mode === "set" ? "set" : "check", pin }),
            });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) return d?.error?.message ?? ib.datLukteNiet;
            if (pinAsk.mode === "unlock" && !d.ok) return ib.onjuistePincode;
            pinRef.current = pin;
            const then = pinAsk.then;
            const unlocking = pinAsk.mode === "unlock";
            setPinAsk(null);
            setChatPrefs((c) => ({ ...c, hasPin: true }));
            if (unlocking) setView("locked");
            then?.();
            await loadThreads();
            return null;
          }}
        />
      )}
      {forwarding && (
        <Portal>
          <ForwardPicker
            // alleen je eigen gesprekken, en niet naar iemand die je blokkeerde (de server weigert dat ook: 423)
            items={threads
              .filter((t) => t.id !== active && !(t.kind === "direct" && chatPrefs.blocked.includes(otherOf(t).userId)))
              .map((t) => ({ id: t.id, label: otherOf(t).name }))}
            onPick={doForward}
            onClose={() => setForwarding(null)}
          />
        </Portal>
      )}
      {herinnerVoor && (
        <Portal>
          <HerinnerKiezer onKies={(k) => void zetHerinnering(herinnerVoor, k)} onClose={() => setHerinnerVoor(null)} />
        </Portal>
      )}
      {deling && (
        <Portal>
          <ForwardPicker
            title={chat.zoek.delenTitel}
            leeg={chat.zoek.delenLeeg}
            items={threads
              .filter((t) => !(t.kind === "direct" && chatPrefs.blocked.includes(otherOf(t).userId)))
              .map((t) => ({ id: t.id, label: otherOf(t).name }))}
            onPick={kiesDeling}
            onClose={() => {
              setDeling(null);
              void wisDeling();
            }}
          />
        </Portal>
      )}
      {viewer && (
        <ImageViewer
          src={viewer.src}
          filename={viewer.filename}
          reeks={viewer.reeks}
          start={viewer.start}
          onClose={() => {
            if (viewer.src.startsWith("blob:")) URL.revokeObjectURL(viewer.src); // een eenmalige foto is daarna weg
            setViewer(null);
          }}
        />
      )}
      {cardUser && (
        <UserCard
          userId={cardUser}
          onClose={() => setCardUser(null)}
          onMessage={(uid) => { setCardUser(null); void startThreadWith(uid); }}
          onCall={(uid, mode) => {
            setCardUser(null);
            void callUser(uid, mode);
          }}
        />
      )}
      {picker === "chat" && <PeoplePicker title={ib.nieuwGesprek} cta="Bericht" onClose={() => setPicker(null)} onPick={startThreadWith} />}
      {rondzendOpen && (
        <RondzendModal
          kandidaten={rondzendKandidaten(contacts, threads, me?.userId ?? "", (id) => dir[id]?.name)}
          onClose={() => setRondzendOpen(false)}
          onKlaar={(melding) => {
            say(melding);
            void loadThreads();
          }}
        />
      )}
      {showCommunityCreate && (
        <CommunityCreateModal
          onClose={() => setShowCommunityCreate(false)}
          onCreated={(_id, threadId) => {
            setShowCommunityCreate(false);
            void loadCommunities();
            void loadThreads();
            if (threadId) { setTab("chats"); openThread(threadId); }
          }}
        />
      )}
      {manageCommunity && (
        <CommunityManageModal
          communityId={manageCommunity}
          onClose={() => setManageCommunity(null)}
          onChanged={() => { void loadCommunities(); void loadThreads(); if (active) void loadThread(active); }}
          onLeft={() => {
            setActive(null);
            setPane("list");
          }}
        />
      )}
      {showBrain && (
        <Portal>
          <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setShowBrain(false)}>
            <div className="h-[90vh] w-full overflow-hidden rounded-t-2xl shadow-lift sm:h-[80vh] sm:max-w-lg sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
              <BrainChat onClose={() => setShowBrain(false)} />
            </div>
          </div>
        </Portal>
      )}
      {zakelijkOpen && (
        <ZakelijkPaneel
          bedrijfsnaam={bedrijfsnaam}
          gesprekken={threads}
          lijsten={chatPrefs.lists}
          onInstellingen={() => {
            setZakelijkOpen(false);
            setShowSettings(true);
          }}
          {...(me
            ? {
                onZoZienWerkers: () => {
                  setZakelijkOpen(false);
                  setCardUser(me.userId);
                },
              }
            : {})}
          onFilter={(l) => {
            setZakelijkOpen(false);
            setTab("chats");
            setView("main");
            setFilter(`list:${l}`);
          }}
          onSluit={() => setZakelijkOpen(false)}
        />
      )}
      {showSettings && (
        <ChatSettingsModal
          onClose={() => { setShowSettings(false); if (active) void loadThread(active); }}
          blocked={chatPrefs.blocked}
          names={dirNames}
          onUnblock={(uid) => void deblokkeer(uid)}
        />
      )}
    </div>
    </div>
  );
}

function Dot({ d = "0s" }: { d?: string }) {
  return <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neutralx-400" style={{ animationDelay: d }} />;
}

/** De vinkjes bij je eigen laatste bericht in de lijst (lib/chat/leesstatus.ts): ✓ verstuurd, ✓✓ afgeleverd, blauw ✓✓ gelezen. */
function RijVinkjes({ status }: { status: BerichtStatus }) {
  const t = useChatTeksten().bubble;
  return (
    <span
      role="img"
      aria-label={status === "gelezen" ? t.statusRead : status === "afgeleverd" ? t.statusDelivered : t.statusSent}
      className={`mr-1 ${status === "gelezen" ? "text-[#0369A1] [.app-scope[data-theme=dark]_&]:text-[#53BDEB]" : "text-neutralx-400"}`}
    >
      {status === "verzonden" ? "✓" : "✓✓"}
    </span>
  );
}

/** Jouw lopende live-deling in dit gesprek (de nieuwste), voor de afstand bij een locatie van een ander (components/chat/AfstandContext.tsx). */
function mijnLivePlek(berichten: readonly { from: string; kind?: string | undefined; location?: Plek | undefined }[], mijnId: string | undefined): { lat: number; lng: number } | null {
  if (!mijnId) return null;
  for (let i = berichten.length - 1; i >= 0; i--) {
    const b = berichten[i];
    if (b && b.from === mijnId && b.kind === "location" && b.location?.live && isLiveActief(b.location.live)) return { lat: b.location.lat, lng: b.location.lng };
  }
  return null;
}
