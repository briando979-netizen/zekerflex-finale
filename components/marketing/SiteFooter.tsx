import { getSiteT } from "@/lib/i18n/server";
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
import { WIN_PADEN, WIN_TALEN, WIN_TEKST } from "@/lib/marketing/werken-in-nederland";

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
  return (
    <footer className="hero-ink text-white">
      <div className="border-b border-white/10">
        <div className="shell flex flex-col gap-6 py-12 md:flex-row md:items-center md:justify-between">
          <div className="max-w-sm">
            <h2 className="font-display text-lg font-bold">{tx("Blijf op de hoogte")}</h2>
            <p className="mt-1.5 text-sm text-white/60">
              {tx("Af en toe een update over flexibel werk, de Wet DBA en het platform. Geen spam.")}
            </p>
          </div>
          <div className="w-full max-w-md">
            <SiteZinnen zinnen={NIEUWSBRIEF_ZINNEN}>
              <NewsletterSignup source="footer" />
            </SiteZinnen>
          </div>
        </div>
      </div>

      <h2 className="sr-only">{tx("Snel naar")}</h2>
      {/* 25 dec 2026 (eigenaar: "precies zo als Temper"): bovenaan alleen de kolommen; het logo, de sociale media en de
          app-knoppen staan in de onderste balk. De zin onder het logo (voettekst.slogan) heeft Temper niet en staat er niet meer. */}
      <div className={`shell grid gap-10 py-12 md:gap-12 md:py-16 ${kolommen.length >= 4 ? "md:grid-cols-2 lg:grid-cols-4" : kolommen.length === 3 ? "md:grid-cols-3" : kolommen.length === 2 ? "md:grid-cols-2" : ""}`}>
        {kolommen.map((col, i) => (
          <div key={`${col.titel}-${i}`}>
            {col.titel ? (
              <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-white/60">
                {col.titel}
              </h3>
            ) : null}
            {/* telefoon: links in twee kolommen, anders werd Platform alleen al twee schermen lang */}
            <ul className="mt-4 columns-2 gap-x-6 md:columns-1 md:space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href + l.label} className="mb-2.5 break-inside-avoid md:mb-0">
                  <Link
                    href={l.href}
                    className="text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {tx(l.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Werk per stad: stond als tien knoppen op de voorpagina en staat sinds 22 nov 2026 hier (gebruikersonderzoek, KAN WEG);
          zo houden de stadspagina's hun links (lib/seo-cities.ts) */}
      <nav aria-label={tx("Werk per stad")} className="border-t border-white/10">
        <div className="shell flex flex-wrap items-baseline gap-x-4 gap-y-2 py-5 text-sm">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-white/60">{tx("Werk per stad")}</span>
          {topSteden(STEDEN_IN_VOETTEKST).map((c) => (
            <Link key={c.slug} href={`/freelance-werk/${c.slug}`} className="text-white/70 transition-colors hover:text-white">
              {c.name}
            </Link>
          ))}
          <Link href="/freelance-werk" className="font-semibold text-white/85 transition-colors hover:text-white">
            {tx("Alle steden →")}
          </Link>
        </div>
      </nav>

      {/* Werken in Nederland in vijf talen (28 nov 2026, lib/marketing/werken-in-nederland.ts): zo vinden zoekmachines de
          versies in het Engels, Pools, Roemeens en Oekraïens. Een gewone <a>, zodat <html lang> bij de taal van de pagina hoort. */}
      <nav aria-label={tx("Werken in Nederland in andere talen")} className="border-t border-white/10">
        <div className="shell flex flex-wrap items-baseline gap-x-4 gap-y-2 py-5 text-sm">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-white/60">{tx("Werken in Nederland")}</span>
          {WIN_TALEN.map((t) => (
            <a key={t} href={WIN_PADEN[t]} hrefLang={t} lang={t} className="text-white/70 transition-colors hover:text-white">
              {WIN_TEKST[t].taalNaam}
            </a>
          ))}
        </div>
      </nav>

      {/* 25 dec 2026 (eigenaar: "zelfde als Temper"): geen blok met de registergegevens van Delaware en de KvK meer in de
          voettekst; die staan op /contact (lib/marketing/bedrijfsgegevens.ts), bereikbaar via "Contact" in de kolom ZekerFlex.
          Onderaan alleen nog het copyright, de telefoon, het mailadres en de juridische links. */}
      <div className="border-t border-white/10">
        <div className="shell flex flex-col items-start justify-between gap-3 py-6 text-xs text-white/65 lg:flex-row lg:items-center">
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
          <div className="flex flex-wrap gap-x-5 gap-y-1">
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
    </footer>
  );
}
