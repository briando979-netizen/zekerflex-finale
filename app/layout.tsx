import { appleKaartSleutelStaat } from "@/lib/apple/kaart-env";
import type { Metadata, Viewport } from "next";
import { ldJson } from "@/lib/seo/json-ld";
import { Suspense } from "react";
import { headers } from "next/headers";
import "./fonts.css";
import "./globals.css";
import { FONT_PRELOADS, fontVariables } from "@/lib/fonts";
import { FontPreloads } from "@/components/ui/FontPreloads";
import { getLocale } from "@/lib/i18n/server";
import { taalRichting } from "@/lib/i18n/config";
import { winTaalVanPad } from "@/lib/marketing/werken-in-nederland";
import { buitenlandTaalVanPad } from "@/lib/seo-buitenland-stad";
import { AnalyticsBeacon } from "@/components/analytics/AnalyticsBeacon";
import { ServiceWorkerRegister } from "@/components/app/ServiceWorkerRegister";
import { KonamiEasterEgg } from "@/components/ui/KonamiEasterEgg";
import { Providers } from "@/components/ui/Providers";
import { CookieConsent } from "@/components/marketing/CookieConsent";
import { SITE, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { winterActief } from "@/lib/thema/winter";
import { liveOntwerpCss } from "@/lib/ontwerp/store";
import { activeSeason } from "@/lib/seasons/settings";
import { SeasonalLoader } from "@/components/seasons/SeasonalLoader";

const TITLE = `${SITE.name} — ${SITE.tagline}`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FCFCFA" },
    { media: "(prefers-color-scheme: dark)", color: "#0C0E12" },
  ],
  colorScheme: "light dark",
  // Lets fixed bars reach into the rounded-corner / home-indicator safe area
  // on iPad Pro and iPhone when installed as a standalone app.
  viewportFit: "cover",
};

const BASIS_METADATA: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: TITLE,
    template: `%s · ${SITE.name}`,
  },
  // standaard voor pagina's zonder eigen beschrijving (o.a. de juridische): op Google-lengte; SITE.description blijft voor JSON-LD
  description: "Het Nederlandse platform waar flexwerkers en werkgevers elkaar vinden: slim gematcht op reistijd en vak, met flexibele uitbetaling.",
  applicationName: SITE.name,
  keywords: [...SITE.keywords],
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  publisher: SITE.name,
  // No canonical here on purpose: Next merges metadata per route segment, so a
  // canonical set on the root layout would make every page declare itself a
  // duplicate of "/". Each indexable page sets its own via seo.ts `canonical()`.
  category: "business",
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    title: TITLE,
    description: SITE.shortDescription,
    url: SITE.url,
    siteName: SITE.name,
    type: "website",
    locale: SITE.locale,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: SITE.shortDescription,
    site: SITE.twitter,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  // Drop the Search Console / Bing tokens in via env (no rebuild-time secret) to
  // claim the property and get indexing coverage + query reports.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : {},
  },
  appleWebApp: {
    capable: true,
    title: SITE.name,
    statusBarStyle: "black-translucent",
  },
};

// Het icoon in het tabblad per verzoek (29 dec 2026, eigenaar): met kerstmuts in de winterperiode (lib/thema/winter.ts,
// 25 november t/m 31 december), daarna vanzelf weer zonder. Een vast app/icon.svg zou de muts het hele jaar laten staan
// (en wint van deze instelling), dus beide staan in public/.
export async function generateMetadata(): Promise<Metadata> {
  const icoon = winterActief() ? "/icon-winter.svg" : "/icon.svg";
  return { ...BASIS_METADATA, icons: { icon: icoon, shortcut: icoon, apple: "/icons/apple-touch-icon.png" } };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Read the per-request nonce the middleware set (lib/security/csp.ts). This
  // also opts every route into dynamic rendering — required, because a
  // statically prerendered page can't carry a fresh nonce on its inline
  // bootstrap scripts and the strict CSP would then block them.
  const kop = await headers();
  const nonce = kop.get("x-nonce") ?? undefined;
  // Runtime huisstijl: overschrijf de merkkleur-variabelen als de eigenaar ze
  // heeft aangepast (Admin → Huisstijl). Staat alles op standaard → null → geen
  // injectie, dus identieke look.
  // Sinds 4 nov komt die uit de Site-ontwerper (lib/ontwerp): kleuren, lettertypes en vormen.
  const brandingCss = await liveOntwerpCss().catch(() => null);
  // Feestversiering rond Nederlandse feestdagen (lib/seasons); op gewone dagen laadt er niets.
  const season = await activeSeason().catch(() => null);
  // Een pagina in een andere taal (Werken in Nederland, lib/marketing/werken-in-nederland.ts) krijgt die taal, ook zonder
  // taalkeuze: zo leest een zoekmachine of schermlezer de Poolse pagina als Pools. Het pad zet de middleware (x-pathname).
  // Zo ook de stadspagina's in het Duits en Engels (/de/arbeiten-in/…, /en/jobs-in/…, lib/seo-buitenland-stad.ts, 29 dec 2026).
  const taal = winTaalVanPad(kop.get("x-pathname")) ?? buitenlandTaalVanPad(kop.get("x-pathname")) ?? (await getLocale());
  return (
    <html lang={taal} dir={taalRichting(taal)} className={fontVariables} data-apple-kaart={appleKaartSleutelStaat() ? "1" : undefined}>
      <body>
        <FontPreloads hrefs={FONT_PRELOADS} />
        {brandingCss && (
          // eslint-disable-next-line react/no-danger
          <style nonce={nonce} dangerouslySetInnerHTML={{ __html: brandingCss }} />
        )}
        <script
          type="application/ld+json"
          nonce={nonce}
          // browsers blank the nonce attribute after load, so the client always sees ""
          suppressHydrationWarning
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: ldJson([organizationJsonLd(), websiteJsonLd()]),
          }}
        />
        <Providers>{children}</Providers>
        <CookieConsent />
        <Suspense fallback={null}>
          <AnalyticsBeacon />
        </Suspense>
        <ServiceWorkerRegister />
        <KonamiEasterEgg />
        <SeasonalLoader theme={season?.id ?? null} countdownTo={season?.countdownTo ?? null} preview />
      </body>
    </html>
  );
}
