import { getSiteT } from "@/lib/i18n/server";
import type { SiteT } from "@/lib/i18n/site";
import Link from "next/link";
import { LogoGlyph } from "@/components/brand/Logo";
import { NewsletterSignup } from "@/components/marketing/NewsletterSignup";
import { SiteZinnen } from "@/components/marketing/SiteZinnen";
import { NIEUWSBRIEF_ZINNEN } from "@/lib/marketing/nieuwsbrief-teksten";
import { SocialLinks } from "@/components/marketing/SocialLinks";
import { CookieSettingsButton } from "@/components/marketing/CookieSettingsButton";
import { STANDAARD_VOETTEKST, voettekstZonderDubbel, type Voettekst } from "@/lib/ontwerp/menu";
import { topSteden } from "@/lib/seo-cities";
import { ZELF_VERWIJDEREN_AAN } from "@/lib/privacy/zelf-verwijderen";
import { AppStoreKnop, GooglePlayKnop } from "@/components/marketing/AppKnoppen";
import { SiteTaalKiezer } from "@/components/marketing/SiteTaal";
import { featureEnabled } from "@/lib/flags";
import { inAndroidApp, inIosApp } from "@/lib/app-mode-server";

/** Zoveel steden in de rij "Werk per stad" (zoals eerst op de voorpagina); het overzicht heeft ze allemaal. */
const STEDEN_IN_VOETTEKST = 10;
import { SITE } from "@/lib/seo";
import { isNietFlexwerkPad } from "@/lib/marketing/flexwerk-only";

// De kolommen en de zin onder het logo zijn te bewerken in Admin → Site-ontwerper → Menu
// (lib/ontwerp/menu.ts); zonder eigen versie is het de standaard daar.
// alleenFlexwerk: vlag `publiek-alleen-flexwerk` (de layout leest hem per request) — aan = de niet-flexwerk-links (shop,
// website maken, rijschool-/horecasoftware, producten, verkopen, developers, …) vallen uit de voettekst.
export async function SiteFooter({ voettekst = STANDAARD_VOETTEKST, alleenFlexwerk = false }: { voettekst?: Voettekst; alleenFlexwerk?: boolean }) {
  const tx = await getSiteT();
  const year = new Date().getFullYear();
  const zichtbaar = alleenFlexwerk
    ? voettekst.kolommen
        .map((col) => ({ ...col, links: col.links.filter((l) => !isNietFlexwerkPad(l.href)) }))
        .filter((col) => col.links.length > 0)
    : voettekst.kolommen;
  // elke link één keer; de telefoon en het mailadres staan al in de onderste regel (22 nov 2026)
  const kolommen = voettekstZonderDubbel(zichtbaar, [SITE.phoneHref, `mailto:${SITE.email}`]);
  // de app-knoppen (25 dec 2026, zoals bij Temper): niet in de apps zelf; de App Store-knop alleen met de vlag `iphone-appstore` aan
  const inApp = (await inAndroidApp()) || (await inIosApp());
  const appStore = !inApp && (await featureEnabled("iphone-appstore").catch(() => false));
  const kolomRaster = kolommen.length >= 4 ? "lg:grid-cols-4" : kolommen.length === 3 ? "lg:grid-cols-3" : kolommen.length === 2 ? "lg:grid-cols-2" : "";
  return (
    <footer className="hero-ink text-white">
      <h2 className="sr-only">{tx("Snel naar")}</h2>
      {/* 28 dec 2026 (eigenaar: "de footer moet anders, de home is veel te druk"): op de telefoon en de tablet is elke kolom een
          uitklapper, zodat de voettekst daar vijf regels is in plaats van een paar schermen links. Vanaf lg staan de kolommen open
          naast elkaar, zoals bij Temper (25 dec 2026). De links staan in beide gevallen in de pagina (zoekmachines). */}
      <div className="shell py-8 lg:py-14">
        <div className="divide-y divide-white/10 border-y border-white/10 lg:hidden">
          {kolommen.map((col, i) => (
            <details key={`${col.titel}-${i}`} className="group">
              <summary className={SAMENVATTING}>
                {col.titel || tx("Snel naar")}
                <Pijltje />
              </summary>
              <ul className="columns-2 gap-x-6 pb-4">
                {col.links.map((l) => (
                  <li key={l.href + l.label} className="mb-3 break-inside-avoid">
                    <Link href={l.href} className="text-sm text-white/75 transition-colors hover:text-white">
                      {tx(l.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          <details className="group">
            <summary className={SAMENVATTING}>
              {tx("Werk per stad")}
              <Pijltje />
            </summary>
            <StedenLinks tx={tx} className="flex flex-wrap gap-x-4 gap-y-3 pb-4 text-sm" />
          </details>
        </div>

        <div className={`hidden gap-12 lg:grid ${kolomRaster}`}>
          {kolommen.map((col, i) => (
            <div key={`${col.titel}-${i}`}>
              {col.titel ? <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-white/60">{col.titel}</h3> : null}
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="text-sm text-white/70 transition-colors hover:text-white">
                      {tx(l.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Werk per stad: stond als tien knoppen op de voorpagina en staat sinds 22 nov 2026 hier (gebruikersonderzoek, KAN WEG);
          zo houden de stadspagina's hun links (lib/seo-cities.ts). Op de telefoon zit de rij in de uitklapper hierboven. */}
      <nav aria-label={tx("Werk per stad")} className="hidden border-t border-white/10 lg:block">
        <div className="shell flex flex-wrap items-baseline gap-x-4 gap-y-2 py-5 text-sm">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-white/60">{tx("Werk per stad")}</span>
          <StedenLinks tx={tx} />
        </div>
      </nav>

      {/* De nieuwsbrief stond als een eigen blok bovenaan de voettekst, direct onder de afsluiter van elke pagina (dubbel); sinds
          28 dec 2026 één smalle rij onder de links. */}
      <div className="border-t border-white/10">
        <div className="shell grid gap-4 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] md:items-center md:gap-10">
          <div>
            <h2 className="font-display text-base font-bold">{tx("Blijf op de hoogte")}</h2>
            <p className="mt-1 text-sm text-white/65">
              {tx("Af en toe een update over flexibel werk, de Wet DBA en het platform. Geen spam.")}
            </p>
          </div>
          <SiteZinnen zinnen={NIEUWSBRIEF_ZINNEN}>
            <NewsletterSignup source="footer" />
          </SiteZinnen>
        </div>
      </div>

      {/* 25 dec 2026 (eigenaar: "dit mag weg"): geen rij "Werken in Nederland" met achttien talen meer. De pagina's zelf blijven:
          zoekmachines vinden ze via de sitemap (met hreflang naar elkaar) en llms.txt (lib/marketing/werken-in-nederland.ts). */}

      {/* 25 dec 2026 (eigenaar: "precies zo als Temper ... die talen ... en die apps ... en de socials"): links het logo en de
          taalkeuze ("Nederland (Nederlands)"), rechts de sociale media als losse iconen en de app-knoppen */}
      <div className="border-t border-white/10">
        <div className="shell flex flex-col gap-6 py-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <LogoGlyph size={32} tone="light" />
              <span className="font-display text-xl font-bold">{tx("ZekerFlex")}</span>
            </Link>
            <SiteTaalKiezer land={tx("Nederland")} />
          </div>
          <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
            <SocialLinks los />
            {inApp ? null : (
              <div className="flex flex-wrap gap-3">
                {appStore ? <AppStoreKnop /> : null}
                <GooglePlayKnop />
              </div>
            )}
          </div>
        </div>
      </div>
      {/* 25 dec 2026 (eigenaar: "zelfde als Temper"): geen blok met de registergegevens van Delaware en de KvK meer in de
          voettekst; die staan op /contact (lib/marketing/bedrijfsgegevens.ts), bereikbaar via "Contact" in de kolom ZekerFlex.
          Onderaan alleen nog het copyright, de telefoon, het mailadres en de juridische links; sinds 25 dec 2026 (eigenaar:
          "deze onder die app store en google play") helemaal onderaan, onder de balk met de app-knoppen. */}
      {/* Onder lg lopen de links over de hele breedte en lagen de vaste knoppen rechtsonder er helemaal onderaan
          overheen (27 dec 2026, eigenaar): chatknop bottom-5 + h-14 = 76 px, pijltje naar boven bottom-24 + h-11 = 140 px.
          pb-[152px] houdt de laatste regel daarboven; vanaf lg staan de knoppen naast de links. */}
      <div className="border-t border-white/10">
        <div className="shell flex flex-col items-start justify-between gap-3 pb-[152px] pt-6 text-xs text-white/65 lg:flex-row lg:items-center lg:pb-6">
          <div>
            <p>© {year} Zekerflex, Inc.</p>
            <p className="mt-1">
              {tx("Telefoon")}{" "}
              <a href={SITE.phoneHref} className="underline underline-offset-2 hover:text-white">
                {SITE.phone}
              </a>{" "}
              {tx("(de AI-assistent neemt dag en nacht op) · e-mail")}{" "}
              <a href={`mailto:${SITE.email}`} className="underline underline-offset-2 hover:text-white">
                {SITE.email}
              </a>
            </p>
          </div>
          {/* gap-y-2: regels van 16 px met 8 px ertussen, zodat je op een telefoon niet de verkeerde link raakt (WCAG 2.5.8) */}
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/voorwaarden" className="hover:text-white">
              {tx("Gebruiksvoorwaarden")}
            </Link>
            <Link href="/privacy" className="hover:text-white">
              {tx("Privacy policy")}
            </Link>
            <Link href="/cookiebeleid" className="hover:text-white">
              {tx("Cookiebeleid")}
            </Link>
            <CookieSettingsButton className="hover:text-white" />
            <Link href="/toegankelijkheid" className="hover:text-white">
              {tx("Toegankelijkheid")}
            </Link>
            <Link href="/dsa" className="hover:text-white">
              {tx("Digital Services Act")}
            </Link>
            <Link href="/verwerkersovereenkomst" className="hover:text-white">
              {tx("Verwerkersovereenkomst")}
            </Link>
            <Link href="/beveiliging" className="hover:text-white">
              {tx("Beveiliging")}
            </Link>
            <Link href="/copyright" className="hover:text-white">
              {tx("Copyright")}
            </Link>
            {/* zelf je account verwijderen staat uit (29 nov 2026, lib/privacy/zelf-verwijderen.ts) */}
            {ZELF_VERWIJDEREN_AAN && (
              <Link href="/account-verwijderen" className="hover:text-white">
                {tx("Account verwijderen")}
              </Link>
            )}
          </div>
        </div>
      </div>

    </footer>
  );
}

/** De kop van een uitklapper in de voettekst (telefoon en tablet). Groot genoeg om op te tikken (48 px hoog). */
const SAMENVATTING =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-mono text-xs uppercase tracking-[0.16em] text-white/80 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-mint [&::-webkit-details-marker]:hidden";

function Pijltje() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="flex-none transition-transform group-open:rotate-180">
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** De steden (lib/seo-cities.ts): in de uitklapper op de telefoon en als rij vanaf lg. */
function StedenLinks({ tx, className }: { tx: SiteT; className?: string }) {
  const links = (
    <>
      {topSteden(STEDEN_IN_VOETTEKST).map((c) => (
        <Link key={c.slug} href={`/freelance-werk/${c.slug}`} className="text-white/75 transition-colors hover:text-white">
          {c.name}
        </Link>
      ))}
      <Link href="/freelance-werk" className="font-semibold text-white/85 transition-colors hover:text-white">
        {tx("Alle steden →")}
      </Link>
    </>
  );
  return className ? <div className={className}>{links}</div> : links;
}
