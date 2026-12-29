"use client";

import { useEffect, useRef, useState } from "react";
import { Portal } from "./Portal";
import { IconClose, IconDownload } from "./icons";
import { useChatTeksten } from "./ChatTekstenContext";
import { vulIn } from "@/lib/i18n/vul-in";

/**
 * Een foto uit de chat schermvullend bekijken, met downloaden. Esc of tikken naast de foto sluit. Met `reeks` (een album,
 * lib/chat/album.ts) bladert je met de pijlen, de pijltoetsen of door te vegen, zoals bij WhatsApp.
 */
export function ImageViewer({
  src: los,
  filename: losNaam,
  onClose,
  reeks,
  start = 0,
}: {
  src: string;
  filename: string;
  onClose: () => void;
  reeks?: { src: string; filename: string }[] | undefined;
  start?: number | undefined;
}) {
  const t = useChatTeksten().bubble;
  const closeRef = useRef<HTMLButtonElement>(null);
  const aantal = reeks?.length ?? 0;
  const [index, setIndex] = useState(() => Math.min(Math.max(start, 0), Math.max(aantal - 1, 0)));
  const huidig = reeks?.[index];
  const src = huidig?.src ?? los;
  const filename = huidig?.filename ?? losNaam;
  const veeg = useRef<number | null>(null);
  const naar = (stap: number) => setIndex((i) => (aantal ? (i + stap + aantal) % aantal : 0));
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (aantal > 1 && e.key === "ArrowLeft") setIndex((i) => (i - 1 + aantal) % aantal);
      else if (aantal > 1 && e.key === "ArrowRight") setIndex((i) => (i + 1) % aantal);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, aantal]);

  return (
    <Portal>
      <div role="dialog" aria-modal="true" aria-label={vulIn(t.viewerPhoto, { naam: filename })} className="fixed inset-0 z-[100] flex flex-col bg-black/90" onClick={onClose}>
        <div className="flex items-center gap-2 px-3 py-2 text-white" onClick={(e) => e.stopPropagation()}>
          <p className="min-w-0 flex-1 truncate text-sm">
            {filename}
            {aantal > 1 && <span className="ml-2 text-white/60">{index + 1}/{aantal}</span>}
          </p>
          {/* een eenmalige foto komt als blob-adres en wordt niet bewaard: geen downloadknop (InboxPage, eenmalig bekijken) */}
          {!src.startsWith("blob:") && (
            <a href={`${src}?dl=1`} className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label={t.viewerDownloadPhoto} title={t.viewerDownload}>
              <IconDownload className="h-5 w-5" />
            </a>
          )}
          <button ref={closeRef} type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label={t.viewerClose} title={t.viewerCloseEsc}>
            <IconClose className="h-5 w-5" />
          </button>
        </div>
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center p-3 pb-6"
          onTouchStart={(e) => {
            veeg.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const x0 = veeg.current;
            veeg.current = null;
            const x1 = e.changedTouches[0]?.clientX;
            if (aantal > 1 && x0 !== null && x1 !== undefined && Math.abs(x1 - x0) > 50) naar(x1 < x0 ? 1 : -1);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={filename} className="max-h-full max-w-full rounded-md object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
          {aantal > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  naar(-1);
                }}
                className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-2xl text-white hover:bg-black/60"
                aria-label={t.viewerVorige}
                title={t.viewerVorige}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  naar(1);
                }}
                className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-2xl text-white hover:bg-black/60"
                aria-label={t.viewerVolgende}
                title={t.viewerVolgende}
              >
                ›
              </button>
            </>
          )}
        </div>
      </div>
    </Portal>
  );
}
