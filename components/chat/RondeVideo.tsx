"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Een rond videobericht in de chat, zoals bij WhatsApp: in beeld speelt het zonder geluid in een lus; tikken speelt het met
 * geluid vanaf het begin, nog een keer tikken pauzeert. Buiten beeld staat het stil (geen data voor niets).
 */
export function RondeVideo({ src, labelSpeel, labelPauze, onKapot }: { src: string; labelSpeel: string; labelPauze: string; onKapot: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [geluid, setGeluid] = useState(false);
  const [speelt, setSpeelt] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === "undefined") return;
    const kijker = new IntersectionObserver(([e]) => {
      if (!e) return;
      if (e.isIntersecting && v.muted) void v.play().catch(() => undefined);
      else if (!e.isIntersecting) v.pause();
    });
    kijker.observe(v);
    return () => kijker.disconnect();
  }, []);

  const tik = () => {
    const v = ref.current;
    if (!v) return;
    if (!geluid) {
      v.muted = false;
      v.loop = false;
      v.currentTime = 0;
      setGeluid(true);
      void v.play().catch(() => undefined);
    } else if (v.paused) void v.play().catch(() => undefined);
    else v.pause();
  };

  return (
    <button
      type="button"
      onClick={tik}
      aria-label={geluid && speelt ? labelPauze : labelSpeel}
      className="relative block h-48 w-48 overflow-hidden rounded-full bg-black shadow-sm"
    >
      <video
        ref={ref}
        src={src}
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setSpeelt(true)}
        onPause={() => setSpeelt(false)}
        onEnded={() => {
          // klaar met geluid: terug naar stil in een lus
          const v = ref.current;
          setGeluid(false);
          if (!v) return;
          v.muted = true;
          v.loop = true;
          void v.play().catch(() => undefined);
        }}
        onError={onKapot}
        className="h-full w-full object-cover"
      />
      {!geluid && (
        <span className="absolute bottom-3 right-3 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-xs text-white" aria-hidden>
          🔇
        </span>
      )}
    </button>
  );
}
