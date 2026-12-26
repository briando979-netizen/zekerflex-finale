"use client";

import { useEffect, useState } from "react";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { KOP_TEKSTEN } from "@/lib/marketing/kop-teksten";
import { toonNaarBoven } from "@/lib/marketing/naar-boven";

/**
 * Rond pijltje rechtsonder dat vanzelf verschijnt als de bezoeker ver naar beneden is gescrold, en hem met één tik weer
 * bovenaan zet (26 dec 2026). Het staat recht boven de chatknop (bottom-5 right-5, 56 px): bottom-24 (96 px) en right-[26px]
 * (midden op de chatknop). Een laag lager dan de chat (z-40 tegen z-50): het open chatvenster (ook bottom-24) bedekt het dan
 * helemaal. Het wijkt net als de chatknop voor de bezoekerstip (html[data-tip-open], VisitorNudge).
 * Scrollen gaat via `scroll-behavior` van html (app/globals.css): vloeiend, en meteen bij "minder beweging".
 */
export function NaarBoven() {
  const tx = useSiteT();
  const [zichtbaar, setZichtbaar] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setZichtbaar(toonNaarBoven(document.documentElement.scrollTop, window.innerHeight));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0 })}
      aria-label={tx(KOP_TEKSTEN.naarBoven)}
      title={tx(KOP_TEKSTEN.naarBoven)}
      className={`fixed bottom-24 right-[26px] z-40 flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-lift transition-[opacity,transform,visibility] duration-200 hover:-translate-y-0.5 [html[data-tip-open]_&]:invisible ${
        zichtbaar ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0"
      }`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
