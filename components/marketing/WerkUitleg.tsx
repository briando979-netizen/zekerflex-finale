import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/marketing/Reveal";
import type { SiteT } from "@/lib/i18n/site";
import { WERK_AANMELDEN, WERK_HERO, WERK_STAPPEN, WERK_VOORDELEN, type WerkIcoon } from "@/lib/marketing/werk-home";

// ---------------------------------------------------------------------------
// "Zo werkt het" en "Waarom ZekerFlex" voor werkzoekenden, op de voorpagina en op /flexwerk (26 dec 2026, eigenaar:
// "ziet er een beetje dood en saai uit en zo standaard"). Elke stap krijgt een klein scherm uit de app, de voordelen
// een bento met één grote kaart. De schermpjes zijn versiering (aria-hidden): de uitleg staat in de koppen en teksten
// eronder. Het voorbeeld klopt met zichzelf: 8 uur (14:00–22:00) × € 17,50 = € 140,00 (een voorbeeld, geen minimum: het bedrijf kiest het tarief zelf).
// Kleuren volgen hun betekenis: violet = verificatie, goud = geld, mint = doen.
// ---------------------------------------------------------------------------

const VOORBEELD = { tarief: "€ 17,50", totaal: "€ 140,00", uren: 8, tijd: "14:00–22:00", reistijd: 12, plaats: "Amsterdam" };

export function WerkStappen({ tx }: { tx: SiteT }) {
  const schermen = [<SchermProfiel key="p" tx={tx} />, <SchermKlus key="k" tx={tx} />, <SchermBetaald key="b" tx={tx} />];
  return (
    <section id="hoe-het-werkt" className="relative isolate scroll-mt-24 overflow-hidden hero-ink text-white">
      <div className="aurora" aria-hidden />
      <div className="shell-4k relative py-10 md:py-14 lg:py-16">
        <Reveal className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-brand-mint">{tx("Zo werkt het")}</p>
            <h2 className="fluid-h2 mt-3 text-balance font-display font-bold">{tx("In drie stappen aan het werk")}</h2>
          </div>
          <p className="max-w-sm text-sm text-white/60 md:text-right">{tx("Van aanmelden tot uitbetaling, alles in één app.")}</p>
        </Reveal>
        <ol className="mt-8 grid gap-4 md:grid-cols-3 md:gap-5">
          {WERK_STAPPEN.map((s, i) => (
            <Reveal key={s.titel} as="li" delay={i * 120} className="relative">
              <div className="group h-full rounded-3xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur transition-colors duration-300 hover:border-brand-mint/40 hover:bg-white/[0.07] md:p-4">
                <div
                  aria-hidden
                  className="relative grid h-40 content-center overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.09] to-white/[0.02] p-4 ring-1 ring-inset ring-white/10 md:h-44"
                >
                  {schermen[i]}
                </div>
                <div className="px-1 pb-1 pt-4 md:px-2">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-sm font-bold tabular-nums text-brand-mint">{`0${i + 1}`}</span>
                    <h3 className="font-display text-lg font-semibold md:text-xl">{tx(s.titel)}</h3>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/70">{tx(s.tekst)}</p>
                </div>
              </div>
              {i < WERK_STAPPEN.length - 1 && (
                <span
                  aria-hidden
                  className="absolute -right-[1.625rem] top-[5rem] z-10 lg:top-[5.5rem] hidden h-8 w-8 place-items-center rounded-full bg-brand-mint text-ink shadow-[0_0_24px_rgba(79,224,160,0.45)] md:grid"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
            </Reveal>
          ))}
        </ol>
        <Reveal delay={300} className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href={WERK_AANMELDEN} className="btn-mint text-base">
            {tx(WERK_HERO.knop)}
          </Link>
          <span className="text-sm text-white/60">{tx("Gratis voor werkers")}</span>
        </Reveal>
      </div>
    </section>
  );
}

function SchermProfiel({ tx }: { tx: SiteT }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-mint to-[#0E5C4A] font-display text-sm font-bold text-ink">
          SK
        </span>
        <div className="flex-1 space-y-1.5">
          <div className="h-2.5 w-28 rounded-full bg-white/70" />
          <div className="h-2 w-16 rounded-full bg-white/25" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {[tx("Bediening"), VOORBEELD.plaats, tx("Weekend")].map((c) => (
          <span key={c} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/80">
            {c}
          </span>
        ))}
      </div>
      <div className="mt-4 inline-flex items-center gap-1.5 justify-self-start rounded-full bg-[#7C3AED]/25 px-3 py-1.5 text-xs font-semibold text-[#E4D7FF] ring-1 ring-inset ring-[#7C3AED]/50">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {tx("ID gecontroleerd")}
      </div>
    </>
  );
}

function SchermKlus({ tx }: { tx: SiteT }) {
  return (
    <div className="relative">
      {/* een tweede klus erachter: het is een lijst */}
      <div className="absolute inset-x-3 -bottom-3 h-full rounded-xl bg-white/20" />
      <div className="relative rounded-xl bg-white p-3.5 text-ink shadow-lift">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{tx("Bediening")}</p>
            <p className="mt-0.5 truncate text-[11px] text-neutralx-500">
              {tx("Zaterdag")} {VOORBEELD.tijd} · {VOORBEELD.plaats}
            </p>
          </div>
          <span className="flex-shrink-0 rounded-md bg-money-soft px-2 py-1 text-xs font-bold text-money-ink">
            {VOORBEELD.tarief}
            <span className="font-medium">{tx("/uur")}</span>
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] text-neutralx-600">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
              <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {tx("{min} min reizen", { min: VOORBEELD.reistijd })}
          </span>
          <span className="rounded-full bg-brand-mint px-3.5 py-1.5 text-xs font-bold text-ink">{tx("Reageer")}</span>
        </div>
      </div>
    </div>
  );
}

function SchermBetaald({ tx }: { tx: SiteT }) {
  return (
    <>
      <div className="inline-flex items-center gap-2 justify-self-start rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-brand-mint opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-mint" />
        </span>
        {tx("Ingecheckt om {tijd}", { tijd: "14:02" })}
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-white p-3.5 text-ink shadow-lift">
        <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-lg bg-money-soft font-display text-base font-bold text-money-ink">
          €
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{tx("Uren goedgekeurd")}</p>
          <p className="truncate text-[11px] text-neutralx-500">{tx("{bedrag} naar je eigen rekening", { bedrag: VOORBEELD.totaal })}</p>
        </div>
      </div>
    </>
  );
}

export function WerkVoordelen({ tx }: { tx: SiteT }) {
  const per = new Map(WERK_VOORDELEN.map((v) => [v.icoon, v]));
  const tekst = (icoon: WerkIcoon) => {
    const v = per.get(icoon);
    return { titel: v ? tx(v.titel) : "", tekst: v ? tx(v.tekst) : "" };
  };
  const geld = tekst("geld");
  const keuze = tekst("keuze");
  const rekening = tekst("rekening");
  const chat = tekst("chat");
  return (
    <section className="bg-paper">
      <div className="shell-4k py-10 md:py-14 lg:py-16">
        <Reveal>
          <p className="eyebrow">{tx("Waarom ZekerFlex")}</p>
          <h2 className="fluid-h2 mt-3 text-balance font-display font-bold">{tx("Eerlijk werk, op jouw voorwaarden")}</h2>
        </Reveal>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[auto_auto]">
          {/* de grote kaart: wat je verdient, met een rekenvoorbeeld */}
          <Reveal as="li" className="sm:col-span-2 lg:row-span-2">
            <Kaart className="relative overflow-hidden bg-ink text-white">
              <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-mint/25 blur-3xl" />
              <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-[#0E5C4A]/60 blur-3xl" />
              <div className="relative flex h-full flex-col">
                <Tegel className="bg-brand-mint text-ink"><Icoon naam="geld" /></Tegel>
                <h3 className="mt-5 font-display text-2xl font-bold md:text-3xl">{geld.titel}</h3>
                <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-white/70">{geld.tekst}</p>
                <div aria-hidden className="mt-6 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-inset ring-white/10 md:mt-auto md:p-5">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-white/50">
                    <span>{tx("Bediening, zaterdag")}</span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 normal-case tracking-normal">{tx("Voorbeeld")}</span>
                  </div>
                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between"><dt className="text-white/60">{tx("Uurtarief")}</dt><dd className="font-semibold tabular-nums">{VOORBEELD.tarief}</dd></div>
                    <div className="flex justify-between"><dt className="text-white/60">{tx("Uren")}</dt><dd className="font-semibold tabular-nums">{VOORBEELD.uren}</dd></div>
                    <div className="flex justify-between"><dt className="text-white/60">{tx("Reistijd")}</dt><dd className="font-semibold tabular-nums">{tx("{min} min", { min: VOORBEELD.reistijd })}</dd></div>
                  </dl>
                  <div className="mt-3 flex items-end justify-between border-t border-dashed border-white/15 pt-3">
                    <span className="text-sm text-white/60">{tx("Totaal")}</span>
                    <span className="font-display text-3xl font-bold tabular-nums text-money-bright md:text-4xl">{VOORBEELD.totaal}</span>
                  </div>
                </div>
              </div>
            </Kaart>
          </Reveal>

          {/* jij kiest: ja of nee */}
          <Reveal as="li" delay={80} className="sm:col-span-2">
            <Kaart className="border border-hair bg-white">
              <div className="flex h-full flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div className="max-w-xs">
                  <Tegel className="bg-mintwash text-yo-tealInk"><Icoon naam="keuze" /></Tegel>
                  <h3 className="mt-4 font-display text-lg font-semibold md:text-xl">{keuze.titel}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutralx-600">{keuze.tekst}</p>
                </div>
                <div aria-hidden className="w-full rounded-2xl bg-paper-soft p-3 md:max-w-[15rem]">
                  <p className="text-xs font-semibold text-ink">{tx("Nieuwe klus voor jou")}</p>
                  <p className="mt-0.5 text-[11px] text-neutralx-500">{tx("Bediening")} · {VOORBEELD.plaats}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <span className="rounded-full border border-hairstrong bg-white py-1.5 text-center text-xs font-semibold text-neutralx-600">{tx("Sla over")}</span>
                    <span className="rounded-full bg-brand-mint py-1.5 text-center text-xs font-bold text-ink">{tx("Reageer")}</span>
                  </div>
                </div>
              </div>
            </Kaart>
          </Reveal>

          {/* je geld op je eigen rekening */}
          <Reveal as="li" delay={160}>
            <Kaart className="flex flex-col border border-money/20 bg-money-soft/60">
              <Tegel className="bg-white text-money-ink"><Icoon naam="rekening" /></Tegel>
              <h3 className="mt-4 font-display text-lg font-semibold">{rekening.titel}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutralx-700">{rekening.tekst}</p>
              <div aria-hidden className="mt-auto pt-4">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 text-xs shadow-e1">
                  <span className="truncate text-neutralx-600">{tx("Bijgeschreven")} · NL•• 4821</span>
                  <span className="flex-shrink-0 font-bold tabular-nums text-money-ink">+ {VOORBEELD.totaal}</span>
                </div>
              </div>
            </Kaart>
          </Reveal>

          {/* je staat er niet alleen voor: de chat */}
          <Reveal as="li" delay={240}>
            <Kaart className="flex flex-col border border-brand-mint/30 bg-mintwash">
              <Tegel className="bg-white text-yo-tealInk"><Icoon naam="chat" /></Tegel>
              <h3 className="mt-4 font-display text-lg font-semibold">{chat.titel}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutralx-700">{chat.tekst}</p>
              <div aria-hidden className="mt-auto space-y-1.5 pt-4 text-xs">
                <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-ink shadow-e1">{tx("Waar meld ik me?")}</p>
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-yo-tealInk px-3 py-2 text-white">{tx("Bij de achteringang, tot zo!")}</p>
              </div>
            </Kaart>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}

function Kaart({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className={`h-full rounded-3xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-e3 md:p-6 ${className}`}>
      {children}
    </div>
  );
}

function Tegel({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`grid h-11 w-11 place-items-center rounded-xl ${className}`}>{children}</span>;
}

function Icoon({ naam }: { naam: WerkIcoon }) {
  const lijn = { stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      {naam === "geld" ? (
        <>
          <circle cx="12" cy="12" r="8" {...lijn} />
          <path d="M14.5 9.5a3 3 0 0 0-5 1.5c0 3 5 1.5 5 4.5a3 3 0 0 1-5 1M12 6.5v1.5M12 16v1.5" {...lijn} />
        </>
      ) : naam === "keuze" ? (
        <path d="M5 12l4 4 10-10" {...lijn} />
      ) : naam === "rekening" ? (
        <>
          <rect x="3" y="6" width="18" height="13" rx="2" {...lijn} />
          <path d="M3 10h18M7 15h4" {...lijn} />
        </>
      ) : (
        <path d="M5 5h14v10H9l-4 4V5Z" {...lijn} />
      )}
    </svg>
  );
}
