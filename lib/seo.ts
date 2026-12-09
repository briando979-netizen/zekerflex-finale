import { PLATFORM_NAAM } from "@/lib/platform/bedrijf";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
// Read APP_BASE_URL directly from process.env (not lib/env) so this module stays
// free of the full env-schema validation — it's imported by statically collected
// pages (layout, sitemap, robots, marketing) that run at build time without
// secrets present.
// The canonical public origin. In production a missing/broken APP_BASE_URL
// falls back to the real domain (not localhost) so a misconfigured build still
// emits correct canonicals / OG URLs / sitemap entries rather than poisoning
// the index with localhost. Dev keeps localhost.
const PRODUCTION_ORIGIN = "https://zekerflex.com";

function resolveAppBaseUrl(): string {
  const fallback = process.env.NODE_ENV === "production" ? PRODUCTION_ORIGIN : "http://localhost:3000";
  const raw = (process.env.APP_BASE_URL?.trim() || "").replace(/\/+$/, "");
  if (!raw) return fallback;
  try {
    // eslint-disable-next-line no-new
    new URL(raw);
    return raw;
  } catch {
    // Malformed value (e.g. a bare "/") would otherwise crash every
    // statically collected page (layout metadataBase, sitemap, robots) at
    // build time. Fall back rather than take the whole build down.
    return fallback;
  }
}

const APP_BASE_URL = resolveAppBaseUrl();

/**
 * Central SEO / site-identity constants. Everything that needs the canonical
 * public URL (metadata, sitemap, robots, OG images, JSON-LD) reads it from here
 * so a domain switch is a single env change (APP_BASE_URL).
 */
export const SITE = {
  name: "ZekerFlex",
  tagline: "zeker van je werk",
  url: APP_BASE_URL,
  locale: "nl_NL",
  description:
    "Het Nederlandse platform waar werknemers, flexwerkers en werkgevers elkaar vinden. Slim gematcht op reistijd en vakmatch, met flexibele uitbetaling en Wet DBA-risicosignalering.",
  shortDescription: "Flexwerk en klussen bij jou in de buurt. Gratis aanmelden, met of zonder KVK.",
  keywords: [
    // wat we zijn
    "freelance werk",
    "klussen in heel Nederland",
    "uitzendbureau",
    "klus plaatsen",
    "personeel inhuren",
    "zzp platform",
    "flexwerk platform",
    "uitzendbureau alternatief",
    "freelance opdrachten vinden",
    "klussen platform",
    "shifts app",
    "flexpool software",
    // zoekintentie — freelancers
    "zzp klus vinden",
    "freelance werk zonder tussenpersoon",
    "bijbaan direct uitbetaald",
    "zelfde dag uitbetaald werken",
    "werken zonder KVK",
    "uitzendkracht worden",
    "flexwerk in de buurt",
    // zoekintentie — werkgevers
    "zzp'er inhuren",
    "flexkrachten inhuren",
    "personeel inhuren horeca",
    "personeel inhuren retail",
    "uitzendkrachten inhuren",
    "tijdelijk personeel vinden",
    // compliance
    "Wet DBA proof",
    "modelovereenkomst zzp",
    "schijnzelfstandigheid voorkomen",
    "handhaving Wet DBA 2026",
    // uitbetaling en uitzendwerk (sinds 21 nov 2026 via aangesloten uitzendbureaus; ZekerFlex verloont zelf niet)
    "sneller uitbetaald zzp",
    "uitzendwerk zonder KVK",
    "werken via een uitzendbureau",
  ],
  twitter: "@zekerflex",
  email: "info@zekerflex.com",
  /** Zichtbaar telefoonnummer (nette weergave) + tel:-link. De AI-assistent neemt 24/7 op. */
  phone: "+31 970 102 51797",
  phoneHref: "tel:+3197010251797",
  // het bedrijf is opgericht op 5 nov 2026 (lib/marketing/bedrijfsgegevens.ts)
  foundingYear: "2026",
} as const;

/**
 * Social profiles. Swap in the real handles/URLs when the accounts exist —
 * the footer and schema.org `sameAs` read straight from here.
 */
export const SOCIALS: { name: string; href: string }[] = [
  { name: "Instagram", href: "https://www.instagram.com/zekerflex" },
  { name: "TikTok", href: "https://www.tiktok.com/@zekerflex" },
  { name: "YouTube", href: "https://www.youtube.com/@Zekerflex" },
  // 22 nov 2026 (eigenaar: "voeg alle links toe die we hebben"): de bedrijfsprofielen. Een persoonlijk LinkedIn-profiel hoort
  // hier niet: sameAs moet naar het bedrijf wijzen.
  { name: "Facebook", href: "https://www.facebook.com/zekerflex" },
  { name: "X", href: "https://x.com/ZekerFlexNL" },
  { name: "Threads", href: "https://www.threads.com/@zekerflex" },
  // 30 nov 2026 (eigenaar: "ik heb een Trustpilot-account geverifieerd"): het geclaimde bedrijfsprofiel, ook als sameAs
  { name: "Trustpilot", href: "https://nl.trustpilot.com/review/zekerflex.com" },
  // Add the LinkedIn company page here once it's live — for a B2B platform it's
  // the strongest `sameAs` signal for entity resolution:
  // { name: "LinkedIn", href: "https://www.linkedin.com/company/zekerflex" },
];

/**
 * Het Google Bedrijfsprofiel (4 nov 2026), op het plaats-id van Google. De kaartlink staat in `sameAs`, zodat
 * Google de site en het profiel als één bedrijf herkent; de reviewlink staat op de contactpagina.
 */
export const GOOGLE_PROFIEL = {
  kaart: "https://www.google.com/maps/search/?api=1&query=ZekerFlex&query_place_id=ChIJocGlj_NR36cRC0v8DBFVqgs",
  review: "https://search.google.com/local/writereview?placeid=ChIJocGlj_NR36cRC0v8DBFVqgs",
} as const;

/** App store links. Swap in the real listing URLs once the apps are published. */
/**
 * Purpose-specific contact addresses. All of these are aliases on the
 * zekerflex.com domain that forward to info@zekerflex.com; using the right one
 * keeps inbound mail sortable and lets us route later without touching code.
 * `uitzendbureau@` and `noreply@` are real mailboxes (see lib/env MAIL_*).
 */
export const CONTACTS = {
  general: "info@zekerflex.com",
  support: "support@zekerflex.com",
  privacy: "privacy@zekerflex.com",
  security: "security@zekerflex.com",
  facturen: "facturen@zekerflex.com",
  klachten: "klachten@zekerflex.com",
  sales: "sales@zekerflex.com",
  partners: "partners@zekerflex.com",
  pers: "media@zekerflex.com",
  werkenbij: "werkenbij@zekerflex.com",
  feedback: "feedback@zekerflex.com",
  uitzendbureau: "uitzendbureau@zekerflex.com",
  nieuwsbrief: "nieuwsbrief@zekerflex.com",
  bounces: "bounced@zekerflex.com",
} as const;

const ORG_ID = `${SITE.url}/#organization`;
const WEBSITE_ID = `${SITE.url}/#website`;

/** schema.org Organization block for the homepage <head>. */
export function organizationJsonLd(): Record<string, unknown> {
  const tel = SITE.phoneHref.replace(/^tel:/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE.name,
    legalName: PLATFORM_NAAM,
    url: SITE.url,
    logo: `${SITE.url}/icon.svg`,
    image: `${SITE.url}/opengraph-image`,
    slogan: SITE.tagline,
    description: SITE.description,
    email: SITE.email,
    telephone: tel,
    foundingDate: SITE.foundingYear,
    areaServed: { "@type": "Country", name: "Netherlands" },
    knowsLanguage: "nl-NL",
    address: { "@type": "PostalAddress", addressCountry: "NL" },
    // 22 nov 2026: ook het algemene adres (info@), zoals in de voettekst en op de contactpagina. Geen adres: we verzinnen er geen.
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        email: CONTACTS.general,
        telephone: tel,
        areaServed: "NL",
        availableLanguage: ["nl"],
      },
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: CONTACTS.support,
        telephone: tel,
        areaServed: "NL",
        availableLanguage: ["nl"],
      },
      {
        "@type": "ContactPoint",
        contactType: "sales",
        email: CONTACTS.sales,
        telephone: tel,
        areaServed: "NL",
        availableLanguage: ["nl"],
      },
    ],
    sameAs: [...SOCIALS.map((s) => s.href), GOOGLE_PROFIEL.kaart],
  };
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE.name,
    alternateName: "Zeker Flex",
    url: SITE.url,
    inLanguage: "nl-NL",
    publisher: { "@id": ORG_ID },
  };
}

/**
 * schema.org Service — what ZekerFlex actually offers, with the price points
 * spelled out so they're eligible for offer rich-results on brand + category
 * queries ("zzp platform kosten", "sneller uitbetaald zzp").
 */
export function serviceJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "ZekerFlex — matching, uren en uitbetaling voor flexwerk",
    serviceType: "Arbeidsbemiddeling en flexpool-software",
    provider: { "@id": ORG_ID },
    areaServed: { "@type": "Country", name: "Netherlands" },
    audience: [
      { "@type": "Audience", audienceType: "zzp'ers en freelancers" },
      { "@type": "Audience", audienceType: "flexwerkers en uitzendkrachten" },
      { "@type": "Audience", audienceType: "werkgevers en opdrachtgevers" },
    ],
    offers: [
      {
        "@type": "Offer",
        name: "Meedoen als freelancer of flexwerker",
        price: "0",
        priceCurrency: "EUR",
        description: "Gratis account, gratis matching. Je kiest zelf per dienst hoe snel je wordt uitbetaald.",
      },
      {
        "@type": "Offer",
        name: "Personeel inhuren als bedrijf",
        priceCurrency: "EUR",
        price: "3.50",
        unitText: "gewerkt uur",
        description: "€ 3,50 platformkosten per gewerkt uur, alleen als er daadwerkelijk iemand werkt. Voor personeel geen abonnement en geen opstartkosten.",
      },
    ],
  };
}

/** schema.org BreadcrumbList — pass an ordered [name, path] trail. */
export function breadcrumbJsonLd(trail: [name: string, path: string][]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: `${SITE.url}${path}`,
    })),
  };
}

/** Default OG/Twitter image — the file-convention route at app/opengraph-image.tsx. */
const OG_IMAGE = { url: `${SITE.url}/opengraph-image`, width: 1200, height: 630, alt: `${SITE.name} — ${SITE.tagline}` };

/**
 * Per-page canonical + full OpenGraph block. Next.js metadata merging REPLACES
 * a parent's `openGraph` object wholesale the moment a child segment declares
 * its own `openGraph` key — it does not deep-merge nested objects field by
 * field. Earlier this returned just `{ openGraph: { url } }`, which meant
 * every page spreading it (13 of them) silently clobbered the root layout's
 * og:type/og:image/og:site_name/og:locale with that single `url` field. Each
 * indexable page calls this with its own path (and optionally a page-specific
 * OG title/description) so the full block survives on every page, not just
 * the root.
 *
 * `fileImage: true` leaves `images` out, for a segment with its own
 * opengraph-image file: Next only uses that file when the page's metadata
 * doesn't set openGraph.images itself.
 */
export function canonical(
  path: string,
  og?: { title?: string; description?: string; image?: string; imageSize?: { width: number; height: number }; imageAlt?: string; fileImage?: boolean },
): { alternates: { canonical: string }; openGraph: Record<string, unknown> } {
  return {
    alternates: { canonical: path },
    openGraph: {
      url: `${SITE.url}${path}`,
      type: "website",
      siteName: SITE.name,
      locale: SITE.locale,
      ...(og?.fileImage
        ? {}
        : { images: [og?.image ? { url: og.image, width: og.imageSize?.width ?? 1200, height: og.imageSize?.height ?? 1200, alt: og.imageAlt ?? og.title ?? SITE.name } : OG_IMAGE] }),
      ...(og?.title ? { title: og.title } : {}),
      ...(og?.description ? { description: og.description } : {}),
    },
  };
}

/**
 * schema.org Product — one per active /shop/[slug] page, so individual
 * products are eligible for price/availability rich results in search.
 *
 * When a product has maat/kleur-varianten with their own prijs, a single
 * fixed `price` would mismatch what the page actually shows once a shopper
 * picks a variant — Google's structured-data rich results treat that
 * mismatch as invalid markup. So with >1 distinct variant price this emits
 * an AggregateOffer (lowPrice/highPrice) instead of one Offer; availability
 * also rolls up from the variants rather than a single stale stock number.
 */
export function productJsonLd(p: {
  name: string;
  description: string;
  slug: string;
  priceCents: number;
  inStock: boolean;
  imageUrl?: string | null;
  variants?: { priceCents: number | null; stock: number }[];
  /** verkoper op de marktplaats; zonder = ZekerFlex verkoopt zelf */
  sellerName?: string | null;
  /** goedgekeurde beoordelingen van echte kopers (lib/shop/beoordeling.ts); alleen meegeven als er minstens één is */
  beoordelingen?: {
    samenvatting: { gemiddelde: number; aantal: number };
    lijst: { naam: string; sterren: number; tekst: string; datum: string }[];
  };
}): Record<string, unknown> {
  const seller = p.sellerName ? { "@type": "Organization", name: p.sellerName } : { "@id": ORG_ID };
  const hasVariants = Boolean(p.variants && p.variants.length > 0);
  const prices = hasVariants ? p.variants!.map((v) => v.priceCents ?? p.priceCents) : [p.priceCents];
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const inStock = hasVariants ? p.variants!.some((v) => v.stock > 0) : p.inStock;
  const availability = inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";

  const offers =
    low === high
      ? {
          "@type": "Offer",
          url: `${SITE.url}/shop/${p.slug}`,
          priceCurrency: "EUR",
          price: (low / 100).toFixed(2),
          availability,
          seller,
        }
      : {
          "@type": "AggregateOffer",
          url: `${SITE.url}/shop/${p.slug}`,
          priceCurrency: "EUR",
          lowPrice: (low / 100).toFixed(2),
          highPrice: (high / 100).toFixed(2),
          offerCount: prices.length,
          availability,
          seller,
        };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.imageUrl ? (p.imageUrl.startsWith("http") ? p.imageUrl : `${SITE.url}${p.imageUrl}`) : `${SITE.url}/opengraph-image`,
    ...(p.sellerName ? {} : { brand: { "@type": "Brand", name: SITE.name } }),
    offers,
    ...(p.beoordelingen && p.beoordelingen.samenvatting.aantal > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: p.beoordelingen.samenvatting.gemiddelde.toFixed(1),
            reviewCount: p.beoordelingen.samenvatting.aantal,
            bestRating: 5,
            worstRating: 1,
          },
          review: p.beoordelingen.lijst.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.naam },
            datePublished: amsterdamDayKey(r.datum),
            reviewBody: r.tekst,
            reviewRating: { "@type": "Rating", ratingValue: r.sterren, bestRating: 5, worstRating: 1 },
          })),
        }
      : {}),
  };
}

/** schema.org FAQPage — mirrors the public assistant's canned answers. */
export function faqJsonLd(): Record<string, unknown> {
  const qa: [string, string][] = [
    [
      "Hoe snel word ik uitbetaald via ZekerFlex?",
      "Dat kies je zelf per dienst nadat je uren zijn goedgekeurd: betaalopdracht direct indienen (4% van de factuur), binnen 3 werkdagen indienen (2%) of gratis wachten tot de opdrachtgever afrekent (binnen 30 dagen). De bijschrijving bij een externe bank kan langer duren; je hoeft zelf geen factuur te sturen.",
    ],
    [
      "Wat kost ZekerFlex voor bedrijven?",
      "Voor personeel betalen bedrijven € 3,50 platformkosten per gewerkt uur en alleen als er daadwerkelijk iemand werkt, zonder abonnement of opstartkosten. Software zoals de horeca- of rijschoolpakketten werkt met een abonnement. Voor freelancers is meedoen gratis.",
    ],
    [
      "Hoe zit het met de Wet DBA?",
      "ZekerFlex legt afspraken vast en signaleert onder meer urenconcentratie, opeenvolgende weken en omzetafhankelijkheid. De feitelijke werkwijze blijft bepalend voor de beoordeling van de arbeidsrelatie.",
    ],
    [
      "Wie kan zich aanmelden?",
      "Zzp'ers met een KVK-inschrijving, flexwerkers en uitzendkrachten. Je doorloopt een korte identiteitsverificatie; bedrijven registreren hun organisatie en zetten daarna diensten uit.",
    ],
    [
      "Kan ik werken zonder KVK?",
      "Ja. Dan werk je als uitzendkracht via een aangesloten uitzendbureau. Het uitzendbureau is je werkgever en regelt je contract, loon, vakantiegeld en pensioen volgens zijn cao. In de ZekerFlex-app vraag je met één knop een uitzendcontract aan bij het bureau van de klus.",
    ],
  ];
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}
