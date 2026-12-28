"use client";

import { useEffect, useRef, useState } from "react";

// De bewegende foto in de kop van de voorpagina: ligt over de foto en is pas zichtbaar als hij echt speelt. Zonder het attribuut
// autoplay: een iPhone in de spaarstand weigert vanzelf afspelen en zet dan een grote afspeelknop over het gezicht (18 nov 2026,
// schermafbeelding van de eigenaar). Hier starten we zelf; lukt dat niet, dan blijft de video onzichtbaar (je ziet de foto) en
// proberen we het nog één keer bij de eerste aanraking. Bij "minder beweging" laadt hij niet eens.
export function KopClip({ src, className }: { src: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [speelt, setSpeelt] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    v.muted = true;
    const start = () => {
      void v.play().catch(() => undefined);
    };
    const bijAanraking = () => {
      if (v.paused) start();
    };
    // Pas starten als de pagina geladen is en de browser even niets te doen heeft (28 dec 2026, snelheid op de telefoon): de
    // video (±700 KB) vroeg anders tegelijk met de foto's en de scripts om bandbreedte. Je ziet eerst de foto, net als
    // voorheen; de video komt er daarna overheen.
    let idle: number | undefined;
    let wacht: number | undefined;
    const later = () => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(start, { timeout: 2000 });
      else wacht = window.setTimeout(start, 600);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    document.addEventListener("touchend", bijAanraking, { once: true, passive: true });
    document.addEventListener("click", bijAanraking, { once: true });
    return () => {
      window.removeEventListener("load", later);
      if (idle !== undefined && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      if (wacht !== undefined) window.clearTimeout(wacht);
      document.removeEventListener("touchend", bijAanraking);
      document.removeEventListener("click", bijAanraking);
    };
  }, []);

  return (
    <video
      ref={ref}
      aria-hidden
      tabIndex={-1}
      muted
      loop
      playsInline
      disablePictureInPicture
      preload="none"
      src={src}
      onPlaying={() => setSpeelt(true)}
      className={`kop-clip transition-opacity duration-500 ${speelt ? "opacity-100" : "opacity-0"} ${className ?? ""}`}
    />
  );
}
