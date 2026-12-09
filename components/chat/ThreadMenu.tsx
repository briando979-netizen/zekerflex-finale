"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Portal } from "./Portal";
import { useChatTeksten } from "./ChatTekstenContext";
import { vulIn } from "@/lib/i18n/vul-in";

export interface ThreadFlags {
  archived?: boolean;
  muted?: boolean;
  locked?: boolean;
  favorite?: boolean;
  lists?: string[];
  /** ongelezen berichten, of "Markeer als ongelezen" */
  unread?: number;
  gemarkeerd?: boolean;
  /** bovenaan vastgezet: de plek, null = niet (lib/chat/gesprekkenlijst.ts) */
  vastgezet?: number | null;
}

/* ───────────────────────── swipe-to-reveal row ───────────────────────── */

const REVEAL = 148;
/** Lang drukken op een rij (telefoon) opent het menu na zoveel ms, net als bij een bericht. */
const LONG_PRESS_MS = 450;

/**
 * A conversation row you can swipe to the LEFT (touch) to reveal
 * "Meer" and "Archiveer", WhatsApp-style, or long-press to open the menu.
 * On a mouse device the ⌄ button inside the row opens the same menu.
 */
export function SwipeRow({
  children,
  archived,
  onArchive,
  onMore,
}: {
  children: ReactNode;
  archived: boolean;
  onArchive: () => void;
  onMore: () => void;
}) {
  const t = useChatTeksten().menu;
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; base: number } | null>(null);
  const horizontal = useRef<boolean | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // wanneer lang drukken het menu opende: de tik die erbij hoort opent het gesprek dan niet
  const longPressAt = useRef(0);
  const aanraakBegin = useRef(0);
  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-y-0 right-0 flex" style={{ width: REVEAL }} aria-hidden={dx === 0}>
        {/* dicht = aria-hidden: dan ook niet met Tab bereikbaar */}
        <button type="button" tabIndex={dx === 0 ? -1 : 0} onClick={() => { setDx(0); onMore(); }} className="flex-1 bg-neutralx-400 text-xs font-semibold text-white">
          ⋯<br />{t.swipeMore}
        </button>
        <button type="button" tabIndex={dx === 0 ? -1 : 0} onClick={() => { setDx(0); onArchive(); }} className="flex-1 bg-brand-600 text-xs font-semibold text-white">
          🗄<br />{archived ? t.swipeUnarchive : t.swipeArchive}
        </button>
      </div>
      <div
        ref={rowRef}
        className="relative bg-white transition-transform duration-200 [-webkit-touch-callout:none] [@media(hover:none)]:select-none"
        style={{ transform: `translateX(${dx}px)`, transitionDuration: start.current ? "0ms" : undefined }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          // alleen aanrakingen in deze rij (AGENTS.md: events uit een <Portal> lopen ook langs de voorouders)
          if (!t || !rowRef.current?.contains(e.target as Node)) return;
          start.current = { x: t.clientX, y: t.clientY, base: dx };
          horizontal.current = null;
          aanraakBegin.current = Date.now();
          stopTimer();
          // lang drukken = het menu, zoals WhatsApp; een dichte rij alleen (een open rij toont de knoppen al)
          if (dx === 0) {
            timer.current = setTimeout(() => {
              timer.current = null;
              longPressAt.current = Date.now();
              navigator.vibrate?.(10);
              onMore();
            }, LONG_PRESS_MS);
          }
        }}
        onTouchMove={(e) => {
          if (!start.current) return;
          const t = e.touches[0];
          if (!t) return;
          const mx = t.clientX - start.current.x;
          const my = t.clientY - start.current.y;
          if (Math.abs(mx) > 8 || Math.abs(my) > 8) stopTimer();
          if (horizontal.current === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) horizontal.current = Math.abs(mx) > Math.abs(my);
          if (!horizontal.current) return;
          setDx(Math.max(-REVEAL, Math.min(0, start.current.base + mx)));
        }}
        onTouchEnd={(e) => {
          stopTimer();
          // het menu ging open tijdens deze aanraking: geen klik erachteraan (die zou het menu meteen weer sluiten of het
          // gesprek openen)
          if (start.current && longPressAt.current >= aanraakBegin.current) e.preventDefault();
          if (start.current && horizontal.current) setDx((v) => (v < -REVEAL / 2 ? -REVEAL : 0));
          start.current = null;
        }}
        onTouchCancel={() => {
          stopTimer();
          start.current = null;
        }}
        onContextMenu={(e) => {
          // Android: lang drukken geeft ook een contextmenu; ons menu is al open
          if (Date.now() - longPressAt.current < 1000 || timer.current) e.preventDefault();
        }}
        onClickCapture={(e) => {
          // the tap that belongs to a long press opens nothing (the menu is already open)
          if (Date.now() - longPressAt.current < 700) {
            e.stopPropagation();
            e.preventDefault();
            return;
          }
          // a tap on an opened row closes it instead of opening the chat
          if (dx !== 0) {
            e.stopPropagation();
            e.preventDefault();
            setDx(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ───────────────────────────── "Meer" menu ───────────────────────────── */

// buiten ThreadMenuSheet: een component binnen een component wordt bij elke render opnieuw gemaakt
// (het invoerveld "Nieuwe lijst" verloor daardoor zijn focus)
function Item({ icon, label, danger, onClick }: { icon: string; label: string; danger?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 px-5 py-3 text-left text-sm hover:bg-paper-soft ${danger ? "text-crit" : "text-ink"}`}>
      <span className="w-5 text-center" aria-hidden>{icon}</span>
      {label}
    </button>
  );
}

export type MenuAction =
  | { action: "archive" | "unarchive" | "lock" | "unlock" | "favorite" | "unfavorite" | "unmute" | "clear" | "delete" | "block" | "unblock" | "export" | "mark-unread" | "mark-read" | "media" | "vastzetten" | "losmaken" }
  | { action: "mute"; hours: number | null }
  | { action: "list-add" | "list-remove"; list: string }
  | { action: "disappear"; days: 0 | 1 | 7 | 90 };

export function ThreadMenuSheet({
  name,
  flags,
  direct,
  blocked,
  lists,
  onAction,
  onClose,
}: {
  name: string;
  flags: ThreadFlags;
  direct: boolean;
  blocked: boolean;
  lists: string[];
  onAction: (a: MenuAction) => void;
  onClose: () => void;
}) {
  const t = useChatTeksten().menu;
  const [sub, setSub] = useState<null | "mute" | "list" | "disappear">(null);
  const [newList, setNewList] = useState("");
  const done = (a: MenuAction) => {
    onAction(a);
    onClose();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // toetsenbord: de focus meteen in het menu (Tab loopt dan door de keuzes, Esc sluit)
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  return (
    <Portal>
      <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
        <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={vulIn(t.optionsFor, { naam: name })} className="chat-surface max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift outline-none sm:max-w-sm sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
          <p className="truncate border-b border-hair px-5 py-3 font-display text-sm font-bold text-ink">{name}</p>

          {sub === "mute" ? (
            <>
              <Item icon="🔕" label={t.mute8h} onClick={() => done({ action: "mute", hours: 8 })} />
              <Item icon="🔕" label={t.mute1w} onClick={() => done({ action: "mute", hours: 24 * 7 })} />
              <Item icon="🔕" label={t.muteAlways} onClick={() => done({ action: "mute", hours: null })} />
              <Item icon="←" label={t.back} onClick={() => setSub(null)} />
            </>
          ) : sub === "disappear" ? (
            <>
              <p className="px-5 pt-3 text-xs text-neutralx-500">{t.disappearInfo}</p>
              <Item icon="⏱" label={t.disappear24h} onClick={() => done({ action: "disappear", days: 1 })} />
              <Item icon="⏱" label={t.disappear7d} onClick={() => done({ action: "disappear", days: 7 })} />
              <Item icon="⏱" label={t.disappear90d} onClick={() => done({ action: "disappear", days: 90 })} />
              <Item icon="✕" label={t.disappearOff} onClick={() => done({ action: "disappear", days: 0 })} />
              <Item icon="←" label={t.back} onClick={() => setSub(null)} />
            </>
          ) : sub === "list" ? (
            <>
              {lists.map((l) =>
                flags.lists?.includes(l) ? (
                  <Item key={l} icon="✓" label={vulIn(t.listRemove, { lijst: l })} onClick={() => done({ action: "list-remove", list: l })} />
                ) : (
                  <Item key={l} icon="＋" label={l} onClick={() => done({ action: "list-add", list: l })} />
                ),
              )}
              <div className="flex gap-2 px-5 py-2">
                <input value={newList} onChange={(e) => setNewList(e.target.value)} maxLength={30} placeholder={t.newListPlaceholder} className="field-input flex-1 py-1.5 text-sm" />
                <button type="button" disabled={!newList.trim()} onClick={() => done({ action: "list-add", list: newList.trim() })} className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50">
                  {t.newListMake}
                </button>
              </div>
              <Item icon="←" label={t.back} onClick={() => setSub(null)} />
            </>
          ) : (
            <>
              {(flags.unread ?? 0) > 0 || flags.gemarkeerd ? (
                <Item icon="✓" label={t.markRead} onClick={() => done({ action: "mark-read" })} />
              ) : (
                <Item icon="●" label={t.markUnread} onClick={() => done({ action: "mark-unread" })} />
              )}
              {/* vastzetten bovenaan (hooguit 3, lib/chat/gesprekkenlijst.ts); een gearchiveerde of vergrendelde chat niet */}
              {flags.vastgezet != null ? (
                <Item icon="📌" label={t.unpinTop} onClick={() => done({ action: "losmaken" })} />
              ) : (
                !flags.archived && !flags.locked && <Item icon="📌" label={t.pinTop} onClick={() => done({ action: "vastzetten" })} />
              )}
              {flags.muted ? <Item icon="🔔" label={t.unmute} onClick={() => done({ action: "unmute" })} /> : <Item icon="🔕" label={t.mute} onClick={() => setSub("mute")} />}
              {flags.locked ? <Item icon="🔓" label={t.unlockChat} onClick={() => done({ action: "unlock" })} /> : <Item icon="🔒" label={t.lockChat} onClick={() => done({ action: "lock" })} />}
              {flags.favorite ? <Item icon="☆" label={t.unfavorite} onClick={() => done({ action: "unfavorite" })} /> : <Item icon="★" label={t.favorite} onClick={() => done({ action: "favorite" })} />}
              <Item icon="☰" label={t.addToList} onClick={() => setSub("list")} />
              <Item icon="⏱" label={t.disappearing} onClick={() => setSub("disappear")} />
              <Item icon="🖼" label={t.mediaLinksDocs} onClick={() => done({ action: "media" })} />
              <Item icon="📤" label={t.exportChat} onClick={() => done({ action: "export" })} />
              {flags.archived ? <Item icon="🗄" label={t.unarchiveChat} onClick={() => done({ action: "unarchive" })} /> : <Item icon="🗄" label={t.archiveChat} onClick={() => done({ action: "archive" })} />}
              <Item
                icon="🧹"
                label={t.clearChat}
                onClick={() => {
                  if (window.confirm(t.clearConfirm)) done({ action: "clear" });
                }}
              />
              {direct &&
                (blocked ? (
                  <Item icon="✋" label={t.unblock} onClick={() => done({ action: "unblock" })} />
                ) : (
                  <Item
                    icon="⛔"
                    label={t.block}
                    danger
                    onClick={() => {
                      if (window.confirm(vulIn(t.blockConfirm, { naam: name }))) done({ action: "block" });
                    }}
                  />
                ))}
              <Item
                icon="🗑"
                label={t.deleteChat}
                danger
                onClick={() => {
                  if (window.confirm(t.deleteConfirm)) done({ action: "delete" });
                }}
              />
            </>
          )}
        </div>
      </div>
    </Portal>
  );
}

/* ─────────────────────────────── PIN modal ─────────────────────────────── */

export function PinModal({ mode, onDone, onClose }: { mode: "set" | "unlock"; onDone: (pin: string) => Promise<string | null>; onClose: () => void }) {
  const t = useChatTeksten().menu;
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const valid = /^\d{4,6}$/.test(pin) && (mode === "unlock" || pin === pin2);
  return (
    <Portal>
      <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
        <form
          className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-lift"
          onClick={(e) => e.stopPropagation()}
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setErr(await onDone(pin));
            setBusy(false);
          }}
        >
          <p className="font-display text-base font-bold text-ink">{mode === "set" ? t.pinSetTitle : t.pinUnlockTitle}</p>
          <p className="mt-1 text-xs text-neutralx-500">{mode === "set" ? t.pinSetHint : t.pinUnlockHint}</p>
          <input autoFocus type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="field-input mt-3 text-center text-lg tracking-[0.5em]" />
          {mode === "set" && (
            <input type="password" inputMode="numeric" maxLength={6} placeholder={t.pinRepeat} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} className="field-input mt-2 text-center text-lg tracking-[0.5em]" />
          )}
          {err && <p role="alert" className="mt-2 text-xs text-crit">{err}</p>}
          <button type="submit" disabled={!valid || busy} className="btn-primary mt-4 w-full disabled:opacity-50">
            {busy ? "…" : mode === "set" ? t.pinSetButton : t.pinOpenButton}
          </button>
        </form>
      </div>
    </Portal>
  );
}
