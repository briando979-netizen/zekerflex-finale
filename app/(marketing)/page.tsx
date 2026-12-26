import { getSiteT } from "@/lib/i18n/server";
import { SiteTaalKiezer } from "@/components/marketing/SiteTaal";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { SITE } from "@/lib/seo";
import { seoMetadata } from "@/lib/ontwerp/seo-store";
import { env } from "@/lib/env";
import { Reveal } from "@/components/marketing/Reveal";
import { FaqList } from "@/components/marketing/primitives";
import { BranchShowcase } from "@/components/marketing/BranchShowcase";
import { AppDownload } from "@/components/marketing/AppDownload";
import { KopClip } from "@/components/marketing/KopClip";
import { WerkStappen, WerkVoordelen } from "@/components/marketing/WerkUitleg";
import {
  BEDRIJVEN_HOME,
  WERK_AANMELDEN,
  WERK_FAQ,
  WERK_HERO,
  WERK_SLOT,
  werkFaqJsonLd,
} from "@/lib/marketing/werk-home";
import { alleenFlexwerkAan } from "@/lib/seo/verbergen";

// ---------------------------------------------------------------------------
// De homepagina voor werkzoekenden (11 nov 2026). Wie zekerflex.com opent, ziet
// deze; de homepagina voor bedrijven (de vorige home) staat op /bedrijven, met
// "Ik zoek personeel" bovenaan en de schakelaar in de kop. Compact, zoals de
// eigenaar de home wil: de kop, de knoppen en het eerste beeld in één scherm.
// Teksten: lib/marketing/werk-home.ts.
// ---------------------------------------------------------------------------

// titel en omschrijving: de standaard in lib/ontwerp/seo.ts, of een eigen versie uit de Site-ontwerper (SEO)
export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata("/", { keywords: [...SITE.keywords] });
}

// De gekozen achtergrond komt uit de opslag: zonder dit zou hij bij het bouwen worden vastgelegd (toen is er geen database).
export const revalidate = 60;

export default async function WerkHomePage() {
  const tx = await getSiteT();
  // vlag `publiek-alleen-flexwerk`: de voorpagina blijft, maar de knop "Bekijk klussen" en de "Bezorgen"-chip (→ /klussen,
  // nu verborgen) vallen weg; de bezoeker gaat via "Maak gratis je profiel" naar het aanmelden.
  const alleenFlexwerk = await alleenFlexwerkAan().catch(() => false);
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
        {/* de taal kiezen op de telefoon en tablet: klein rechtsboven op de foto (in de tekst stond eerder een pil, die is weg) */}
        <div className="absolute right-4 top-4 z-10 xl:hidden">
          <SiteTaalKiezer pil />
        </div>
        <div className="shell-4k relative pb-8 pt-[15rem] md:py-14 lg:py-16">
          <div className="max-w-xl md:max-w-sm lg:max-w-xl">
            {/* de pil "Ben je een bedrijf? Ik zoek personeel" staat hier niet meer (21 nov, eigenaar); de schakelaar in de kopbalk doet dat */}
            <p className="eyebrow text-brand-mint">{tx(WERK_HERO.eyebrow)}</p>
            <h1 className="fluid-hero mt-3 text-balance font-display font-bold">
              {tx(WERK_HERO.kop)}{" "}
              <span className="bg-gradient-to-r from-brand-mint to-[#8FF0C4] bg-clip-text text-transparent">{tx(WERK_HERO.kopAccent)}</span>
            </h1>
            <p className="fluid-lead mt-4 max-w-lg text-white/75">{tx(WERK_HERO.lead)}</p>
            <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
              <Link href={WERK_AANMELDEN} className="btn-mint text-base">
                {tx(WERK_HERO.knop)}
              </Link>
              {!alleenFlexwerk && (
                <Link href="/klussen" className="btn-ghost-invert text-base">
                  {tx(WERK_HERO.knop2)}
                </Link>
              )}
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-white/70">
              {WERK_HERO.punten.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <Vink />
                  {tx(p)}
                </li>
              ))}
            </ul>
            {/* bedrijven vonden in het eerste scherm niets voor hen (gebruikersonderzoek 22 nov 2026, punt 10): één regel */}
            <p className="mt-5 text-sm text-white/70">
              {tx("Personeel nodig?")}{" "}
              <Link href="/klus-plaatsen" className="font-semibold text-brand-mint underline-offset-4 hover:underline">
                {tx("Plaats een klus →")}
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* de schuivende strook met soorten werk en de uitlegvideo staan hier niet meer (21 nov, eigenaar: "haal dit allemaal weg") */}

      {/* ───────────────────────────────────────────────── branches (met het minimumuurloon) */}
      {/* zonder de tien stadsknoppen: die staan sinds 22 nov 2026 in de voettekst ("Werk per stad") */}
      <BranchShowcase minRateCents={env.MIN_SHIFT_RATE_CENTS} steden={false} uitgelicht={4} />

      {/* ───────────────────────────────────────────────── zo werkt het (components/marketing/WerkUitleg.tsx) */}
      <WerkStappen tx={tx} />

      {/* het blok "Voor wie" (vier kaarten met een persoon die eruit stapt) is weg: 26 dec 2026, eigenaar */}

      {/* ───────────────────────────────────────────────── waarom */}
      <WerkVoordelen tx={tx} />

      {/* het blok "Zie het zelf" (uitleg over de app met een knop naar de demo) is weg: 26 dec 2026, eigenaar */}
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
