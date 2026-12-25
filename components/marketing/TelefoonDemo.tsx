"use client";

import { useRef, useState } from "react";
import { useSiteT } from "@/components/marketing/SiteTaal";
import {
  TELEFOON_AFSPRAKEN,
  TELEFOON_DAGEN,
  TELEFOON_GESPREKKEN,
  TELEFOON_TABS,
  TELEFOON_TEKSTEN,
  TELEFOON_UREN,
  korteDagen,
} from "@/lib/marketing/telefoon-demo-teksten";

/**
 * De telefoon bij "De app" met een voorbeeld van de werker-app (eigen foto's uit public/welkom, zie CREDITS.md). Alleen sfeer,
 * geen echte klus. Vegen (of een tik op een tab) brengt je naar Agenda, Berichten en Uren. De persoon die uit het scherm stapte
 * en de meldingen die binnenvielen zijn weg (25 dec 2026, eigenaar). De zinnen staan in lib/marketing/telefoon-demo-teksten.ts
 * (de site in elke taal): de pagina geeft ze vertaald mee via <SiteZinnen>, hier komen ze door useSiteT().
 */
const KAART = "flex items-center gap-2.5 rounded-xl bg-white/[0.07] p-2";

export function TelefoonDemo() {
  const tx = useSiteT();
  const dagen = korteDagen(tx(TELEFOON_DAGEN.kort));
  const veeg = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(0);

  function naar(i: number) {
    const el = veeg.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  function bijVegen() {
    const el = veeg.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setTab(Math.min(TELEFOON_TABS.length - 1, Math.max(0, i)));
  }

  return (
    // pt-8: de ruimte boven de telefoon (pt-20) was voor de persoon die eruit stapte
    <div className="mx-auto w-[min(270px,70%)] pt-8">
      <div role="group" aria-label={tx(TELEFOON_TEKSTEN.voorbeeld)} className="telefoon relative">
        {/* gloed achter de telefoon */}
        <span className="pointer-events-none absolute -inset-10 -z-10 rounded-full bg-brand-mint/15 blur-3xl" />
        {/* zijknoppen */}
        <span className="absolute -left-[3px] top-24 h-8 w-[3px] rounded-l bg-white/25" />
        <span className="absolute -left-[3px] top-36 h-14 w-[3px] rounded-l bg-white/25" />
        <span className="absolute -right-[3px] top-32 h-20 w-[3px] rounded-r bg-white/25" />
        <div className="relative rounded-[2.6rem] border border-white/20 bg-gradient-to-b from-white/[0.14] to-white/[0.04] p-[7px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
          <div className="relative aspect-[9/19] overflow-hidden rounded-[2.1rem] bg-[#0C0E12]">
            {/* statusbalk + eiland */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 pt-2.5 text-[9px] font-semibold text-white" aria-hidden>
              <span>9:41</span>
              <span className="h-4 w-16 rounded-full bg-black" />
              <span className="tracking-tight">●●●</span>
            </div>

            {/* de vier schermen naast elkaar: vegen of een tab kiezen. Absoluut geplaatst: anders telt de breedte van alle vier mee en wordt de pagina op een telefoon breder dan het scherm (17 nov: 834 op 390) */}
            <div ref={veeg} onScroll={bijVegen} className="telefoon-veeg absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
              {/* 1. Klussen */}
              <div className="h-full w-full flex-shrink-0 snap-start">
                <div className="relative h-[54%] w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/welkom/slide-1.webp" alt="" loading="lazy" className="h-full w-full object-cover object-[50%_25%]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#0C0E12] via-[#0C0E12]/30 to-black/25" />
                  <div className="absolute inset-x-3 bottom-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-mint px-2 py-0.5 text-[9px] font-bold text-ink">
                      <span className="h-1.5 w-1.5 rounded-full bg-ink" />
                      {tx(TELEFOON_TEKSTEN.gematcht)}
                    </span>
                    <p className="mt-1.5 font-display text-[15px] font-bold leading-tight text-white">{tx(TELEFOON_TEKSTEN.functie)}</p>
                    <p className="text-[10px] text-white/70">{tx(TELEFOON_TEKSTEN.functieRegel)}</p>
                  </div>
                </div>
                <div className="space-y-2 px-3 pt-3">
                  <div className={KAART}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/welkom/slide-2.webp" alt="" loading="lazy" className="h-9 w-9 rounded-lg object-cover object-[50%_20%]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10.5px] font-semibold text-white">{tx(TELEFOON_TEKSTEN.kaartMagazijn)}</p>
                      <p className="text-[9px] text-white/60">{tx(TELEFOON_TEKSTEN.kaartMorgen)}</p>
                    </div>
                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-brand-mint">{tx(TELEFOON_TEKSTEN.reageer)}</span>
                  </div>
                  <div className={KAART}>
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-mint/20 text-sm">📍</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10.5px] font-semibold text-white">{tx(TELEFOON_TEKSTEN.inchecken)}</p>
                      <p className="text-[9px] text-white/60">{tx(TELEFOON_TEKSTEN.incheckenSub)}</p>
                    </div>
                    <span className="h-2 w-2 rounded-full bg-brand-mint" />
                  </div>
                  <div className={KAART}>
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-mint/20 text-sm">🕒</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10.5px] font-semibold text-white">{tx(TELEFOON_TEKSTEN.urenIndienen)}</p>
                      <p className="text-[9px] text-white/60">{tx(TELEFOON_TEKSTEN.urenIndienenSub)}</p>
                    </div>
                    <span className="h-2 w-2 rounded-full bg-white/25" />
                  </div>
                </div>
              </div>

              {/* 2. Agenda */}
              <div className="h-full w-full flex-shrink-0 snap-start px-3 pt-10">
                <p className="font-display text-[15px] font-bold text-white">{tx(TELEFOON_TABS[1])}</p>
                <p className="text-[9px] text-white/60">{tx(TELEFOON_TEKSTEN.agendaSub)}</p>
                <div className="mt-3 grid grid-cols-7 gap-1">
                  {TELEFOON_DAGEN.vol.map((vol, i) => (
                    <span
                      key={i}
                      className={`grid place-items-center rounded-lg py-1.5 text-[8px] font-semibold ${vol ? "bg-brand-mint text-ink" : "bg-white/[0.07] text-white/60"}`}
                    >
                      {dagen[i]}
                    </span>
                  ))}
                </div>
                <div className="mt-3 space-y-2">
                  {TELEFOON_AFSPRAKEN.map((a) => (
                    <div key={a.dag} className="rounded-xl bg-white/[0.07] p-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10.5px] font-semibold text-white">{tx(a.dag)}</p>
                        <span className={`rounded-md px-1.5 py-0.5 text-[8px] font-semibold ${a.klaar ? "bg-brand-mint/20 text-brand-mint" : "bg-white/10 text-white/60"}`}>
                          {tx(a.status)}
                        </span>
                      </div>
                      <p className="text-[9px] text-white/60">
                        {tx(a.tijd)} · {tx(a.wat)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Berichten */}
              <div className="h-full w-full flex-shrink-0 snap-start px-3 pt-10">
                <p className="font-display text-[15px] font-bold text-white">{tx(TELEFOON_TABS[2])}</p>
                <p className="text-[9px] text-white/60">{tx(TELEFOON_TEKSTEN.berichtenSub)}</p>
                <div className="mt-3 space-y-2">
                  {TELEFOON_GESPREKKEN.map((g) => (
                    <div key={g.naam} className={KAART}>
                      <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-mint/20 text-[11px] font-bold text-brand-mint">{[...tx(g.naam)][0]?.toUpperCase()}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[10.5px] font-semibold text-white">{tx(g.naam)}</p>
                          <span className="flex-shrink-0 text-[8px] text-white/50">{typeof g.tijd === "number" ? dagen[g.tijd] : tx(g.tijd)}</span>
                        </div>
                        <p className="truncate text-[9px] text-white/60">{tx(g.tekst)}</p>
                      </div>
                      {g.nieuw > 0 ? (
                        <span className="grid h-4 w-4 flex-shrink-0 place-items-center rounded-full bg-brand-mint text-[8px] font-bold text-ink">{g.nieuw}</span>
                      ) : null}
                    </div>
                  ))}
                </div>
                <div className="mt-3 rounded-full bg-white/[0.07] px-3 py-2 text-[9px] text-white/45">{tx(TELEFOON_TEKSTEN.typ)}</div>
              </div>

              {/* 4. Uren */}
              <div className="h-full w-full flex-shrink-0 snap-start px-3 pt-10">
                <p className="font-display text-[15px] font-bold text-white">{tx(TELEFOON_TABS[3])}</p>
                <p className="text-[9px] text-white/60">{tx(TELEFOON_TEKSTEN.urenSub)}</p>
                <div className="mt-3 rounded-xl bg-brand-mint/15 p-3">
                  <p className="font-display text-2xl font-bold leading-none text-white">{tx(TELEFOON_TEKSTEN.urenTotaal)}</p>
                  <p className="mt-1 text-[9px] text-white/70">{tx(TELEFOON_TEKSTEN.urenTotaalSub)}</p>
                </div>
                <div className="mt-3 space-y-2">
                  {TELEFOON_UREN.map((u) => (
                    <div key={u.wat} className={KAART}>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[10.5px] font-semibold text-white">{tx(u.wat)}</p>
                        <p className="text-[9px] text-white/60">{tx(u.uren)}</p>
                      </div>
                      <span className={`rounded-md px-1.5 py-0.5 text-[8px] font-semibold ${u.klaar ? "bg-brand-mint/20 text-brand-mint" : "bg-white/10 text-white/70"}`}>
                        {tx(u.status)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 rounded-xl bg-brand-mint py-2 text-center text-[10px] font-bold text-ink">{tx(TELEFOON_TEKSTEN.urenIndienen)}</div>
              </div>
            </div>

            {/* onderbalk */}
            <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-around border-t border-white/10 bg-[#0C0E12]/95 px-2 pb-3 pt-2 text-[8px]">
              {TELEFOON_TABS.map((naam, i) => (
                <button
                  key={naam}
                  type="button"
                  onClick={() => naar(i)}
                  aria-pressed={tab === i}
                  className={`rounded px-1.5 py-0.5 transition-colors ${tab === i ? "font-semibold text-brand-mint" : "text-white/50 hover:text-white/80"}`}
                >
                  {tab === i ? "● " : ""}
                  {tx(naam)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-white/65">{tx(TELEFOON_TEKSTEN.veeg)}</p>
    </div>
  );
}
