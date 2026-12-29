"use client";

import { ALBUM_TONEN } from "@/lib/chat/album";
import { vulIn } from "@/lib/i18n/vul-in";
import { useChatTeksten } from "./ChatTekstenContext";
import { Ticks } from "./MessageBubble";
import { fmtTime, type Msg } from "./shared";

/**
 * Een album: vier of meer foto's achter elkaar als één blok, zoals bij WhatsApp (lib/chat/album.ts). Tikken op een foto opent
 * de hele reeks in de viewer; "Los bekijken" zet de foto's weer als losse berichten neer, met reageren, doorsturen en
 * verwijderen per foto.
 */
export function AlbumBlok({
  fotos,
  mine,
  threadId,
  onOpen,
  onLos,
}: {
  fotos: Msg[];
  mine: boolean;
  threadId: string;
  onOpen: (index: number) => void;
  onLos: () => void;
}) {
  const chat = useChatTeksten();
  const t = chat.bubble;
  const laatste = fotos[fotos.length - 1];
  const getoond = fotos.slice(0, ALBUM_TONEN);
  const meer = fotos.length - getoond.length;
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`w-64 max-w-[80%] rounded-xl p-1 shadow-sm ${mine ? "bg-[#D9FDD3]" : "bg-white"}`} role="group" aria-label={vulIn(t.albumLabel, { aantal: fotos.length })}>
        <div className="grid grid-cols-2 gap-1">
          {getoond.map((f, i) => {
            const src = f.attachment?.mediaId ? `/api/inbox/${threadId}/media/${encodeURIComponent(f.attachment.mediaId)}` : "";
            const plus = i === getoond.length - 1 && meer > 0;
            return (
              <button key={f.id} type="button" onClick={() => onOpen(i)} className="relative block aspect-square overflow-hidden rounded-lg bg-black/5" aria-label={t.viewPhoto}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {src && <img src={`${src}?klein=1`} alt="" loading="lazy" className="h-full w-full object-cover" />}
                {plus && <span className="absolute inset-0 grid place-items-center bg-black/45 text-2xl font-semibold text-white">+{meer}</span>}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2 px-1 pb-0.5 pt-1">
          <button type="button" onClick={onLos} className="text-[11px] font-medium text-brand-700 hover:underline">
            {t.albumLos}
          </button>
          {laatste && (
            <span className="flex items-center gap-1 whitespace-nowrap text-[10px] leading-none text-neutralx-500">
              {fmtTime(laatste.at, chat.shared)}
              {mine && <Ticks m={laatste} />}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
