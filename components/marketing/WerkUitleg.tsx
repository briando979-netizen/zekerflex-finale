import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/marketing/Reveal";
import type { SiteT } from "@/lib/i18n/site";
import { WERK_AANMELDEN, WERK_HERO, WERK_STAPPEN } from "@/lib/marketing/werk-home";

// ---------------------------------------------------------------------------
// "Zo werkt het" voor werkzoekenden, op de voorpagina en op /flexwerk (26 dec 2026, eigenaar:
// "ziet er een beetje dood en saai uit en zo standaard"). 27 dec (eigenaar: "niet mooi, meer presenteren"): vier stappen,
// elk met een grote foto van iemand aan het werk (eigen beeld, public/marketing/foto) en daarop een stukje van de app.
// Die kaartjes zijn versiering (aria-hidden): de uitleg staat in de koppen en teksten eronder. Het voorbeeld klopt met
// zichzelf: 8 uur (14:00–22:00) × € 17,50 = € 140,00 (een voorbeeld, geen minimum: het bedrijf kiest het tarief zelf).
// Kleuren volgen hun betekenis: violet = verificatie, goud = geld, mint = doen.
// Het blok "Waarom ZekerFlex" (vier kaarten met voordelen) is op 27 dec weggehaald (eigenaar: "haal dit weg").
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
        <ol
          // een veegrij op de telefoon: ook met het toetsenbord te schuiven (axe: scrollable-region-focusable, 28 dec 2026)
          tabIndex={0}
          aria-label={tx("Zo werkt het")}
          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-mint -mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 pt-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:p-0 lg:mt-10 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {WERK_STAPPEN.map((s, i) => (
            <Reveal
              key={s.titel}
              as="li"
              delay={i * 110}
              className="group w-[78%] flex-none snap-start sm:w-auto max-sm:![transform:none] max-sm:![transition-delay:0ms]"
            >
              {/* tussen sm en lg twee aan twee: daar een lagere foto, anders werd dit blok op een tablet of kleine laptop erg lang (28 dec 2026) */}
              <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-white/5 sm:aspect-[4/3] lg:aspect-[4/5]">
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
