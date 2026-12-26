"use client";

import Image from "next/image";
import { useEffect, useReducer, useRef, useState, type Dispatch, type FormEvent, type ReactNode } from "react";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { IBriefcase, IChat, IClock, ISearch, IUser } from "@/components/app/icons";
import type { SiteT } from "@/lib/i18n/site";
import { DEMO_ACCOUNT, DEMO_GPS, DEMO_OPEN, DEMO_TABS, DEMO_TEKSTEN as T, DEMO_UREN_KLUS, type DemoKlus, type DemoTab } from "@/lib/marketing/app-demo-teksten";
import {
  beginState,
  bedragCent,
  demoStap,
  euro,
  euroRond,
  gesprekken,
  klok,
  klusMet,
  mijnKlussen,
  totaalOngelezen,
  urenMinuten,
  type DemoActie,
  type DemoState,
  type MijnTab,
} from "@/lib/marketing/app-demo";

/**
 * De klikbare voorbeeld-app in de telefoon bij "De app" (27 dec 2026, eigenaar). Hij ziet eruit als de echte werker-app
 * (components/app/FreelancerShell.tsx en ShiftCard.tsx: dezelfde vijf tabbladen, kleuren en kaarten), maar alles is
 * verzonnen en blijft in de browser: er gaat geen enkel verzoek naar de server. Reageren, gekozen worden, uren indienen,
 * chatten en je account bekijken werken allemaal; wat "later" gebeurt, doet een timer. De echte onderdelen importeren we
 * bewust niet: die nemen de woordenboeken van alle talen mee (tests/i18n-bundle.test.ts) en praten met de server.
 * Het scherm is 375 × 812 (een gewone telefoon) en wordt geschaald naar de breedte van de telefoon op de pagina.
 * De persoon die uit het scherm stapte en de meldingen die vanzelf binnenvielen komen niet terug (25 dec 2026, eigenaar).
 */
const BREED = 375;
const HOOG = 812;
const STATUSBALK = 44;
const TURKOOIS = "#14D9C9";

const CHIP = {
  teal: "border-[#14D9C9] bg-[#DDF9F6] text-[#0B1238]",
  violet: "border-[#A78BFA] bg-[#EDE9FE] text-[#0B1238]",
  red: "border-[#E5484D] bg-[#FDE2E3] text-[#7F1D1D]",
  amber: "border-[#F5C451] bg-[#FDF3D7] text-[#0B1238]",
  neutral: "border-[#D9DEE7] bg-[#F7F8FA] text-[#0B1238]",
} as const;

const ICOON: Record<DemoTab, ReactNode> = {
  ontdekken: <ISearch />,
  mijn: <IBriefcase />,
  uren: <IClock />,
  chat: <IChat />,
  account: <IUser />,
};

export function AppDemo() {
  const tx = useSiteT();
  const [s, stuur] = useReducer(demoStap, undefined, beginState);
  const scherm = useRef<HTMLDivElement>(null);
  const [schaal, setSchaal] = useState(0.76);
  const timers = useRef<number[]>([]);

  function later(ms: number, actie: DemoActie) {
    timers.current.push(window.setTimeout(() => stuur(actie), ms));
  }

  // timers opruimen als de pagina weggaat
  useEffect(() => {
    const lijst = timers.current;
    return () => {
      for (const t of lijst) window.clearTimeout(t);
    };
  }, []);

  // het scherm van 375 breed passend maken in de telefoon op de pagina
  useEffect(() => {
    const el = scherm.current;
    if (!el) return;
    const meet = () => {
      if (el.clientWidth > 0) setSchaal(el.clientWidth / BREED);
    };
    meet();
    const ro = new ResizeObserver(meet);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // een melding verdwijnt na een paar seconden
  useEffect(() => {
    if (!s.melding) return;
    const nr = s.meldingNr;
    const t = window.setTimeout(() => stuur({ type: "meldingWeg", nr }), 3800);
    return () => window.clearTimeout(t);
  }, [s.melding, s.meldingNr]);

  const acties: Acties = {
    stuur,
    reageer(id, tariefCent) {
      stuur({ type: "reageer", id, tariefCent });
      later(4500, { type: "gekozen", id });
    },
    bericht(id, tekst) {
      const tijd = klok(12 * 60 + 31 + (s.berichten[id]?.length ?? 0));
      stuur({ type: "stuur", id, tekst, tijd });
      later(900, { type: "typt", id });
      later(2600, { type: "antwoord", id, tijd: klok(12 * 60 + 32 + (s.berichten[id]?.length ?? 0)) });
    },
    dienIn() {
      stuur({ type: "dienUrenIn" });
      later(4200, { type: "goedgekeurd" });
    },
  };

  function opnieuw() {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
    stuur({ type: "opnieuw" });
  }

  const open = klusMet(s.klus);
  const focus = Boolean(open) || Boolean(s.chat);
  const titel = DEMO_TABS.find((t) => t.id === s.tab)?.titel ?? "";

  return (
    <div className="mx-auto w-[min(300px,82%)] pt-6">
      <div role="group" aria-label={tx(T.voorbeeld)} className="relative">
        {/* gloed achter de telefoon */}
        <span className="pointer-events-none absolute -inset-10 -z-10 rounded-full bg-brand-mint/15 blur-3xl" />
        {/* zijknoppen */}
        <span className="absolute -left-[3px] top-24 h-8 w-[3px] rounded-l bg-white/25" />
        <span className="absolute -left-[3px] top-36 h-14 w-[3px] rounded-l bg-white/25" />
        <span className="absolute -right-[3px] top-32 h-20 w-[3px] rounded-r bg-white/25" />
        <div className="relative rounded-[2.6rem] border border-white/20 bg-gradient-to-b from-white/[0.14] to-white/[0.04] p-[7px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
          <div ref={scherm} className="relative aspect-[375/812] overflow-hidden rounded-[2.1rem] bg-paper-soft">
            <div
              className="absolute left-0 top-0 origin-top-left overflow-hidden bg-paper-soft text-ink"
              style={{ width: BREED, height: HOOG, transform: `scale(${schaal})` }}
            >
              <Statusbalk />
              <div className="absolute inset-x-0 bottom-0 flex flex-col" style={{ top: focus ? 0 : STATUSBALK }}>
                {open ? (
                  <KlusDetail key={open.id} k={open} s={s} tx={tx} a={acties} />
                ) : s.chat ? (
                  <ChatGesprek id={s.chat} s={s} tx={tx} a={acties} />
                ) : (
                  <>
                    <Kopbalk titel={tx(titel)} tx={tx} />
                    <div className="relative min-h-0 flex-1 telefoon-veeg overflow-y-auto overscroll-contain px-4 pb-24 pt-4">
                      {s.tab === "ontdekken" && <Ontdekken s={s} tx={tx} stuur={stuur} />}
                      {s.tab === "mijn" && <MijnKlussen s={s} tx={tx} stuur={stuur} />}
                      {s.tab === "uren" && <Uren s={s} tx={tx} a={acties} />}
                      {s.tab === "chat" && <ChatLijst s={s} tx={tx} stuur={stuur} />}
                      {s.tab === "account" && <Account s={s} tx={tx} stuur={stuur} />}
                    </div>
                    <Onderbalk s={s} tx={tx} stuur={stuur} />
                  </>
                )}
              </div>
              {s.reageer && open && <ReageerBlad key={open.id} k={open} tx={tx} a={acties} />}
              <Melding s={s} tx={tx} />
              {/* thuisbalk */}
              <span className="pointer-events-none absolute bottom-2 left-1/2 z-50 h-[5px] w-32 -translate-x-1/2 rounded-full bg-ink/80" />
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-xs leading-relaxed text-white/70">{tx(T.probeer)}</p>
      <p className="mt-1 text-center">
        <button type="button" onClick={opnieuw} className="text-xs font-semibold text-brand-mint underline-offset-4 hover:underline">
          {tx(T.opnieuw)}
        </button>
      </p>
    </div>
  );
}

interface Acties {
  stuur: Dispatch<DemoActie>;
  reageer: (id: string, tariefCent: number) => void;
  bericht: (id: string, tekst: string) => void;
  dienIn: () => void;
}

function Statusbalk() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between px-8 text-[15px] font-semibold text-ink" style={{ height: STATUSBALK }} aria-hidden>
      <span>9:41</span>
      <span className="h-[30px] w-[110px] rounded-full bg-black" />
      <span className="flex items-center gap-1">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="7" rx="1" />
          <rect x="10" y="2" width="3" height="10" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <span className="h-3 w-6 rounded-[4px] border-2 border-current p-[1px]">
          <span className="block h-full w-3/4 rounded-[1px] bg-current" />
        </span>
      </span>
    </div>
  );
}

function Kopbalk({ titel, tx }: { titel: string; tx: SiteT }) {
  return (
    <header className="flex h-14 flex-shrink-0 items-center gap-3 border-b border-hair bg-white/90 px-4">
      <p className="font-display text-base font-extrabold uppercase tracking-tight text-ink">
        {titel}
        <span className="mt-0.5 block h-1 w-16 rounded-full bg-gradient-to-r from-brand-500 to-brand-mint" />
      </p>
      <span className="relative ml-auto grid h-10 w-10 place-items-center rounded-lg border border-hairstrong text-neutralx-500" title={tx(T.meldingen)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10 20a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
    </header>
  );
}

function Onderbalk({ s, tx, stuur }: { s: DemoState; tx: SiteT; stuur: Dispatch<DemoActie> }) {
  const ongelezen = totaalOngelezen(s);
  return (
    <nav aria-label={tx(T.voorbeeld)} className="absolute inset-x-0 bottom-0 z-20 border-t border-hair bg-white/95 pb-5">
      <ul className="flex items-stretch justify-between">
        {DEMO_TABS.map((t) => {
          const actief = s.tab === t.id;
          return (
            <li key={t.id} className="flex-1">
              <button
                type="button"
                onClick={() => stuur({ type: "tab", tab: t.id })}
                aria-current={actief ? "page" : undefined}
                className={`relative flex w-full flex-col items-center gap-0.5 px-0.5 pb-1.5 pt-2.5 text-[11px] font-medium transition ${
                  actief ? "text-brand-600" : "text-neutralx-400 hover:text-neutralx-600"
                }`}
              >
                <span className="relative grid h-5 w-5 place-items-center">
                  {ICOON[t.id]}
                  {t.id === "uren" && s.status[DEMO_UREN_KLUS.id] === "gewerkt" && (
                    <span className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-warn" />
                  )}
                  {t.id === "chat" && ongelezen > 0 && (
                    <span className="absolute -right-2 -top-1.5 grid h-4 min-w-[1rem] place-items-center rounded-full bg-crit px-1 text-[10px] font-bold text-white">{ongelezen}</span>
                  )}
                </span>
                <span className="max-w-full truncate whitespace-nowrap">{tx(t.naam)}</span>
                {actief && <span aria-hidden className="absolute inset-x-4 top-0 h-[3px] rounded-b-full" style={{ background: TURKOOIS }} />}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Chip({ toon, children }: { toon: keyof typeof CHIP; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${CHIP[toon]}`}>{children}</span>;
}

function SoortChip({ k, tx }: { k: DemoKlus; tx: SiteT }) {
  return k.soort === "uitzend" ? <Chip toon="violet">{tx(T.uitzend)}</Chip> : <Chip toon="teal">{tx(T.freelance)}</Chip>;
}

function tijdRegel(k: DemoKlus, tx: SiteT): string[] {
  return [tx(k.dag), `${k.tijd} · ${tx(T.uurKort, { uren: String(k.minuten / 60).replace(".", ",") })}`, `${k.plaats} · ${k.km} km`];
}

/** Een kluskaart zoals op Ontdekken (components/app/ShiftCard.tsx): foto, bedrijf, functie, wanneer en waar, chips en het tarief. */
function KlusKaart({ k, tx, onOpen }: { k: DemoKlus; tx: SiteT; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group block w-full overflow-hidden rounded-2xl border border-hair bg-white text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
      <span className="relative block aspect-[16/9] overflow-hidden">
        <Image src={k.foto} alt="" fill sizes="300px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow">
          <Hartje />
        </span>
      </span>
      <span className="block p-4">
        <span className="block truncate text-sm font-bold text-brand-600">{k.bedrijf}</span>
        <span className="mt-0.5 block font-display text-lg font-bold leading-snug text-ink">{tx(k.functie)}</span>
        <span className="mt-2 flex flex-wrap items-center text-xs text-neutralx-500">
          {tijdRegel(k, tx).map((deel, i) => (
            <span key={i} className={i === 0 ? "" : "ml-2 border-l border-hairstrong pl-2"}>
              {deel}
            </span>
          ))}
        </span>
        <span className="mt-3 flex items-end justify-between gap-3 border-t border-dashed border-hairstrong pt-3">
          <span className="flex min-w-0 flex-wrap items-center gap-1.5">
            {k.voorJou && <Chip toon="red">{tx(T.voorJou)}</Chip>}
            <SoortChip k={k} tx={tx} />
          </span>
          <span className="flex-shrink-0 text-right">
            <span className="block font-display text-lg font-bold text-ink">{euro(k.tariefCent)}</span>
            <span className="block text-[11px] text-neutralx-400">{tx(T.verdien, { bedrag: euroRond(bedragCent(k.minuten, k.tariefCent)) })}</span>
          </span>
        </span>
      </span>
    </button>
  );
}

function Hartje() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function Ontdekken({ s, tx, stuur }: { s: DemoState; tx: SiteT; stuur: Dispatch<DemoActie> }) {
  const [zoek, setZoek] = useState("");
  const q = zoek.trim().toLowerCase();
  const open = DEMO_OPEN.filter((k) => s.status[k.id] === "open").filter(
    (k) => !q || `${tx(k.functie)} ${k.bedrijf} ${k.plaats}`.toLowerCase().includes(q),
  );
  return (
    <>
      <label className="flex items-center gap-2 rounded-full border border-hairstrong bg-white px-4 py-2.5 text-neutralx-400">
        <ISearch />
        <span className="sr-only">{tx(T.zoek)}</span>
        <input
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          placeholder={tx(T.zoek)}
          className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-neutralx-400"
        />
      </label>
      <div className="mt-3 flex gap-2 overflow-hidden" aria-hidden>
        {[T.sorteer, T.snel, T.uurtarief].map((c) => (
          <span key={c} className="flex-shrink-0 rounded-full border border-hairstrong bg-white px-3 py-1.5 text-xs font-semibold text-neutralx-600">
            {tx(c)} ▾
          </span>
        ))}
      </div>
      <p className="mt-5 text-sm font-bold text-ink">{tx(T.inDeBuurt)}</p>
      <div className="mt-3 space-y-4">
        {open.map((k) => (
          <KlusKaart key={k.id} k={k} tx={tx} onOpen={() => stuur({ type: "openKlus", id: k.id })} />
        ))}
        {open.length === 0 && !q && (
          <div className="rounded-2xl border border-dashed border-hairstrong bg-white p-5 text-center text-sm text-neutralx-500">
            <p>{tx(T.allesGedaan)}</p>
            <button type="button" onClick={() => stuur({ type: "tab", tab: "mijn" })} className="mt-3 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white">
              {tx(DEMO_TABS[1]?.naam ?? T.afwachting)}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/** De klus zelf, schermvullend zoals in de echte app (geen kop- en onderbalk). */
function KlusDetail({ k, s, tx, a }: { k: DemoKlus; s: DemoState; tx: SiteT; a: Acties }) {
  const status = s.status[k.id] ?? "open";
  const [bewaard, setBewaard] = useState(false);
  const verdien = bedragCent(k.minuten, k.tariefCent);
  const rijen: [string, string][] = [
    ["📍", k.adres],
    ["☕", k.pauze > 0 ? tx(T.pauze, { min: k.pauze }) : tx(T.geenPauze)],
    ["👥", tx(T.plekken, { aantal: k.plekken })],
    ["👕", tx(k.kleding)],
  ];
  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-white">
      <div className="min-h-0 flex-1 telefoon-veeg overflow-y-auto overscroll-contain pb-32">
        <div className="relative h-[240px]">
          <Image src={k.foto} alt="" fill sizes="300px" className="object-cover" />
          <span className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
          <button
            type="button"
            onClick={() => a.stuur({ type: "sluitKlus" })}
            aria-label={tx(T.terug)}
            className="absolute left-4 grid h-10 w-10 place-items-center rounded-full bg-white text-ink shadow"
            style={{ top: STATUSBALK + 6 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setBewaard((b) => !b)}
            aria-pressed={bewaard}
            aria-label={tx(T.bewaar)}
            className={`absolute right-4 grid h-10 w-10 place-items-center rounded-full bg-white shadow ${bewaard ? "text-crit" : "text-ink"}`}
            style={{ top: STATUSBALK + 6 }}
          >
            <Hartje />
          </button>
        </div>
        <div className="px-5 pt-4">
          <p className="text-sm font-bold text-brand-600">{k.bedrijf}</p>
          <h3 className="mt-0.5 font-display text-2xl font-bold leading-tight text-ink">{tx(k.functie)}</h3>
          <p className="mt-1.5 text-sm text-neutralx-500">{tijdRegel(k, tx).join(" | ")}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <SoortChip k={k} tx={tx} />
            <Chip toon="neutral">{k.soort === "uitzend" ? tx(T.vastLoon) : tx(T.tegenbodMogelijk)}</Chip>
          </div>
          {status === "gekozen" && (
            <div className="mt-4 rounded-2xl border border-brand-mint/50 bg-brand-mint/15 p-4">
              <p className="font-display text-base font-bold text-ink">{tx(T.jouwKlus)}</p>
              <p className="mt-1 text-sm text-neutralx-600">{tx(T.idMee)}</p>
            </div>
          )}
          <dl className="mt-4 divide-y divide-hair rounded-2xl border border-hair">
            {rijen.map(([icoon, tekst]) => (
              <div key={icoon} className="flex items-center gap-3 px-4 py-3 text-sm">
                <dt aria-hidden className="w-5 text-center">
                  {icoon}
                </dt>
                <dd className="text-ink">{tekst}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 font-display text-base font-bold text-ink">{tx(T.overKlus)}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">{tx(k.omschrijving)}</p>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 border-t border-hair bg-white px-5 pb-7 pt-3">
        {status === "open" && <p className="mb-2 text-center text-[11px] text-neutralx-400">{tx(T.reacties, { aantal: 3 })}</p>}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold text-ink">
              {euro(k.tariefCent)} <span className="text-xs font-medium text-neutralx-500">{tx(T.perUur)}</span>
            </p>
            <p className="text-[11px] text-neutralx-400">{tx(T.verdien, { bedrag: euroRond(verdien) })}</p>
          </div>
          <DetailKnop k={k} s={s} tx={tx} a={a} />
        </div>
      </div>
    </div>
  );
}

function DetailKnop({ k, s, tx, a }: { k: DemoKlus; s: DemoState; tx: SiteT; a: Acties }) {
  const status = s.status[k.id] ?? "open";
  if (status === "open") {
    return (
      <button type="button" onClick={() => a.stuur({ type: "openReageer" })} className="rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-card transition hover:bg-brand-700">
        {tx(T.reageer)}
      </button>
    );
  }
  if (status === "gewerkt") {
    return (
      <button
        type="button"
        onClick={() => {
          a.stuur({ type: "tab", tab: "uren" });
          a.stuur({ type: "openUren" });
        }}
        className="rounded-full bg-brand-600 px-5 py-3 text-sm font-bold text-white"
      >
        {tx(T.vulUrenIn)}
      </button>
    );
  }
  const tekst =
    status === "gereageerd" ? tx(T.reactieVerstuurd) : status === "gekozen" ? tx(T.jouwKlus) : status === "ingediend" ? tx(T.urenIngediend) : status === "betaald" ? tx(T.betaald) : tx(T.goedgekeurd);
  return <span className="max-w-[55%] rounded-full bg-paper-soft px-4 py-2.5 text-center text-xs font-semibold text-neutralx-600">{tekst}</span>;
}

/** "Reageer op deze klus", zoals components/app/ReageerModal.tsx: beschikbaarheid, tarief (tegenbod), twee vinkjes. */
function ReageerBlad({ k, tx, a }: { k: DemoKlus; tx: SiteT; a: Acties }) {
  const [volledig, setVolledig] = useState(true);
  const [tarief, setTarief] = useState(k.tariefCent);
  const [overeenkomst, setOvereenkomst] = useState(false);
  const [kleding, setKleding] = useState(false);
  const [fout, setFout] = useState(false);

  function bevestig() {
    if (!overeenkomst || !kleding) {
      setFout(true);
      return;
    }
    a.reageer(k.id, tarief);
  }

  return (
    <div className="absolute inset-0 z-30 flex items-end">
      {/* naast het blad tikken sluit het */}
      <button type="button" tabIndex={-1} aria-label={tx(T.annuleer)} onClick={() => a.stuur({ type: "sluitReageer" })} className="absolute inset-0 bg-black/40" />
      <div role="dialog" aria-label={tx(T.reageerKop)} className="relative max-h-[88%] w-full telefoon-veeg overflow-y-auto rounded-t-3xl bg-white px-5 pb-8 pt-3">
        <span className="mx-auto block h-1.5 w-12 rounded-full bg-hairstrong" />
        <p className="mt-4 font-display text-lg font-extrabold uppercase tracking-tight text-ink">{tx(T.reageerKop)}</p>
        <p className="mt-0.5 text-sm text-neutralx-500">
          {k.bedrijf} · {tx(k.functie)}
        </p>
        <p className="mt-4 rounded-xl border border-[#F5C451] bg-[#FDF3D7] px-3 py-2.5 text-xs font-medium text-[#0B1238]">{tx(T.letOp)}</p>

        <p className="mt-5 text-sm font-bold text-ink">{tx(T.beschikbaar)}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={volledig === v}
              onClick={() => setVolledig(v)}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${volledig === v ? "border-brand-600 bg-brand-50 text-brand-700" : "border-hairstrong text-neutralx-600"}`}
            >
              {v ? tx(T.volledig) : tx(T.flexibel)}
              {v && <span className="mt-0.5 block font-normal text-neutralx-500">{k.tijd}</span>}
            </button>
          ))}
        </div>

        <p className="mt-5 text-sm font-bold text-ink">{tx(T.jouwTarief)}</p>
        {k.soort === "uitzend" ? (
          <p className="mt-1.5 text-xs text-neutralx-500">
            {euro(k.tariefCent)} {tx(T.perUur)} · {tx(T.uitzendLoon)}
          </p>
        ) : (
          <>
            <div className="mt-2 flex items-center gap-3">
              <Stapper label="−" onClick={() => setTarief((t) => Math.max(k.tariefCent - 300, t - 50))} />
              <span className="min-w-[6rem] text-center font-display text-xl font-bold text-ink">{euro(tarief)}</span>
              <Stapper label="+" onClick={() => setTarief((t) => Math.min(k.tariefCent + 500, t + 50))} />
            </div>
            {tarief !== k.tariefCent && <p className="mt-1.5 text-xs font-medium text-warn">{tx(T.tegenbod)}</p>}
          </>
        )}

        <div className="mt-5 space-y-2.5">
          <Vinkje aan={overeenkomst} onChange={setOvereenkomst} tekst={tx(T.akkoordOvereenkomst)} />
          <Vinkje aan={kleding} onChange={setKleding} tekst={tx(T.akkoordKleding)} />
        </div>
        {fout && (!overeenkomst || !kleding) && (
          <p role="alert" className="mt-3 text-xs font-semibold text-crit">
            {tx(T.vinkAan)}
          </p>
        )}
        <button type="button" onClick={bevestig} className="mt-5 w-full rounded-full bg-brand-600 py-3.5 text-sm font-bold text-white transition hover:bg-brand-700">
          {tx(T.bevestig)}
        </button>
        <button type="button" onClick={() => a.stuur({ type: "sluitReageer" })} className="mt-2 w-full py-2 text-sm font-semibold text-neutralx-500">
          {tx(T.annuleer)}
        </button>
      </div>
    </div>
  );
}

function Stapper({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="grid h-10 w-10 place-items-center rounded-full border border-hairstrong text-lg font-bold text-ink hover:bg-paper-soft">
      {label}
    </button>
  );
}

function Vinkje({ aan, onChange, tekst }: { aan: boolean; onChange: (v: boolean) => void; tekst: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink">
      <input type="checkbox" checked={aan} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[#0E5C4A]" />
      <span>{tekst}</span>
    </label>
  );
}

/** Een kleine kaart voor Mijn klussen en Uren invullen, met de status eronder. */
function KleineKaart({ k, tx, onOpen, voet }: { k: DemoKlus; tx: SiteT; onOpen: () => void; voet: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-hair bg-white shadow-card">
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 p-3 text-left">
        <span className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl">
          <Image src={k.foto} alt="" fill sizes="64px" className="object-cover" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-bold text-brand-600">{k.bedrijf}</span>
          <span className="block truncate font-display text-base font-bold text-ink">{tx(k.functie)}</span>
          <span className="block truncate text-xs text-neutralx-500">
            {tx(k.dag)} | {k.tijd}
          </span>
        </span>
        <span className="flex-shrink-0 font-display text-sm font-bold text-ink">{euro(k.tariefCent)}</span>
      </button>
      <div className="border-t border-dashed border-hairstrong px-3 py-2.5">{voet}</div>
    </div>
  );
}

function MijnKlussen({ s, tx, stuur }: { s: DemoState; tx: SiteT; stuur: Dispatch<DemoActie> }) {
  const tabs: { id: MijnTab; naam: string }[] = [
    { id: "afwachting", naam: T.afwachting },
    { id: "gekozen", naam: T.uitgekozen },
    { id: "archief", naam: T.archief },
  ];
  const lijst = mijnKlussen(s, s.mijnTab);
  return (
    <>
      <div className="flex border-b border-hair">
        {tabs.map((t) => {
          const actief = s.mijnTab === t.id;
          const n = mijnKlussen(s, t.id).length;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => stuur({ type: "mijnTab", tab: t.id })}
              aria-pressed={actief}
              className={`relative flex-1 pb-2.5 text-xs font-semibold ${actief ? "text-ink" : "text-neutralx-400"}`}
            >
              {tx(t.naam)} {n > 0 && <span className="text-neutralx-400">({n})</span>}
              {actief && <span aria-hidden className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full" style={{ background: TURKOOIS }} />}
            </button>
          );
        })}
      </div>
      <div className="mt-4 space-y-3">
        {lijst.map((k) => (
          <KleineKaart key={k.id} k={k} tx={tx} onOpen={() => stuur({ type: "openKlus", id: k.id })} voet={<MijnVoet k={k} s={s} tx={tx} stuur={stuur} />} />
        ))}
        {lijst.length === 0 && (
          <div className="rounded-2xl border border-dashed border-hairstrong bg-white p-5 text-center text-sm text-neutralx-500">
            <p>{s.mijnTab === "afwachting" ? tx(T.leegAfwachting) : tx(T.leegGekozen)}</p>
            <button type="button" onClick={() => stuur({ type: "tab", tab: "ontdekken" })} className="mt-3 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white">
              {tx(T.naarOntdekken)}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function MijnVoet({ k, s, tx, stuur }: { k: DemoKlus; s: DemoState; tx: SiteT; stuur: Dispatch<DemoActie> }) {
  const status = s.status[k.id] ?? "open";
  if (status === "gereageerd") {
    const bod = s.bod[k.id] ?? k.tariefCent;
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        <Chip toon="amber">{tx(T.reactieVerstuurd)}</Chip>
        {bod !== k.tariefCent && <Chip toon="neutral">{euro(bod)}</Chip>}
        <span className="text-[11px] text-neutralx-400">{tx(T.wachtOpBedrijf)}…</span>
      </span>
    );
  }
  if (status === "gekozen") return <p className="text-sm font-bold text-brand-700">{tx(T.jouwKlus)} →</p>;
  if (status === "gewerkt") {
    return (
      <button
        type="button"
        onClick={() => {
          stuur({ type: "tab", tab: "uren" });
          stuur({ type: "openUren" });
        }}
        className="text-sm font-bold text-warn"
      >
        {tx(T.vulUrenIn)}
      </button>
    );
  }
  if (status === "ingediend") return <p className="text-sm font-semibold text-plan">{tx(T.urenIngediend)}</p>;
  if (status === "goedgekeurd") {
    const bedrag = euro(bedragCent(urenMinuten(s.uren), k.tariefCent));
    return <p className="text-sm font-semibold text-ok">{tx(T.urenGoedgekeurd, { bedrag })}</p>;
  }
  return <p className="text-sm font-semibold text-money-ink">{tx(T.betaald)}</p>;
}

function Uren({ s, tx, a }: { s: DemoState; tx: SiteT; a: Acties }) {
  const k = DEMO_UREN_KLUS;
  const status = s.status[k.id] ?? "gewerkt";
  if (status !== "gewerkt") {
    return (
      <>
        <div className="rounded-2xl border border-dashed border-hairstrong bg-white p-5 text-center text-sm text-neutralx-500">{tx(T.geenUren)}</div>
        <div className="mt-4">
          <KleineKaart k={k} tx={tx} onOpen={() => a.stuur({ type: "openKlus", id: k.id })} voet={<MijnVoet k={k} s={s} tx={tx} stuur={a.stuur} />} />
        </div>
      </>
    );
  }
  if (!s.urenOpen) {
    return (
      <>
        <p className="text-sm text-neutralx-600">{tx(T.urenUitleg)}</p>
        <div className="mt-4">
          <KleineKaart
            k={k}
            tx={tx}
            onOpen={() => a.stuur({ type: "openUren" })}
            voet={
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-neutralx-500">{tx(T.gps, { in: klok(DEMO_GPS.in), uit: klok(DEMO_GPS.uit) })}</span>
                <button type="button" onClick={() => a.stuur({ type: "openUren" })} className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-bold text-white">
                  {tx(T.invullen)}
                </button>
              </div>
            }
          />
        </div>
      </>
    );
  }
  const minuten = urenMinuten(s.uren);
  const rij = (naam: string, waarde: string, veld: "begin" | "eind" | "pauze") => (
    <div className="flex items-center justify-between gap-2 px-4 py-3">
      <span className="text-sm text-neutralx-600">{naam}</span>
      <span className="flex items-center gap-2">
        <Stapper label="−" onClick={() => a.stuur({ type: "zetUren", veld, stap: -15 })} />
        <span className="w-16 text-center font-display text-base font-bold text-ink">{waarde}</span>
        <Stapper label="+" onClick={() => a.stuur({ type: "zetUren", veld, stap: 15 })} />
      </span>
    </div>
  );
  return (
    <>
      <div className="rounded-2xl border border-hair bg-white p-4 shadow-card">
        <p className="text-xs font-bold text-brand-600">{k.bedrijf}</p>
        <p className="font-display text-lg font-bold text-ink">{tx(k.functie)}</p>
        <p className="text-xs text-neutralx-500">
          {tx(k.dag)} | {k.tijd}
        </p>
        <p className="mt-2 rounded-lg bg-paper-soft px-3 py-2 text-xs text-neutralx-600">📍 {tx(T.gps, { in: klok(DEMO_GPS.in), uit: klok(DEMO_GPS.uit) })}</p>
      </div>
      <div className="mt-3 divide-y divide-hair rounded-2xl border border-hair bg-white">
        {rij(tx(T.begin), klok(s.uren.begin), "begin")}
        {rij(tx(T.eind), klok(s.uren.eind), "eind")}
        {rij(tx(T.pauzeKort), tx(T.minKort, { min: s.uren.pauze }), "pauze")}
      </div>
      <div className="mt-3 rounded-2xl bg-ink p-4 text-white">
        <div className="flex justify-between text-sm">
          <span className="text-white/70">{tx(T.gewerkt)}</span>
          <span className="font-semibold">{tx(T.urenDuur, { uren: Math.floor(minuten / 60), min: minuten % 60 })}</span>
        </div>
        <div className="mt-1.5 flex justify-between text-sm">
          <span className="text-white/70">{tx(T.bedrag)}</span>
          <span className="font-display text-lg font-bold text-brand-mint">{euro(bedragCent(minuten, k.tariefCent))}</span>
        </div>
      </div>
      <button type="button" onClick={a.dienIn} className="mt-4 w-full rounded-full bg-brand-600 py-3.5 text-sm font-bold text-white transition hover:bg-brand-700">
        {tx(T.indienen)}
      </button>
      <button type="button" onClick={() => a.stuur({ type: "sluitUren" })} className="mt-2 w-full py-2 text-sm font-semibold text-neutralx-500">
        {tx(T.annuleer)}
      </button>
    </>
  );
}

function Avatar({ naam, groot = false }: { naam: string; groot?: boolean }) {
  return (
    <span className={`grid flex-shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-mint to-brand-600 font-display font-bold text-white ${groot ? "h-16 w-16 text-xl" : "h-11 w-11 text-sm"}`}>
      {[...naam][0]?.toUpperCase()}
    </span>
  );
}

function ChatLijst({ s, tx, stuur }: { s: DemoState; tx: SiteT; stuur: Dispatch<DemoActie> }) {
  return (
    <ul className="divide-y divide-hair overflow-hidden rounded-2xl border border-hair bg-white">
      {gesprekken(s).map((g) => (
        <li key={g.id}>
          <button type="button" onClick={() => stuur({ type: "openChat", id: g.id })} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-paper-soft">
            <Avatar naam={g.naam} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className={`truncate text-sm ${g.ongelezen > 0 ? "font-bold" : "font-semibold"} text-ink`}>{g.naam}</span>
                <span className="flex-shrink-0 text-[11px] text-neutralx-400">{g.laatste.tijd}</span>
              </span>
              <span className={`mt-0.5 block truncate text-xs ${g.ongelezen > 0 ? "font-semibold text-ink" : "text-neutralx-500"}`}>
                {g.laatste.van === "ik" ? "✓ " : ""}
                {g.laatste.eigen ? g.laatste.tekst : tx(g.laatste.tekst)}
              </span>
            </span>
            {g.ongelezen > 0 && <span className="grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white">{g.ongelezen}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

function ChatGesprek({ id, s, tx, a }: { id: string; s: DemoState; tx: SiteT; a: Acties }) {
  const [tekst, setTekst] = useState("");
  const lijst = s.berichten[id] ?? [];
  const naam = gesprekken(s).find((g) => g.id === id)?.naam ?? "";
  const vak = useRef<HTMLDivElement>(null);
  const aantal = lijst.length + (s.typt === id ? 1 : 0);

  // naar het nieuwste bericht als er een bijkomt (op het aantal, niet op de lijst zelf)
  useEffect(() => {
    const el = vak.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [aantal]);

  function verstuur(e: FormEvent) {
    e.preventDefault();
    if (!tekst.trim()) return;
    a.bericht(id, tekst);
    setTekst("");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-paper-soft">
      <div className="flex flex-shrink-0 items-center gap-3 border-b border-hair bg-white px-3 pb-3" style={{ paddingTop: STATUSBALK + 4 }}>
        <button type="button" onClick={() => a.stuur({ type: "sluitChat" })} aria-label={tx(T.terug)} className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-paper-soft">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <Avatar naam={naam} />
        <p className="truncate font-display text-base font-bold text-ink">{naam}</p>
      </div>
      <div ref={vak} className="min-h-0 flex-1 space-y-2 telefoon-veeg overflow-y-auto overscroll-contain px-4 py-4">
        {lijst.map((b, i) => (
          <div key={i} className={`flex ${b.van === "ik" ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[78%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm leading-snug ${
                b.van === "ik" ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md border border-hair bg-white text-ink"
              }`}
            >
              {/* wat je zelf typt blijft zoals je het typt; de vaste zinnen worden vertaald */}
              {b.eigen ? b.tekst : tx(b.tekst)}
              <span className={`mt-0.5 block text-right text-[10px] ${b.van === "ik" ? "text-white/70" : "text-neutralx-400"}`}>{b.tijd}</span>
            </p>
          </div>
        ))}
        {s.typt === id && <p className="text-xs italic text-neutralx-400">{naam} {tx(T.typt)}</p>}
      </div>
      <form onSubmit={verstuur} className="flex flex-shrink-0 items-center gap-2 border-t border-hair bg-white px-3 pb-8 pt-3">
        <label className="sr-only" htmlFor="app-demo-bericht">
          {tx(T.typ)}
        </label>
        <input
          id="app-demo-bericht"
          value={tekst}
          onChange={(e) => setTekst(e.target.value)}
          placeholder={tx(T.typ)}
          maxLength={300}
          autoComplete="off"
          className="min-w-0 flex-1 rounded-full border border-hairstrong bg-paper-soft px-4 py-2.5 text-base text-ink outline-none focus:border-brand-600"
        />
        <button type="submit" aria-label={tx(T.stuur)} className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full bg-brand-600 text-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 12l16-8-6 16-2.5-6.5L4 12Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
    </div>
  );
}

function Account({ s, tx, stuur }: { s: DemoState; tx: SiteT; stuur: Dispatch<DemoActie> }) {
  const voorbeeld = () => stuur({ type: "melding", melding: { tekst: "alleenVoorbeeld" } });
  const rij = (naam: string, extra?: ReactNode, onClick: () => void = voorbeeld) => (
    <button key={naam} type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm text-ink hover:bg-paper-soft">
      <span>{naam}</span>
      {extra ?? <span aria-hidden className="text-neutralx-400">›</span>}
    </button>
  );
  return (
    <>
      <div className="rounded-2xl border border-hair bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          <Avatar naam={DEMO_ACCOUNT.letters} groot />
          <div>
            <p className="font-display text-lg font-bold text-ink">{DEMO_ACCOUNT.naam}</p>
            <p className="text-sm text-neutralx-500">
              <span className="text-[#F5B301]">★</span> {DEMO_ACCOUNT.sterren} · {tx(T.beoordelingen, { aantal: DEMO_ACCOUNT.beoordelingen })}
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs font-semibold text-neutralx-500">{tx(T.zesMaanden)}</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[
            [DEMO_ACCOUNT.gematcht, T.gematcht],
            [DEMO_ACCOUNT.nietVoltooid, T.nietVoltooid],
            [DEMO_ACCOUNT.vervanging, T.vervanging],
          ].map(([n, naam]) => (
            <div key={String(naam)} className="rounded-xl bg-paper-soft px-1.5 py-2.5">
              <p className="font-display text-xl font-bold text-ink">{n}</p>
              <p className="mt-0.5 text-[10px] leading-tight text-neutralx-500">{tx(String(naam))}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 divide-y divide-hair overflow-hidden rounded-2xl border border-hair bg-white">
        {rij(tx(T.persoonlijk))}
        {rij(tx(T.zakelijk))}
        {rij(tx(T.verzekering))}
        {rij(tx(T.facturen))}
      </div>
      <div className="mt-4 divide-y divide-hair overflow-hidden rounded-2xl border border-hair bg-white">
        {rij(
          tx(T.pushmeldingen),
          <span aria-hidden className={`relative h-6 w-11 rounded-full transition ${s.push ? "bg-brand-600" : "bg-hairstrong"}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${s.push ? "left-[22px]" : "left-0.5"}`} />
          </span>,
          () => stuur({ type: "push" }),
        )}
        {rij(tx(T.taal), <span className="text-sm text-neutralx-500">{tx(T.taalNu)}</span>)}
        {rij(tx(T.vraag), undefined, () => stuur({ type: "openChat", id: "c-support" }))}
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-hair bg-white">
        {rij(tx(T.uitloggen), <span />, () => stuur({ type: "melding", melding: { tekst: "uitloggenVoorbeeld" } }))}
      </div>
    </>
  );
}

function Melding({ s, tx }: { s: DemoState; tx: SiteT }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-24 z-40">
      {s.melding && (
        <p key={s.meldingNr} className="animate-slide-up-fade rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-lift">
          {tx(T[s.melding.tekst], s.melding.waarden)}
        </p>
      )}
    </div>
  );
}
