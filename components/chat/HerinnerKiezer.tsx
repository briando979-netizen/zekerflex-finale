"use client";

import { HERINNER_KEUZES, type HerinnerKeuze } from "@/lib/chat/herinner-tijd";
import { useChatTeksten } from "./ChatTekstenContext";

/** "Herinner me hieraan" op een bericht, zoals bij WhatsApp: drie vaste keuzes (lib/chat/herinner-tijd.ts). */
export function HerinnerKiezer({ onKies, onClose }: { onKies: (keuze: HerinnerKeuze) => void; onClose: () => void }) {
  const chat = useChatTeksten();
  const t = chat.bubble;
  const label: Record<HerinnerKeuze, string> = { uur: t.herinnerUur, drie: t.herinnerDrie, morgen: t.herinnerMorgen };
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.herinnerTitel}
        className="w-full max-w-sm overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-hair px-4 py-3">
          <p className="text-sm font-semibold text-ink">⏰ {t.herinnerTitel}</p>
          <button type="button" onClick={onClose} aria-label={chat.zoek.close} className="text-neutralx-500 hover:text-ink">
            ✕
          </button>
        </div>
        {HERINNER_KEUZES.map((k) => (
          <button key={k} type="button" onClick={() => onKies(k)} className="block w-full px-4 py-3 text-left text-sm text-ink hover:bg-paper-soft">
            {label[k]}
          </button>
        ))}
      </div>
    </div>
  );
}
