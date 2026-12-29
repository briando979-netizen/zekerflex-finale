"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type TouchEvent } from "react";
import { canDeleteForAll, canEdit, emojiOnlyCount, fmtBytes, fmtDuration, fmtTime, linkParts, type Msg } from "./shared";
import { Avatar } from "./Avatar";
import { IconReply, IconSmiley, IconDots, IconCopy, IconForward, IconPin, IconStar, IconPencil, IconTrash, IconMic, IconPlay, IconPause, IconBell } from "./icons";
import { RondeVideo } from "./RondeVideo";
import { golfHoogtes, golfPositie, vasteGolf } from "@/lib/chat/spraak";
import { schoonTranscript } from "@/lib/asr/verzonnen";
import { ActionList, MessageSheet, ReactionRow, type ActionItem } from "./MessageActions";
import { PollCard } from "./PollCard";
import { AfspraakCard } from "./AfspraakCard";
import { AfstandRegel, LocatieKaartje } from "./LocatieAfstand";
import { LiveLocatieKaart } from "./LiveLocatieKaart";
import { appleKaartLink } from "@/lib/geo/apple-link";
import { inNederland } from "@/lib/kaart/voorbeeld";
import { isSticker, stickerSrc } from "@/lib/messaging/stickers";
import type { Antwoord } from "@/lib/messaging/afspraak";
import { isProgramma, isVideoType } from "@/lib/messaging/bijlage";
import { vermeldingDelen } from "@/lib/messaging/vermelding";
import { inkorten } from "@/lib/chat/lange-tekst";
import { useChatTeksten } from "./ChatTekstenContext";
import { vulIn } from "@/lib/i18n/vul-in";

/** Lang drukken (telefoon) opent het actiepaneel na zoveel ms. */
const LONG_PRESS_MS = 450;
/** Zo ver naar rechts vegen = beantwoorden. */
const SWIPE_REPLY_PX = 56;

export function Ticks({ m }: { m: Msg }) {
  const t = useChatTeksten().bubble;
  if (m.failed) return <span className="font-bold text-crit" aria-label={t.statusNotSent}>!</span>;
  if (m.pending) return <span aria-label={t.statusSending}>🕓</span>;
  // gelezen = blauw: op de lichtgroene bubbel donkerblauw (5,3:1; #53BDEB haalde 1,9:1), in donker het WhatsApp-blauw;
  // afgeleverd = twee grijze, verstuurd = één (lib/chat/leesstatus.ts)
  return (
    <span
      className={m.readByOthers ? "text-[#0369A1] [.app-scope[data-theme=dark]_&]:text-[#53BDEB]" : ""}
      aria-label={m.readByOthers ? t.statusRead : m.afgeleverd ? t.statusDelivered : t.statusSent}
    >
      {m.readByOthers || m.afgeleverd ? "✓✓" : "✓"}
    </span>
  );
}

const RATES = [1, 1.5, 2] as const;

/**
 * Een spraakbericht zoals WhatsApp (15 nov 2026): afspeelknop, de geluidsgolf (tikken of slepen om te spoelen), de foto met een
 * microfoontje (groen = nog niet beluisterd, blauw = beluisterd) en tijdens het afspelen de snelheid. Er speelt er altijd één
 * tegelijk, en als hij klaar is speelt het volgende spraakbericht in het gesprek vanzelf door. De golf komt uit het bericht;
 * oude berichten (zonder golf) krijgen een vaste vorm (lib/chat/spraak.ts).
 */
function VoiceNote({
  id,
  src,
  durationSec,
  golf,
  transcript,
  onTranscribe,
  mine,
  afzender,
  beluisterd,
  onAfgespeeld,
}: {
  id: string;
  src: string;
  durationSec?: number;
  golf?: number[] | undefined;
  transcript?: string | undefined;
  onTranscribe?: (() => Promise<boolean>) | undefined;
  mine: boolean;
  afzender: { userId: string; name: string; role: string; avatars: Record<string, string> };
  /** van mij: de ander heeft hem afgespeeld; van een ander: ik heb hem afgespeeld */
  beluisterd: boolean;
  /** een spraakbericht van een ander voor het eerst afgespeeld (de afzender krijgt de blauwe microfoon) */
  onAfgespeeld?: (() => void) | undefined;
}) {
  const t = useChatTeksten().bubble;
  // uitschrijven (zoals WhatsApp): op verzoek, met onze eigen Whisper; de tekst komt in het bericht
  const [schrijft, setSchrijft] = useState<"bezig" | "mislukt" | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(durationSec ?? 0);
  const [rate, setRate] = useState<(typeof RATES)[number]>(1);
  const rateRef = useRef<(typeof RATES)[number]>(1);
  const gemeld = useRef(beluisterd);
  const [lokaalBeluisterd, setLokaalBeluisterd] = useState(false);
  const staafjes = useMemo(() => (golf && golf.length ? golf : vasteGolf(id)), [golf, id]);
  const hoogtes = useMemo(() => golfHoogtes(staafjes), [staafjes]);
  const isBeluisterd = beluisterd || lokaalBeluisterd;

  const start = () => {
    const a = audioRef.current;
    if (!a) return;
    a.playbackRate = rateRef.current;
    void a
      .play()
      .then(() => {
        setPlaying(true);
        // één tegelijk: de andere spraakberichten stoppen
        window.dispatchEvent(new CustomEvent("zf:spraak-speelt", { detail: id }));
        if (!mine) setLokaalBeluisterd(true);
        if (!mine && !gemeld.current) {
          gemeld.current = true;
          onAfgespeeld?.();
        }
      })
      .catch(() => setPlaying(false));
  };
  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) start();
    else {
      a.pause();
      setPlaying(false);
    }
  };
  // het volgende bericht in het gesprek, als dat ook een spraakbericht is, speelt vanzelf door (zoals WhatsApp)
  const volgende = () => {
    const bericht = rootRef.current?.closest('[id^="ip-msg-"]');
    const v = bericht?.nextElementSibling?.querySelector<HTMLElement>("[data-spraak-id]");
    const vid = v?.dataset.spraakId;
    if (vid) window.dispatchEvent(new CustomEvent("zf:spraak-speel", { detail: vid }));
  };

  useEffect(() => {
    const elders = (e: Event) => {
      if ((e as CustomEvent<string>).detail === id) return;
      if (audioRef.current && !audioRef.current.paused) audioRef.current.pause();
      setPlaying(false);
    };
    const speel = (e: Event) => {
      if ((e as CustomEvent<string>).detail === id) start();
    };
    window.addEventListener("zf:spraak-speelt", elders);
    window.addEventListener("zf:spraak-speel", speel);
    return () => {
      window.removeEventListener("zf:spraak-speelt", elders);
      window.removeEventListener("zf:spraak-speel", speel);
    };
    // start leest alleen refs en de vaste id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const seek = (fraction: number) => {
    const a = audioRef.current;
    if (!a || !dur) return;
    a.currentTime = Math.max(0, Math.min(dur, fraction * dur));
    setPos(a.currentTime);
  };
  const sleep = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    seek(golfPositie(e.clientX, r.left, r.width));
  };
  const deel = dur ? Math.min(1, pos / dur) : 0;
  // groen = nog niet beluisterd (zoals WhatsApp), blauw = beluisterd; bij mijn eigen bericht grijs tot de ander hem afspeelde
  const kleur = isBeluisterd ? "bg-sky-500" : mine ? "bg-neutralx-400" : "bg-[#00a884]";
  const heeftFoto = Boolean(afzender.avatars[afzender.userId]);

  return (
    <div ref={rootRef} data-spraak-id={id} className="min-w-[14.5rem] max-w-[20rem]">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full text-neutralx-600 hover:bg-black/5"
          aria-label={playing ? t.pause : t.play}
        >
          {playing ? <IconPause className="h-6 w-6" /> : <IconPlay className="h-6 w-6" />}
        </button>
        <div className="min-w-0 flex-1">
          <div
            className="relative flex h-8 cursor-pointer touch-none items-center justify-between gap-[1.5px] text-neutralx-600"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              sleep(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons) sleep(e);
            }}
            role="slider"
            aria-label={t.voicePosition}
            aria-valuemin={0}
            aria-valuemax={Math.round(dur)}
            aria-valuenow={Math.round(pos)}
            aria-valuetext={fmtDuration(pos)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") seek((pos + 5) / (dur || 1));
              if (e.key === "ArrowLeft") seek((pos - 5) / (dur || 1));
            }}
          >
            {staafjes.map((_, i) => (
              <span
                key={i}
                aria-hidden
                // de staafjes volgen de tekstkleur (text-neutralx-600 heeft een regel voor de donkere modus); nog te spelen = doorzichtiger
                className={`min-w-[1.5px] max-w-[3px] flex-1 rounded-full ${(i + 0.5) / staafjes.length <= deel ? (isBeluisterd ? "bg-sky-500" : "bg-current") : "bg-current opacity-35"}`}
                style={{ height: `${Math.round((hoogtes[i] ?? 0.14) * 100)}%` }}
              />
            ))}
            <span
              aria-hidden
              className={`pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${kleur}`}
              style={{ left: `${deel * 100}%` }}
            />
          </div>
          <span className="block text-[11px] text-neutralx-500">{playing || pos > 0 ? fmtDuration(pos) : dur ? fmtDuration(dur) : t.voiceLabel}</span>
        </div>
        {playing ? (
          <button
            type="button"
            onClick={() => {
              const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length]!;
              setRate(next);
              rateRef.current = next;
              if (audioRef.current) audioRef.current.playbackRate = next;
            }}
            className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full bg-black/[0.08] text-xs font-semibold text-neutralx-700"
            aria-label={vulIn(t.playbackRate, { snelheid: rate })}
          >
            {rate}×
          </button>
        ) : (
          // de foto van wie het insprak, met het microfoontje: groen = nog niet beluisterd, blauw = beluisterd
          <span className="relative flex-shrink-0">
            {heeftFoto ? (
              <Avatar userId={afzender.userId} name={afzender.name} role={afzender.role} avatars={afzender.avatars} size={44} />
            ) : (
              <span className="grid h-11 w-11 place-items-center rounded-full bg-black/[0.08] text-neutralx-500">
                <IconMic className="h-5 w-5" />
              </span>
            )}
            <span
              role="img"
              aria-label={isBeluisterd ? t.beluisterd : t.nietBeluisterd}
              className={`absolute -bottom-0.5 -left-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white text-white ${isBeluisterd ? "bg-sky-500" : mine ? "bg-neutralx-400" : "bg-[#00a884]"}`}
            >
              <IconMic className="h-3 w-3" />
            </span>
          </span>
        )}
        <audio
          ref={audioRef}
          src={src}
          preload="none"
          onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDur(d);
          }}
          onEnded={() => {
            setPlaying(false);
            setPos(0);
            volgende();
          }}
        />
      </div>
      {transcript !== undefined ? (
        // een verzonnen tekst ("hey, hey, hey, …" bij stilte) tonen we niet, ook niet als hij al bewaard is (lib/asr/verzonnen.ts)
        <p className="mt-1.5 whitespace-pre-wrap break-words text-[0.85em] italic text-neutralx-600">{schoonTranscript(transcript, durationSec) || t.geenSpraak}</p>
      ) : onTranscribe ? (
        <button
          type="button"
          disabled={schrijft === "bezig"}
          onClick={async () => {
            setSchrijft("bezig");
            setSchrijft((await onTranscribe()) ? null : "mislukt");
          }}
          className="mt-1 text-[11px] font-semibold text-brand-600 underline-offset-2 hover:underline disabled:opacity-60"
        >
          {schrijft === "bezig" ? t.uitschrijvenBezig : schrijft === "mislukt" ? t.uitschrijvenMislukt : t.uitschrijven}
        </button>
      ) : null}
    </div>
  );
}

/** Een lang bericht ingekort, met "Lees meer" (zoals WhatsApp); waar hij knipt staat in lib/chat/lange-tekst.ts. */
/** De dichtstbijzijnde ouder die zelf scrolt (de berichtenlijst); die knipt een openklappend menu af. */
function scrollOuder(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === "auto" || o === "scroll") return p;
  }
  return null;
}

function IngekorteTekst({ text, mine, namen, leesMeer }: { text: string; mine: boolean; namen: readonly string[]; leesMeer: string }) {
  const [open, setOpen] = useState(false);
  const deel = inkorten(text);
  if (!deel.ingekort || open) return <RichText text={text} mine={mine} namen={namen} />;
  return (
    <>
      <RichText text={deel.kort} mine={mine} namen={namen} />
      {"… "}
      <button
        type="button"
        onClick={(e) => {
          // niet ook de bubbel aantikken (selecteren, menu)
          e.stopPropagation();
          setOpen(true);
        }}
        className="font-semibold text-[#027EB5] [.app-scope[data-theme=dark]_&]:text-[#53BDEB]"
      >
        {leesMeer}
      </button>
    </>
  );
}

/** Tekst met aanklikbare links. */
function RichText({ text, mine, namen = [] }: { text: string; mine: boolean; namen?: readonly string[] }) {
  return (
    <>
      {linkParts(text).map((p, i) =>
        p.link ? (
          <a
            key={i}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={`break-all underline underline-offset-2 ${mine ? "text-[#0369A1]" : "text-[#027EB5]"} [.app-scope[data-theme=dark]_&]:text-[#53BDEB]`}
          >
            {p.text}
          </a>
        ) : namen.length ? (
          // @vermeldingen gekleurd, zoals in WhatsApp (lib/messaging/vermelding.ts)
          <span key={i}>
            {vermeldingDelen(p.text, namen).map((d, j) =>
              d.vermelding ? (
                <span key={j} className="font-semibold text-[#027EB5] [.app-scope[data-theme=dark]_&]:text-[#53BDEB]">
                  {d.tekst}
                </span>
              ) : (
                <span key={j}>{d.tekst}</span>
              ),
            )}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export function MessageBubble({
  m,
  mine,
  threadId,
  senderName,
  senderRole,
  showSender,
  showAvatar,
  avatars,
  onReply,
  onAvatarClick,
  onReact,
  onDelete,
  onHide,
  onTranscribe,
  selecting = false,
  selected = false,
  onSelect,
  onInfo,
  onOpenEenmalig,
  onStartChat,
  onSaveContact,
  onAfspraakAntwoord,
  onAfspraakAnnuleer,
  onStopLive,
  onEdit,
  onForward,
  onPin,
  myUserId,
  pinnedId,
  onRetry,
  onDiscard,
  onJumpTo,
  onOpenImage,
  onNotice,
  onStar,
  onHerinner,
  starred,
  onPollVote,
  onPollClose,
  names,
  vertaling,
}: {
  m: Msg;
  mine: boolean;
  threadId: string;
  senderName?: string;
  senderRole?: string;
  showSender?: boolean;
  /** render the sender's photo in the gutter (incoming messages) */
  showAvatar?: boolean;
  avatars?: Record<string, string>;
  onReply?: (m: Msg) => void;
  onAvatarClick?: (userId: string) => void;
  onReact?: (m: Msg, emoji: string) => void;
  onDelete?: (m: Msg) => void;
  /** "Verwijderen voor mij": alleen uit je eigen weergave, de ander houdt het */
  onHide?: (m: Msg) => void;
  /** spraakbericht uitschrijven; true = gelukt */
  onTranscribe?: (m: Msg) => Promise<boolean>;
  /** meerdere berichten selecteren (zoals WhatsApp): de modus staat aan, dit bericht is gekozen, aan/uit zetten */
  selecting?: boolean;
  selected?: boolean;
  onSelect?: (m: Msg) => void;
  /** berichtinfo van je eigen bericht: wie het gelezen heeft */
  onInfo?: (m: Msg) => void;
  /** een foto die je maar één keer kunt bekijken, openen */
  onOpenEenmalig?: (m: Msg) => void;
  /** contactkaart: een gesprek beginnen of bewaren */
  onStartChat?: (userId: string) => void;
  onSaveContact?: (userId: string) => void;
  /** afspraak: antwoorden (null = intrekken) of afzeggen (alleen de maker) */
  onAfspraakAntwoord?: (m: Msg, antwoord: Antwoord | null) => void;
  onAfspraakAnnuleer?: (m: Msg) => void;
  /** live locatie: de afzender stopt met delen */
  onStopLive?: (m: Msg) => void;
  /** your own text message, within 15 minutes (lib/chat/tijdvensters.ts): back into the composer to rewrite */
  onEdit?: (m: Msg) => void;
  onForward?: (m: Msg) => void;
  onPin?: (m: Msg) => void;
  myUserId?: string;
  pinnedId?: string;
  /** versturen mislukte: opnieuw proberen / weggooien */
  onRetry?: (m: Msg) => void;
  onDiscard?: (m: Msg) => void;
  /** tik op een geciteerd bericht: spring ernaartoe */
  onJumpTo?: (messageId: string) => void;
  /** foto groot bekijken in de app (zonder: opent in een nieuw tabblad) */
  onOpenImage?: (src: string, filename: string) => void;
  /** korte melding onderin ("Gekopieerd") */
  onNotice?: (text: string) => void;
  /** bericht bewaren met een ster */
  onStar?: (m: Msg) => void;
  /** "Herinner me hieraan": de chat vraagt wanneer (InboxPage, HerinnerKiezer) */
  onHerinner?: ((m: Msg) => void) | undefined;
  starred?: boolean;
  /** peiling: je hele keuze ([] = intrekken) */
  onPollVote?: (m: Msg, optionIds: string[]) => void;
  /** peiling sluiten (alleen de maker) */
  onPollClose?: (m: Msg) => void;
  /** userId → naam, voor wie op een peiling stemde */
  names?: Record<string, string>;
  /** het bericht van een ander in de taal van de lezer (25 dec 2026, components/chat/useVertalingen.ts) */
  vertaling?: string | undefined;
}) {
  const [pick, setPick] = useState<null | "up" | "down">(null);
  // een vertaald bericht: toch het origineel tonen
  const [toonOrigineel, setToonOrigineel] = useState(false);
  const tekst = vertaling && !toonOrigineel ? vertaling : m.text;
  const pickOpen = pick !== null;
  const [menu, setMenu] = useState<null | "up" | "down">(null);
  const [sheet, setSheet] = useState(false);
  // een video die deze browser niet kan afspelen (bijv. HEVC uit een iPhone in Chrome): dan alleen de downloadkaart
  const [videoKapot, setVideoKapot] = useState(false);
  // een rond videobericht (lib/chat/videobericht.ts): een rondje zonder ballon, zoals een sticker
  const rond = m.kind === "file" && Boolean(m.attachment?.rond) && isVideoType(m.attachment?.mimeType ?? "") && !videoKapot;
  const [dx, setDx] = useState(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> | null; horizontal: boolean | null } | null>(null);
  const longPressAt = useRef(0);
  // zonder bestands-id geen adres (paginacheck 15 nov: /api/inbox/<id>/media/ gaf 14× een 404 vanuit de beheerchat)
  const mediaUrl = m.attachment?.mediaId ? `/api/inbox/${threadId}/media/${encodeURIComponent(m.attachment.mediaId)}` : null;
  const chat = useChatTeksten();
  const t = chat.bubble;

  if (m.deleted) {
    return (
      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <div className="my-1 rounded-2xl bg-black/[0.04] px-3 py-2 text-[0.8em] italic text-neutralx-400">{t.deleted}</div>
      </div>
    );
  }

  if (m.kind === "system") {
    return (
      <p className="mx-auto my-2 w-fit max-w-[80%] rounded-lg bg-white/80 px-3 py-1 text-center text-[11px] text-neutralx-500 shadow-sm">
        {m.text}
      </p>
    );
  }

  if (m.kind === "call") {
    const missed = m.call?.status === "missed" || m.call?.status === "declined";
    const label =
      m.call?.status === "missed"
        ? t.callMissed
        : m.call?.status === "declined"
          ? t.callDeclined
          : `${m.call?.mode === "video" ? t.callVideo : m.call?.mode === "screen" ? t.callScreen : t.callVoice} · ${m.call?.durationSec ? fmtDuration(m.call.durationSec) : "0:00"}`;
    const icon = m.call?.mode === "video" ? "📹" : m.call?.mode === "screen" ? "🖥️" : "📞";
    return (
      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <div className={`my-1 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs shadow-sm ${missed && !mine ? "text-crit" : "text-neutralx-600"}`}>
          <span aria-hidden>{icon}</span>
          {label}
          <span className="text-neutralx-400">{fmtTime(m.at, chat.shared)}</span>
        </div>
      </div>
    );
  }

  const genoemd = (m.mentions ?? []).map((id) => names?.[id] ?? "").filter(Boolean);
  const myReaction = myUserId ? (Object.entries(m.reactions ?? {}).find(([, u]) => u.includes(myUserId))?.[0] ?? null) : null;
  const preview = m.text || (m.kind === "image" ? t.previewPhoto : m.kind === "voice" ? t.previewVoice : m.kind === "file" ? `📎 ${m.attachment?.filename ?? t.previewFileFallback}` : m.kind === "location" ? (m.location?.live ? t.previewLiveLocation : t.previewLocation) : m.kind === "sticker" ? t.previewSticker : "");

  const items: ActionItem[] = m.failed
    ? [
        ...(onRetry ? [{ key: "retry", label: t.retrySend, icon: "↻", run: () => onRetry(m) }] : []),
        ...(onDiscard ? [{ key: "discard", label: t.discard, icon: <IconTrash className="h-4 w-4" />, danger: true, run: () => onDiscard(m) }] : []),
      ]
    : [
        ...(onReply && !m.pending ? [{ key: "reply", label: t.reply, icon: <IconReply className="h-4 w-4" />, run: () => onReply(m) }] : []),
        ...(onSelect && !selecting && !m.pending ? [{ key: "select", label: t.select, icon: "☑", run: () => onSelect(m) }] : []),
        ...(mine && onInfo && !m.pending ? [{ key: "info", label: t.info, icon: "ⓘ", run: () => onInfo(m) }] : []),
        ...(m.text
          ? [
              {
                key: "copy",
                label: t.copy,
                icon: <IconCopy className="h-4 w-4" />,
                run: () => {
                  void navigator.clipboard?.writeText(m.text).then(
                    () => onNotice?.(t.copied),
                    () => onNotice?.(t.copyFailed),
                  );
                },
              },
            ]
          : []),
        ...(onForward && !m.pending && m.kind !== "poll" && !m.eenmalig ? [{ key: "fwd", label: t.forward, icon: <IconForward className="h-4 w-4" />, run: () => onForward(m) }] : []),
        ...(onPin && !m.pending
          ? [{ key: "pin", label: pinnedId === m.id ? t.unpin : t.pin, icon: <IconPin className="h-4 w-4" />, run: () => onPin(m) }]
          : []),
        ...(onStar && !m.pending && !m.eenmalig
          ? [{ key: "star", label: starred ? t.unstar : t.star, icon: <IconStar className="h-4 w-4" />, run: () => onStar(m) }]
          : []),
        // "Herinner me hieraan", zoals bij WhatsApp (lib/messaging/herinnering.ts)
        ...(onHerinner && !m.pending && !m.failed
          ? [{ key: "herinner", label: t.herinner, icon: <IconBell className="h-4 w-4" />, run: () => onHerinner(m) }]
          : []),
        ...(mine && onEdit && canEdit(m, myUserId) ? [{ key: "edit", label: t.edit, icon: <IconPencil className="h-4 w-4" />, run: () => onEdit(m) }] : []),
        ...(onHide && !m.pending
          ? [
              {
                key: "hide",
                label: t.deleteForMe,
                icon: <IconTrash className="h-4 w-4" />,
                danger: true,
                run: () => {
                  if (window.confirm(t.hideConfirm)) onHide(m);
                },
              },
            ]
          : []),
        ...(mine && onDelete && canDeleteForAll(m, myUserId)
          ? [
              {
                key: "del",
                label: t.deleteForAll,
                icon: <IconTrash className="h-4 w-4" />,
                danger: true,
                run: () => {
                  if (window.confirm(t.deleteConfirm)) onDelete(m);
                },
              },
            ]
          : []),
      ];

  // een menu klapt open naar de kant met de meeste ruimte binnen de berichtenlijst (de dichtstbijzijnde ouder die scrolt),
  // niet binnen het hele scherm: in de werkgeversapp staat de chat laag op de pagina, en een menu naar boven werd daar
  // bovenaan door de lijst afgeknipt (29 dec 2026, eigenaar; "Herinner me" maakte het menu een regel langer)
  const direction = (): "up" | "down" => {
    const rij = rowRef.current;
    if (!rij) return "up";
    const r = rij.getBoundingClientRect();
    const lijst = scrollOuder(rij)?.getBoundingClientRect();
    const ruimteBoven = r.top - (lijst ? Math.max(lijst.top, 0) : 0);
    const ruimteOnder = (lijst ? Math.min(lijst.bottom, window.innerHeight) : window.innerHeight) - r.bottom;
    return ruimteOnder > ruimteBoven ? "down" : "up";
  };
  const openMenu = () => {
    setPick(null);
    setMenu(direction());
  };
  const touchDevice = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
  // het actiepaneel staat in een portal: React stuurt die aanrakingen toch langs deze rij, die negeren we
  const fromRow = (target: EventTarget) => Boolean(rowRef.current?.contains(target as Node));

  const onTouchStart = (e: TouchEvent) => {
    if (selecting) return; // selecteren: een tik kiest, geen lang drukken of vegen
    const t = e.touches[0];
    if (!t || !fromRow(e.target)) return;
    touch.current = {
      x: t.clientX,
      y: t.clientY,
      horizontal: null,
      timer: setTimeout(() => {
        longPressAt.current = Date.now();
        navigator.vibrate?.(10);
        setSheet(true);
      }, LONG_PRESS_MS),
    };
  };
  const onTouchMove = (e: TouchEvent) => {
    const s = touch.current;
    const t = e.touches[0];
    if (!s || !t) return;
    const mx = t.clientX - s.x;
    const my = t.clientY - s.y;
    if (Math.abs(mx) > 8 || Math.abs(my) > 8) {
      if (s.timer) clearTimeout(s.timer);
      s.timer = null;
      if (s.horizontal === null) s.horizontal = Math.abs(mx) > Math.abs(my);
    }
    if (s.horizontal && onReply && !m.pending && !m.failed) setDx(Math.max(0, Math.min(80, mx)));
  };
  const onTouchEnd = () => {
    const s = touch.current;
    if (s?.timer) clearTimeout(s.timer);
    if (dx >= SWIPE_REPLY_PX && onReply) {
      navigator.vibrate?.(10);
      onReply(m);
    }
    setDx(0);
    touch.current = null;
  };

  const big = m.kind === "text" && !m.replyTo && !m.forwarded ? emojiOnlyCount(m.text) : 0;
  // ruimte achter de laatste regel tekst voor tijd + vinkjes (zoals WhatsApp), zodat de bubbel compact blijft
  const metaPx = 34 + (mine ? 16 : 0) + (m.editedAt ? 42 : 0) + (m.auto ? 64 : 0) + (starred ? 14 : 0);
  const textOnly = m.kind === "text" && !big;

  const meta = (
    <span className="flex items-center justify-end gap-1 whitespace-nowrap text-[10px] leading-none text-neutralx-500">
      {starred && (
        <span role="img" aria-label={t.starred} className="text-amber-500">
          ★
        </span>
      )}
      {m.auto && <span className="italic">{t.auto}</span>}
      {m.editedAt ? (
        // edited: the time of the edit, the original send time on hover
        <span title={vulIn(t.sentAt, { tijd: fmtTime(m.at, chat.shared) })}>
          <span className="italic">{t.edited}</span> {fmtTime(m.editedAt, chat.shared)}
        </span>
      ) : (
        fmtTime(m.at, chat.shared)
      )}
      {mine && <Ticks m={m} />}
    </span>
  );

  const hoverBar = selecting ? null : (
    <div
      className={`mb-1 items-center gap-0.5 self-center ${pickOpen || menu ? "flex" : "hidden [@media(hover:hover)]:group-hover:flex [@media(hover:hover)]:group-focus-within:flex"}`}
    >
      {onReact && !m.pending && !m.failed && (
        <button
          type="button"
          onClick={() => {
            setMenu(null);
            setPick((v) => (v ? null : direction()));
          }}
          aria-label={t.react}
          aria-expanded={pickOpen}
          className="grid h-7 w-7 place-items-center rounded-full text-neutralx-400 hover:bg-black/5 hover:text-brand-600"
        >
          <IconSmiley className="h-[18px] w-[18px]" />
        </button>
      )}
      {onReply && !m.pending && !m.failed && (
        <button
          type="button"
          onClick={() => onReply(m)}
          className="grid h-7 w-7 place-items-center rounded-full text-neutralx-400 hover:bg-black/5 hover:text-brand-600"
          aria-label={t.replyShort}
        >
          <IconReply className="h-4 w-4" />
        </button>
      )}
      {items.length > 0 && (
        <button
          type="button"
          onClick={() => (menu ? setMenu(null) : openMenu())}
          aria-label={t.moreActions}
          aria-haspopup="menu"
          aria-expanded={Boolean(menu)}
          className="grid h-7 w-7 place-items-center rounded-full text-neutralx-400 hover:bg-black/5 hover:text-brand-600"
        >
          <IconDots className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  return (
    <div
      ref={rowRef}
      className={`group relative flex items-end gap-1.5 [touch-action:pan-y_pinch-zoom] ${mine ? "justify-end" : "justify-start"} ${selecting ? "pl-8" : ""}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      onContextMenu={(e) => {
        // Android: lang drukken geeft een contextmenu; dan ons paneel in plaats van tekst selecteren
        if (!touchDevice() || !fromRow(e.target)) return;
        e.preventDefault();
        if (Date.now() - longPressAt.current > 800) setSheet(true);
      }}
      onClickCapture={(e) => {
        // de tik die bij het lang drukken hoort mag geen link of foto openen
        if (fromRow(e.target) && Date.now() - longPressAt.current < 600) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {/* selecteren: de hele rij is één knop (een link of foto opent dan niet), met een vinkje links */}
      {selecting && onSelect && (
        <button
          type="button"
          onClick={() => onSelect(m)}
          aria-pressed={selected}
          aria-label={selected ? t.deselect : t.selectThis}
          className={`absolute inset-0 z-[5] rounded-lg ${selected ? "bg-brand-500/10" : ""}`}
        >
          <span
            className={`absolute left-1.5 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full border-2 text-[11px] font-bold ${selected ? "border-brand-600 bg-brand-600 text-white" : "border-neutralx-400 bg-white"}`}
            aria-hidden
          >
            {selected ? "✓" : ""}
          </span>
        </button>
      )}
      {/* beantwoorden door te vegen: het pijltje verschijnt links */}
      {dx > 0 && (
        <span
          className="pointer-events-none absolute left-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white text-brand-600 shadow-sm"
          style={{ opacity: Math.min(1, dx / SWIPE_REPLY_PX) }}
          aria-hidden
        >
          <IconReply className="h-4 w-4" />
        </span>
      )}

      {/* klik naast een open menu sluit het */}
      {(pickOpen || menu) && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          className="fixed inset-0 z-10 cursor-default"
          onClick={() => {
            setPick(null);
            setMenu(null);
          }}
        />
      )}
      {onReact && pickOpen && (
        <div className={`absolute z-20 rounded-full bg-white shadow-lg ring-1 ring-black/5 ${mine ? "right-2" : "left-9"} ${pick === "down" ? "top-full mt-1" : "bottom-full mb-1"}`}>
          <ReactionRow
            selected={myReaction}
            onPick={(e) => {
              onReact(m, e);
              setPick(null);
            }}
          />
        </div>
      )}
      {menu && (
        <div
          className={`absolute z-20 min-w-[12rem] overflow-hidden rounded-xl bg-white text-sm shadow-lg ring-1 ring-black/5 ${mine ? "right-2" : "left-9"} ${menu === "down" ? "top-full mt-1" : "bottom-full mb-1"}`}
          onKeyDown={(e) => e.key === "Escape" && setMenu(null)}
        >
          <ActionList items={items} onDone={() => setMenu(null)} />
        </div>
      )}
      {sheet && (
        <MessageSheet
          preview={preview}
          items={items}
          {...(onReact && !m.pending && !m.failed ? { reactions: { selected: myReaction, onPick: (e: string) => onReact(m, e) } } : {})}
          onClose={() => setSheet(false)}
        />
      )}

      {!mine && (
        <button
          type="button"
          onClick={() => onAvatarClick?.(m.from)}
          className={`mb-0.5 flex-shrink-0 ${showAvatar ? "" : "invisible"}`}
          aria-label={senderName ? vulIn(t.profileOf, { naam: senderName }) : t.profile}
          tabIndex={showAvatar ? 0 : -1}
        >
          <Avatar userId={m.from} name={senderName ?? "?"} {...(senderRole ? { role: senderRole } : {})} avatars={avatars ?? {}} size={26} support={senderRole === "support"} />
        </button>
      )}
      {mine && hoverBar}

      <div
        className={`flex max-w-[78%] flex-col ${mine ? "items-end" : "items-start"} transition-transform duration-150`}
        style={dx ? { transform: `translateX(${dx}px)`, transitionDuration: "0ms" } : undefined}
      >
        {big ? (
          <div
            tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === "ContextMenu") && e.target === e.currentTarget && openMenu()}
            className="rounded-xl px-1 outline-none focus-visible:ring-2 focus-visible:ring-brand-400 [@media(hover:none)]:select-none"
          >
            <p className={`leading-tight ${big === 1 ? "text-[3em]" : big === 2 ? "text-[2.5em]" : "text-[2.1em]"}`}>{m.text}</p>
            <div className="mt-0.5 flex justify-end">
              <span className="rounded-full bg-white/80 px-1.5 py-0.5 shadow-sm">{meta}</span>
            </div>
          </div>
        ) : (
          <div
            tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === "ContextMenu") && e.target === e.currentTarget && openMenu()}
            className={`relative max-w-full rounded-2xl px-2.5 pb-1.5 pt-1.5 text-[0.875em] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-400 [@media(hover:none)]:select-none [-webkit-touch-callout:none] ${
              // een sticker staat los, zonder ballon (zoals in WhatsApp)
              rond ? "bg-transparent !shadow-none" : m.kind === "sticker" ? "bg-transparent !shadow-none" : mine ? "rounded-tr-none bg-[#D9FDD3]" : "rounded-tl-none bg-white"
            } ${m.failed ? "ring-1 ring-crit/40" : ""}`}
          >
            {m.kind === "sticker" || rond ? null : mine ? (
              <span className="absolute right-[-8px] top-0 h-[13px] w-2 bg-[#D9FDD3] [clip-path:polygon(0_0,0_100%,100%_0)]" aria-hidden />
            ) : (
              <span className="absolute left-[-8px] top-0 h-[13px] w-2 bg-white [clip-path:polygon(100%_0,100%_100%,0_0)]" aria-hidden />
            )}
            {m.forwarded && <p className="mb-0.5 flex items-center gap-1 text-[11px] italic text-neutralx-400">{t.forwarded}</p>}
            {showSender && !mine && senderName && (
              <button
                type="button"
                onClick={() => onAvatarClick?.(m.from)}
                className="mb-0.5 block text-[11px] font-semibold text-brand-600 hover:underline"
              >
                {senderName}
              </button>
            )}

            {m.replyTo && (
              <button
                type="button"
                onClick={() => m.replyTo && onJumpTo?.(m.replyTo.id)}
                className="mb-1 block w-full rounded-md border-l-4 border-brand-500 bg-black/[0.05] px-2 py-1 text-left text-xs text-neutralx-600 hover:bg-black/[0.08]"
                aria-label={vulIn(t.goToQuoted, { tekst: m.replyTo.excerpt || t.quoteFallback })}
              >
                <span className="line-clamp-2">{m.replyTo.excerpt || t.quoteFallback}</span>
              </button>
            )}

            {m.kind === "image" && m.eenmalig && (
              // eenmalig bekijken (zoals WhatsApp): geen voorbeeld in de bubbel
              mine || (myUserId && m.eenmaligGezien?.includes(myUserId)) || !onOpenEenmalig ? (
                <span className="mb-1 flex items-center gap-2 rounded-lg bg-black/[0.04] px-3 py-2 text-sm text-neutralx-600">
                  <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-current text-[10px] font-bold" aria-hidden>
                    1
                  </span>
                  {mine ? ((m.eenmaligGezien?.length ?? 0) > 0 ? t.eenmaligGeopend : t.eenmaligVerzonden) : t.eenmaligGeopend}
                </span>
              ) : (
                <button type="button" onClick={() => onOpenEenmalig(m)} className="mb-1 flex items-center gap-2 rounded-lg bg-black/[0.04] px-3 py-2 text-sm font-semibold text-brand-600 hover:bg-black/[0.07]">
                  <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-current text-[10px] font-bold" aria-hidden>
                    1
                  </span>
                  {t.eenmaligOpen}
                </button>
              )
            )}
            {m.kind === "image" && !m.eenmalig && mediaUrl &&
              (onOpenImage ? (
                <button type="button" onClick={() => onOpenImage(mediaUrl, m.attachment?.filename ?? t.photoName)} className="mb-1 block overflow-hidden rounded-lg" aria-label={t.viewPhoto}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${mediaUrl}?klein=1`} alt={m.attachment?.filename ?? ""} loading="lazy" className="max-h-72 min-h-[6rem] min-w-[8rem] bg-black/5 object-cover" />
                </button>
              ) : (
                <a href={mediaUrl} target="_blank" rel="noopener noreferrer" className="mb-1 block overflow-hidden rounded-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${mediaUrl}?klein=1`} alt={m.attachment?.filename ?? ""} loading="lazy" className="max-h-72 min-h-[6rem] min-w-[8rem] bg-black/5 object-cover" />
                </a>
              ))}

            {m.kind === "voice" && mediaUrl && (
              <VoiceNote
                id={m.id}
                src={mediaUrl}
                {...(m.attachment?.durationSec != null ? { durationSec: m.attachment.durationSec } : {})}
                golf={m.attachment?.golf}
                transcript={m.transcript}
                onTranscribe={onTranscribe && !m.pending ? () => onTranscribe(m) : undefined}
                mine={mine}
                afzender={{ userId: m.from, name: mine ? "" : senderName ?? "", role: senderRole ?? "freelancer", avatars: avatars ?? {} }}
                beluisterd={Boolean(mine ? m.beluisterd : m.doorMijBeluisterd)}
                onAfgespeeld={
                  !mine && !m.pending && !m.doorMijBeluisterd
                    ? () =>
                        void fetch(`/api/inbox/${threadId}/afgespeeld`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ messageId: m.id }),
                        }).catch(() => undefined)
                    : undefined
                }
              />
            )}

            {m.kind === "file" && mediaUrl && isVideoType(m.attachment?.mimeType ?? "") && !videoKapot && (rond ? (
              // een rond videobericht (lib/chat/videobericht.ts): een rondje, zonder downloadkaart
              <div className="mb-1">
                <RondeVideo src={mediaUrl} labelSpeel={t.videoberichtAfspelen} labelPauze={t.videoberichtPauze} onKapot={() => setVideoKapot(true)} />
              </div>
            ) : (
              <div className="mb-1 overflow-hidden rounded-lg bg-black">
                <video
                  src={mediaUrl}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={m.attachment?.filename ?? t.previewVideo}
                  onError={() => setVideoKapot(true)}
                  className="block max-h-72 w-full min-w-[12rem]"
                />
              </div>
            ))}

            {m.kind === "file" && mediaUrl && !rond && (
              <a href={`${mediaUrl}?dl=1`} className="flex items-center gap-2.5 rounded-lg bg-black/[0.04] px-2.5 py-2 hover:bg-black/[0.07]">
                <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-brand-500 text-white">📄</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{m.attachment?.filename}</span>
                  <span className="block text-[11px] text-neutralx-500">{m.attachment ? vulIn(t.fileDownload, { grootte: fmtBytes(m.attachment.sizeBytes) }) : ""}</span>
                  {m.attachment && isProgramma(m.attachment.filename) && (
                    <span className="block text-[11px] font-medium text-ink">{t.programWarning}</span>
                  )}
                </span>
              </a>
            )}

            {m.kind === "contact" && m.contact && (
              // een gedeeld contact (zoals WhatsApp): naam, en een gesprek beginnen of bewaren
              <div className="mb-1 min-w-[13rem] rounded-lg bg-black/[0.04] px-3 py-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white" aria-hidden>
                    {m.contact.naam.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{m.contact.naam}</span>
                </div>
                {m.contact.userId !== myUserId && (onStartChat || onSaveContact) && (
                  <div className="mt-2 flex gap-2 border-t border-black/10 pt-2">
                    {onStartChat && (
                      <button type="button" onClick={() => onStartChat(m.contact!.userId)} className="flex-1 rounded-md py-1 text-xs font-semibold text-brand-600 hover:bg-black/5">
                        {t.contactBericht}
                      </button>
                    )}
                    {onSaveContact && (
                      <button type="button" onClick={() => onSaveContact(m.contact!.userId)} className="flex-1 rounded-md py-1 text-xs font-semibold text-brand-600 hover:bg-black/5">
                        {t.contactOpslaan}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {m.kind === "location" && m.location?.live && (
              <LiveLocatieKaart
                plek={m.location}
                mine={mine}
                disabled={Boolean(m.pending || m.failed)}
                {...(onStopLive ? { onStop: () => onStopLive(m) } : {})}
              />
            )}

            {m.kind === "location" && m.location && !m.location.live && (
              <>
              <a
                href={appleKaartLink(m.location.lat, m.location.lng, m.location.label)}
                target="_blank"
                rel="noopener noreferrer"
                className={inNederland(m.location.lat, m.location.lng) ? "block space-y-2 rounded-lg bg-black/[0.04] px-2.5 py-2 hover:bg-black/[0.07]" : "flex items-center gap-2.5 rounded-lg bg-black/[0.04] px-2.5 py-2 hover:bg-black/[0.07]"}
              >
                {inNederland(m.location.lat, m.location.lng) ? (
                  <LocatieKaartje plek={m.location} mine={mine} />
                ) : (
                  <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-brand-500 text-white">📍</span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{m.location.label || t.sharedLocation}</span>
                  <span className="block text-[11px] text-neutralx-500">
                    {vulIn(t.openInMap, { coords: `${m.location.lat.toFixed(4)}, ${m.location.lng.toFixed(4)}` })}
                  </span>
                </span>
              </a>
              {/* hoe ver is dit van jou (zoals WhatsApp); buiten de link, want het kan een knop zijn */}
              {!mine && <AfstandRegel plek={m.location} />}
              </>
            )}

            {m.kind === "sticker" && isSticker(m.sticker) && (
              // eslint-disable-next-line @next/next/no-img-element -- een vaste svg van de eigen site, geen optimalisatie nodig
              <img src={stickerSrc(m.sticker)} alt={t.stickerNamen[m.sticker]} width={128} height={128} draggable={false} className="h-32 w-32 select-none [filter:drop-shadow(0_1px_2px_rgb(0_0_0/0.25))]" />
            )}

            {m.kind === "afspraak" && m.afspraak && (
              <AfspraakCard
                id={m.id}
                titel={m.text}
                afspraak={m.afspraak}
                mine={mine}
                disabled={Boolean(m.pending || m.failed)}
                {...(myUserId ? { myUserId } : {})}
                {...(names ? { names } : {})}
                {...(onAfspraakAntwoord ? { onAntwoord: (a: Antwoord | null) => onAfspraakAntwoord(m, a) } : {})}
                {...(onAfspraakAnnuleer ? { onAnnuleer: () => onAfspraakAnnuleer(m) } : {})}
              />
            )}

            {m.kind === "poll" && (
              <PollCard
                question={m.text}
                poll={m.poll}
                mine={mine}
                disabled={Boolean(m.pending || m.failed)}
                {...(myUserId ? { myUserId } : {})}
                {...(names ? { names } : {})}
                {...(onPollVote ? { onVote: (ids: string[]) => onPollVote(m, ids) } : {})}
                {...(onPollClose ? { onClose: () => onPollClose(m) } : {})}
              />
            )}

            {m.linkVoorbeeld && !m.deleted && (
              // linkvoorbeeld zoals WhatsApp, zonder afbeelding (lib/messaging/link-voorbeeld.ts)
              <a
                href={m.linkVoorbeeld.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mb-1 block rounded-lg border-l-4 border-brand-500 bg-black/[0.04] px-2.5 py-1.5 hover:bg-black/[0.07]"
              >
                <span className="block truncate text-[11px] text-neutralx-500">{m.linkVoorbeeld.host}</span>
                <span className="line-clamp-2 block text-sm font-semibold text-ink">{m.linkVoorbeeld.titel}</span>
                {m.linkVoorbeeld.omschrijving && <span className="line-clamp-2 block text-xs text-neutralx-600">{m.linkVoorbeeld.omschrijving}</span>}
              </a>
            )}

            {textOnly ? (
              <>
                <p className="whitespace-pre-wrap break-words text-ink">
                  <IngekorteTekst text={tekst} mine={mine} namen={genoemd} leesMeer={t.leesMeer} />
                  {vertaling && (
                    <>
                      <br />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setToonOrigineel((v) => !v);
                        }}
                        className="text-[11px] font-medium text-neutralx-500 underline-offset-2 hover:underline"
                      >
                        {toonOrigineel ? t.toonVertaling : `${t.vertaald} · ${t.toonOrigineel}`}
                      </button>
                    </>
                  )}
                  <span className="inline-block h-3 align-bottom" style={{ width: metaPx }} aria-hidden />
                </p>
                <span className="absolute bottom-1.5 right-2.5">{meta}</span>
              </>
            ) : (
              <>
                {m.text && m.kind !== "poll" && (
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-ink">
                    <IngekorteTekst text={m.text} mine={mine} namen={genoemd} leesMeer={t.leesMeer} />
                  </p>
                )}
                <div className="mt-1">{meta}</div>
              </>
            )}
          </div>
        )}

        {m.reactions && Object.keys(m.reactions).length > 0 && (
          <div className={`relative z-[1] -mt-1.5 flex flex-wrap gap-1 ${mine ? "pr-2" : "pl-2"}`}>
            {Object.entries(m.reactions).map(([emoji, users]) => {
              const reacted = myUserId ? users.includes(myUserId) : false;
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onReact?.(m, emoji)}
                  className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[12px] leading-none shadow-sm ring-1 ${reacted ? "bg-brand-50 text-brand-700 ring-brand-300" : "bg-white text-neutralx-600 ring-black/5"}`}
                  aria-label={vulIn(reacted ? t.reactionMine : t.reactionLabel, { aantal: users.length, emoji })}
                >
                  <span>{emoji}</span>
                  {users.length > 1 && <span>{users.length}</span>}
                </button>
              );
            })}
          </div>
        )}

        {m.failed && (
          <p role="alert" className="mt-1 flex flex-wrap items-center justify-end gap-x-2 text-[11px] text-crit">
            <span>{vulIn(t.notSent, { reden: m.failed })}</span>
            {onRetry && (
              <button type="button" onClick={() => onRetry(m)} className="font-semibold underline">
                {t.retry}
              </button>
            )}
            {onDiscard && (
              <button type="button" onClick={() => onDiscard(m)} className="text-neutralx-500 underline">
                {t.discard}
              </button>
            )}
          </p>
        )}
      </div>

      {!mine && hoverBar}
    </div>
  );
}
