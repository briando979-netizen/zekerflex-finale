import { vt } from "@/lib/i18n/site";
import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { robotsVerborgen } from "@/lib/seo/verbergen";
import { env } from "@/lib/env";
import { Reveal } from "@/components/marketing/Reveal";
import { FaqList } from "@/components/marketing/primitives";
import { BranchShowcase } from "@/components/marketing/BranchShowcase";
import { AppDownload } from "@/components/marketing/AppDownload";
import { PaginaVideoBlok } from "@/components/marketing/PaginaVideoBlok";
import { KopClip } from "@/components/marketing/KopClip";
import { WerkStappen, WerkVoordelen } from "@/components/marketing/WerkUitleg";
import {
  BEDRIJVEN_HOME,
  WERK_AANMELDEN,
  WERK_FAQ,
  WERK_HERO,
  WERK_SLOT,
  WERK_STROOK,
  werkFaqJsonLd,
} from "@/lib/marketing/werk-home";

// ---------------------------------------------------------------------------
// De pagina voor flexwerkers, zzp'ers en uitzendkrachten (19 nov 2026). Dit is
// vrijwel de oude voorpagina ("Jouw tijd. Jouw werk. Jouw geld."), nu op een
// eigen adres: de nieuwe brede voorpagina ("wat ZekerFlex voor je doet") linkt
// hiernaartoe, zodat werkers en bedrijven hier alles over flexwerk terugvinden.
// Teksten: lib/marketing/werk-home.ts (dezelfde bron als de huidige home).
// ---------------------------------------------------------------------------

// vlag `publiek-alleen-flexwerk`: deze proefversie is dicht voor Google (noindex) zolang de echte voorpagina de flexwerk-home is
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: vt("Flexwerk, uitzendwerk en zzp-klussen | ZekerFlex"),
    description:
      vt("Kies zelf je klussen bij jou in de buurt. Je ziet vooraf wat je verdient, je checkt in met je telefoon en je geld komt op je eigen rekening. Gratis voor werkers, in 20 talen."),
    ...(await robotsVerborgen("/flexwerk")),
  };
}

// De gekozen achtergrond komt uit de opslag: zonder dit zou hij bij het bouwen worden vastgelegd (toen is er geen database).
export const revalidate = 60;

export default async function FlexwerkPage() {
  const tx = await getSiteT();
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: ldJson(werkFaqJsonLd()) }}
      />
      {/* ───────────────────────────────────────────────── opening */}
      <section className="relative isolate overflow-hidden bg-[#0C0E12] text-white">
        {/* telefoon: de foto als vlak bovenaan, de tekst eronder op donker; groter scherm: de tekst links op donker, de foto als strook
            rechts (een staande foto: zo blijft het gezicht heel en dichtbij genoeg) */}
        <div className="absolute inset-x-0 top-0 -z-10 h-[22rem] md:inset-y-0 md:left-auto md:h-auto md:w-[40%]">
          <Image
            src={WERK_HERO.foto}
            alt={tx(WERK_HERO.fotoAlt)}
            fill
            priority
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover object-[50%_18%] md:object-[50%_28%]"
          />
          {/* dezelfde foto, bewegend: ligt er precies overheen (zelfde uitsnede). De foto blijft het eerste beeld; laadt of speelt de
              video niet, dan zie je gewoon de foto. Zonder geluid, zonder knoppen, niet voor schermlezers (de foto heeft de tekst). */}
          <KopClip src={WERK_HERO.video} className="absolute inset-0 h-full w-full object-cover object-[50%_18%] md:object-[50%_28%]" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0C0E12] via-[#0C0E12]/30 via-40% to-transparent md:bg-gradient-to-r md:via-[#0C0E12]/40 md:via-25% md:to-50%" />
        </div>
        <div className="shell-4k relative pb-8 pt-[15rem] md:py-14 lg:py-16">
          <div className="max-w-xl md:max-w-sm lg:max-w-xl">
            <Link
              href={BEDRIJVEN_HOME}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/80 backdrop-blur transition hover:bg-white/15"
            >
              {tx(WERK_HERO.wissel.vraag)} <span className="text-brand-mint">{tx(WERK_HERO.wissel.knop)} →</span>
            </Link>
            <p className="eyebrow mt-5 text-brand-mint">{tx(WERK_HERO.eyebrow)}</p>
            <h1 className="fluid-hero mt-3 text-balance font-display font-bold">
              {tx(WERK_HERO.kop)}{" "}
              <span className="bg-gradient-to-r from-brand-mint to-[#8FF0C4] bg-clip-text text-transparent">{WERK_HERO.kopAccent}</span>
            </h1>
            <p className="fluid-lead mt-4 max-w-lg text-white/75">{tx(WERK_HERO.lead)}</p>
            <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
              <Link href={WERK_AANMELDEN} className="btn-mint text-base">
                {tx(WERK_HERO.knop)}
              </Link>
              <Link href="/klussen" className="btn-ghost-invert text-base">
                {WERK_HERO.knop2}
              </Link>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-white/70">
              {WERK_HERO.punten.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <Vink />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────── schuivende strook: de soorten werk (alleen CSS; staat stil bij "minder beweging") */}
      <nav aria-label={tx("Soorten werk")} className="overflow-hidden border-y border-white/10 bg-[#0C0E12] py-3">
        <ul className="marquee gap-3 pr-3">
          {[0, 1, 2, 3].map((ronde) =>
            WERK_STROOK.map((s) => (
              <li key={`${ronde}-${s.naam}`} aria-hidden={ronde > 0 ? true : undefined}>
                <Link
                  href={s.href}
                  tabIndex={ronde > 0 ? -1 : undefined}
                  className="inline-block whitespace-nowrap rounded-full border border-white/15 px-4 py-1.5 font-display text-sm font-semibold text-white/85 transition hover:border-brand-mint hover:text-brand-mint"
                >
                  {tx(s.naam)}
                </Link>
              </li>
            )),
          )}
        </ul>
      </nav>

      <PaginaVideoBlok id="home" />

      {/* ───────────────────────────────────────────────── branches (met het minimumuurloon) */}
      <BranchShowcase minRateCents={env.MIN_SHIFT_RATE_CENTS} />

      {/* ───────────────────────────────────────────────── zo werkt het (components/marketing/WerkUitleg.tsx) */}
      <WerkStappen tx={tx} />

      {/* het blok "Voor wie" (vier kaarten met een persoon die eruit stapt) is weg: 26 dec 2026, eigenaar */}

      {/* ───────────────────────────────────────────────── waarom */}
      <WerkVoordelen tx={tx} />

      {/* 22 nov 2026: het blok "Bekijk de app van binnen" (meekijken in een voorbeeldaccount) is weg: de voorbeeldaccounts zijn
          op 21 nov gewist. De app staat hieronder, met de weg naar de installatie. */}
      {/* ───────────────────────────────────────────────── de app */}
      <AppDownload />

      {/* ───────────────────────────────────────────────── vragen */}
      <section className="bg-paper">
        <div className="shell-4k grid gap-6 py-8 md:py-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:py-12">
          <Reveal>
            <p className="eyebrow">{tx("Veelgestelde vragen")}</p>
            <h2 className="fluid-h2 mt-3 font-display font-bold">{tx("Goed om te weten")}</h2>
          </Reveal>
          <Reveal delay={120}>
            <FaqList items={WERK_FAQ.map((f) => ({ q: tx(f.q), a: tx(f.a) }))} />
          </Reveal>
        </div>
      </section>

      {/* ───────────────────────────────────────────────── afsluiter */}
      <section className="relative isolate overflow-hidden hero-ink text-white">
        <div className="aurora" aria-hidden />
        <div className="shell-4k relative py-8 md:py-10 lg:py-12">
          <Reveal className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="fluid-h2 text-balance font-display font-bold">{tx(WERK_SLOT.kop)}</h2>
              <p className="fluid-lead mt-3 text-white/70">{tx(WERK_SLOT.lead)}</p>
            </div>
            <div className="flex flex-shrink-0 flex-wrap gap-3">
              <Link href={WERK_AANMELDEN} className="btn-mint text-base">
                {tx(WERK_HERO.knop)}
              </Link>
              <Link href={BEDRIJVEN_HOME} className="btn-ghost-invert text-base">
                {tx(WERK_HERO.wissel.knop)}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function Vink() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="flex-shrink-0 text-brand-mint">
      <path d="M5 12l5 5L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
