import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/marketing/Reveal";
import type { SiteT } from "@/lib/i18n/site";
import { WERK_AANMELDEN, WERK_HERO, WERK_STAPPEN, WERK_VOORDELEN, type WerkIcoon } from "@/lib/marketing/werk-home";

// ---------------------------------------------------------------------------
// "Zo werkt het" en "Waarom ZekerFlex" voor werkzoekenden, op de voorpagina en op /flexwerk (26 dec 2026, eigenaar:
// "ziet er een beetje dood en saai uit en zo standaard"). 27 dec (eigenaar: "niet mooi, meer presenteren"): vier stappen,
// elk met een grote foto van iemand aan het werk (eigen beeld, public/marketing/foto) en daarop een stukje van de app.
// Die kaartjes zijn versiering (aria-hidden): de uitleg staat in de koppen en teksten eronder. Het voorbeeld klopt met
// zichzelf: 8 uur (14:00–22:00) × € 17,50 = € 140,00 (een voorbeeld, geen minimum: het bedrijf kiest het tarief zelf).
// Kleuren volgen hun betekenis: violet = verificatie, goud = geld, mint = doen.
// ---------------------------------------------------------------------------

const VOORBEELD = { tarief: "€ 17,50", totaal: "€ 140,00", uren: 8, tijd: "14:00–22:00", reistijd: 12, plaats: "Amsterdam" };

/** Eén foto per stap, in dezelfde volgorde als WERK_STAPPEN. Geen foto die al in de branches of de voorbeeld-app staat. */
const STAP_FOTO = [
  "/marketing/foto/campagne-crew-pauze.jpg",
  "/marketing/foto/campagne-fietsend.jpg",
  "/marketing/foto/campagne-terras.jpg",
  "/marketing/foto/campagne-patatpauze.jpg",
] as const;

export function WerkStappen({ tx }: { tx: SiteT }) {
  const kaarten = [<KaartProfiel key="p" tx={tx} />, <KaartKlus key="k" tx={tx} />, <KaartIngecheckt key="i" tx={tx} />, <KaartBetaald key="b" tx={tx} />];
  return (
    <section id="hoe-het-werkt" className="relative isolate scroll-mt-24 overflow-hidden hero-ink text-white">
      <div className="aurora" aria-hidden />
      <div className="shell-4k relative py-10 md:py-14 lg:py-20">
        <Reveal className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-brand-mint">{tx("Zo werkt het")}</p>
            <h2 className="fluid-h2 mt-3 text-balance font-display font-bold">{tx("In vier stappen aan het werk")}</h2>
          </div>
          <p className="max-w-sm text-sm text-white/60 md:text-right">{tx("Van aanmelden tot uitbetaling, alles in één app.")}</p>
        </Reveal>
        {/* Op de telefoon een veegrij (zoals de branches), vanaf sm een raster van twee, vanaf lg alle vier naast elkaar. */}
        <ol className="-mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 pt-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:p-0 lg:mt-10 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {WERK_STAPPEN.map((s, i) => (
            <Reveal
              key={s.titel}
              as="li"
              delay={i * 110}
              className="group w-[78%] flex-none snap-start sm:w-auto max-sm:![transform:none] max-sm:![transition-delay:0ms]"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-white/5">
                <Image
                  src={STAP_FOTO[i] ?? STAP_FOTO[0]}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 78vw"
                  className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.04]"
                />
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-ink/90 via-ink/40 to-transparent" />
                <div aria-hidden className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10" />
                <span
                  aria-hidden
                  className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-brand-mint font-display text-base font-bold text-ink shadow-[0_0_24px_rgba(79,224,160,0.45)]"
                >
                  {i + 1}
                </span>
                <div aria-hidden className="absolute inset-x-3 bottom-3 transition-transform duration-500 ease-out motion-safe:group-hover:-translate-y-1">
                  {kaarten[i]}
                </div>
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold md:text-xl">{tx(s.titel)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/70">{tx(s.tekst)}</p>
            </Reveal>
          ))}
        </ol>
        <Reveal delay={300} className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 lg:mt-10">
          <Link href={WERK_AANMELDEN} className="btn-mint text-base">
            {tx(WERK_HERO.knop)}
          </Link>
          <span className="text-sm text-white/60">{tx("Gratis voor werkers")}</span>
        </Reveal>
      </div>
    </section>
  );
}

/** Het witte kaartje op de foto: overal dezelfde vorm, zoals de kaarten in de app. */
function AppKaart({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl bg-white p-3 text-ink shadow-lift">{children}</div>;
}

function KaartProfiel({ tx }: { tx: SiteT }) {
  return (
    <AppKaart>
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-gradient-to-br from-brand-mint to-[#0E5C4A] font-display text-xs font-bold text-ink">
          SK
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Sanne K.</p>
          <p className="truncate text-[11px] text-neutralx-500">
            {tx("Bediening")} · {VOORBEELD.plaats}
          </p>
        </div>
      </div>
      <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-trust-soft px-2.5 py-1 text-[11px] font-semibold text-trust-ink">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {tx("ID gecontroleerd")}
      </span>
    </AppKaart>
  );
}

function KaartKlus({ tx }: { tx: SiteT }) {
  return (
    <AppKaart>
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
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1 text-[11px] text-neutralx-600">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className="flex-none">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
            <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="truncate">{tx("{min} min reizen", { min: VOORBEELD.reistijd })}</span>
        </span>
        <span className="flex-none rounded-full bg-brand-mint px-3.5 py-1.5 text-xs font-bold text-ink">{tx("Reageer")}</span>
      </div>
    </AppKaart>
  );
}

function KaartIngecheckt({ tx }: { tx: SiteT }) {
  return (
    <AppKaart>
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-mintwash text-[#0E5C4A]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <span className="relative flex h-2 w-2 flex-none">
              <span className="absolute inline-flex h-full w-full rounded-full bg-brand-mint opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-mint" />
            </span>
            <span className="truncate">{tx("Ingecheckt om {tijd}", { tijd: "14:02" })}</span>
          </p>
          <p className="truncate text-[11px] text-neutralx-500">Café De Kade · {VOORBEELD.plaats}</p>
        </div>
      </div>
    </AppKaart>
  );
}

function KaartBetaald({ tx }: { tx: SiteT }) {
  return (
    <AppKaart>
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-money-soft font-display text-base font-bold text-money-ink">€</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{tx("Uren goedgekeurd")}</p>
          <p className="truncate text-[11px] text-neutralx-500">{tx("{bedrag} naar je eigen rekening", { bedrag: VOORBEELD.totaal })}</p>
        </div>
        <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-brand-mint text-ink">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </AppKaart>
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
