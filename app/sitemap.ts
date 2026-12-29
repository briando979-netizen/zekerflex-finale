import type { MetadataRoute } from "next";
import { LEREN_PAD } from "@/lib/leren/klussen-krijgen";
import { LEREN_BEDRIJF_PAD } from "@/lib/leren/personeel-krijgen";
import { SITE } from "@/lib/seo";
import { GUIDES, POSTS } from "@/lib/kennis/content";
import { geplaatsteBerichten } from "@/lib/nieuws/store";
import { sitemapOnderwerpen } from "@/lib/community/store";
import { WHITEPAPERS } from "@/lib/kennis/whitepapers";
import { CITIES } from "@/lib/seo-cities";
import { SECTORS } from "@/lib/seo-sectors";
import { FUNCTIES, functiePad } from "@/lib/seo-functies";
import { BEDRIJFS_VRAGEN, vraagPad } from "@/lib/seo-vragen";
import { FREELANCE_BRANCHES, branchePad } from "@/lib/seo-freelance";
import { publicOpenShifts } from "@/lib/public-shifts";
import { eigenPaginas } from "@/lib/marketing/aanbod";
import { aanbodBeelden } from "@/lib/marketing/aanbod-beeld";
import { paginaLijst } from "@/lib/ontwerp/paginas-store";
import { isNietFlexwerkPad } from "@/lib/marketing/flexwerk-only";
import { alleenFlexwerkAan } from "@/lib/seo/verbergen";
import { WIN_PADEN, WIN_TALEN, winHreflang } from "@/lib/marketing/werken-in-nederland";
import { WERKEN_BIJ_GEWIJZIGD } from "@/lib/marketing/werken-bij";
import { uitzendPaden } from "@/lib/seo-uitzendbureau";
import { inhuurPaden } from "@/lib/seo-inhuren";
import { belgiePaden } from "@/lib/seo-belgie";
import { buitenlandPaden } from "@/lib/seo-buitenland-stad";

type Freq = "never" | "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly";

// Next maakte de sitemap één keer tijdens de build, zonder database: dan ontbraken open klussen (Google for Jobs),
// shopproducten en eigen pagina's (gemeten 4 nov: x-nextjs-cache HIT, lastmod = buildtijd). Met `revalidate = 600` kwam
// dat terug bij elke (her)start van de container: tien minuten lang de bouwversie (gemeten 13 nov: 343 regels, 0
// producten, pas na de herberekening 375), en op een dag met achttien uitrollen is dat uren. Daarom geen prerender meer
// (force-dynamic) en een eigen geheugencache van tien minuten: de eerste aanvraag na een start leest de database al.
export const dynamic = "force-dynamic";
export const CACHE_MS = 600_000;

interface SitemapGeheugen {
  sitemap?: { op: number; regels: MetadataRoute.Sitemap };
}
const g = globalThis as typeof globalThis & { __zfSitemap?: SitemapGeheugen };
const geheugen: SitemapGeheugen = (g.__zfSitemap ??= {});

// lastmod alleen waar we de echte datum kennen (artikel, product, klus, eigen pagina). Zonder datum laten we hem weg:
// "nu" gaf elke vaste pagina na elke uitrol en elke 10 minuten een nieuwe datum (gemeten 12 nov: 320 van 337 regels
// op het tijdstip van de uitrol), en een lastmod die altijd verandert negeert Google voor de hele site.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = geheugen.sitemap;
  if (c && Date.now() - c.op < CACHE_MS) return c.regels;
  const regels = await bouwSitemap();
  geheugen.sitemap = { op: Date.now(), regels };
  return regels;
}

async function bouwSitemap(): Promise<MetadataRoute.Sitemap> {
  const entry = (
    path: string,
    priority: number,
    changeFrequency: Freq,
    lastModified?: Date | string | null,
  ): MetadataRoute.Sitemap[number] => ({
    url: `${SITE.url}${path}`,
    ...(lastModified ? { lastModified: typeof lastModified === "string" ? new Date(lastModified) : lastModified } : {}),
    changeFrequency,
    priority,
  });

  const regels: MetadataRoute.Sitemap = [
    // Pillars
    entry("/", 1, "weekly"),
    entry("/bedrijven", 0.9, "weekly"),
    entry("/voor-freelancers", 0.9, "monthly"),
    // voor uitzendbureaus die hun klussen op ZekerFlex zetten (21 nov 2026, lib/uitzend/partners-kern.ts)
    entry("/uitzendpartner", 0.7, "monthly"),
    entry("/uitzendpartner/voorwaarden", 0.4, "monthly"),
    // de bemiddelingsvoorwaarden voor een klus in België (28 nov 2026, lib/belgie/klus-kern.ts)
    entry("/belgie/voorwaarden", 0.3, "monthly"),
    entry("/partners/uitzend", 0.6, "monthly"),
    entry("/starten-als-uitzendkracht", 0.8, "monthly"),
    // Werken in Nederland in elke taal van de pagina (28 en 30 nov 2026, lib/marketing/werken-in-nederland.ts), elk met hreflang naar de andere
    ...WIN_TALEN.map((t) => ({ ...entry(WIN_PADEN[t], 0.7, "monthly"), alternates: { languages: winHreflang(SITE.url) } })),
    entry("/nog-geen-18", 0.4, "monthly"),

    // Open klussen (Google for Jobs) + per-city landing pages
    entry("/klussen", 0.9, "hourly"),
    entry("/open-diensten", 0.8, "hourly"),
    entry("/freelance-werk", 0.9, "daily"),
    entry("/personeel-inhuren", 0.8, "weekly"),
    // freelancer of zzp'er inhuren (bedrijven) en freelance werk per branche (werkers), 10 dec 2026 (lib/seo-freelance.ts)
    entry("/freelancer-inhuren", 0.8, "weekly"),
    ...FREELANCE_BRANCHES.map((b) => entry(branchePad(b), 0.8, "daily")),
    ...CITIES.map((c) => entry(`/freelance-werk/${c.slug}`, 0.8, "daily")),
    ...CITIES.map((c) => entry(`/personeel-inhuren/${c.slug}`, 0.7, "weekly")),
    // "uitzendbureau <stad>" en "<branche> uitzendbureau" (lib/seo-uitzendbureau.ts), 28 dec 2026
    ...uitzendPaden().map((p) => entry(p, 0.7, "weekly")),
    // "<functie> inhuren": het overzicht en per functie (lib/seo-inhuren.ts), 28 dec 2026
    ...inhuurPaden().map((p) => entry(p, p === "/inhuren" ? 0.8 : 0.7, "monthly")),
    ...belgiePaden().map((p) => entry(p, p === "/belgie" ? 0.8 : 0.7, "weekly")),
    ...buitenlandPaden().map((p) => entry(p, 0.7, "weekly")),
    // bijbaan: het overzicht en per stad (lib/seo-bijbaan.ts), 22 nov 2026
    entry("/bijbaan", 0.8, "weekly"),
    ...CITIES.map((c) => entry(`/bijbaan/${c.slug}`, 0.7, "weekly")),
    // werken als …: het overzicht en per functie (lib/seo-functies.ts), 22 nov 2026
    entry("/werken-als", 0.8, "weekly"),
    ...FUNCTIES.map((f) => entry(functiePad(f), 0.7, "monthly")),
    // vragen van bedrijven: het overzicht en per vraag (lib/seo-vragen.ts), 22 nov 2026
    entry("/vragen", 0.7, "monthly"),
    ...BEDRIJFS_VRAGEN.map((v) => entry(vraagPad(v), 0.7, "monthly", v.bijgewerkt)),
    // Sector-landingspagina's (horeca, logistiek, schoonmaak, evenementen, retail) × steden
    ...SECTORS.flatMap((s) => [
      entry(`/${s.slug}`, 0.8, "weekly"),
      ...CITIES.map((c) => entry(`/${s.slug}/${c.slug}`, 0.7, "weekly")),
      entry(`/${s.workerSlug}`, 0.8, "weekly"),
      ...CITIES.map((c) => entry(`/${s.workerSlug}/${c.slug}`, 0.7, "weekly")),
    ]),
    ...(await publicOpenShifts({ take: 500 }).catch(() => [])).map((s) => entry(`/klussen/${s.id}`, 0.6, "daily", s.createdAt)),
    entry("/prijzen", 0.8, "monthly"),
    entry("/tarieven-overzicht", 0.7, "monthly"),
    // de vergelijkingen voor bedrijven die zoeken op een alternatief (30 nov 2026, lib/marketing/alternatief.ts)
    entry("/temper-alternatief", 0.7, "monthly"),
    entry("/youngones-alternatief", 0.7, "monthly"),
    entry("/nowjobs-alternatief", 0.7, "monthly"),

    // Het hele aanbod (lib/marketing/aanbod.ts) + de producten zonder eigen pagina elders
    entry("/aanbod", 0.9, "weekly"),
    // met de beelden van het product (echte schermen, foto) voor Google Afbeeldingen (16 nov)
    ...eigenPaginas().map((a) => {
      const beelden = aanbodBeelden(a).map((b) => `${SITE.url}${b.pad}`);
      return { ...entry(`/aanbod/${a.slug}`, 0.7, "monthly"), ...(beelden.length ? { images: beelden } : {}) };
    }),
    // De community (22 nov 2026, lib/community): het overzicht, de huisregels en elk zichtbaar onderwerp met minstens één
    // reactie (een onderwerp zonder reacties is nog noindex)
    entry("/community", 0.6, "daily"),
    entry("/community/regels", 0.3, "yearly"),
    ...(await sitemapOnderwerpen().catch(() => [])).map((o) => entry(o.pad, 0.5, "weekly", o.laatsteOp)),
    // De nieuwsroom: de lijst en elk geplaatst bericht (lib/nieuws)
    entry("/nieuws", 0.7, "daily"),
    ...(await geplaatsteBerichten()).map((b) => entry(`/nieuws/${b.slug}`, 0.5, "monthly", b.geplaatst ?? b.gemaakt)),
    // Eigen pagina's uit de Site-ontwerper (/p/<slug>): alleen live en niet op "niet in Google"
    ...(await paginaLijst().catch(() => []))
      .filter((p) => p.live && !p.live.noindex)
      .flatMap((p) => [
        entry(`/p/${p.slug}`, 0.6, "weekly", p.gepubliceerd),
        // en de vertalingen (/p/<slug>/<taal>)
        ...Object.keys(p.liveVertalingen ?? {}).map((t) => entry(`/p/${p.slug}/${t}`, 0.5, "weekly", p.gepubliceerd)),
      ]),

    // Los aanbod voor bureaus
    entry("/voor-bureaus", 0.7, "monthly"),
    entry("/intercedenten", 0.7, "monthly"),
    entry("/sales-partner", 0.6, "monthly"),
    // de gids "Zo krijg je klussen via een platform" (lib/leren/klussen-krijgen.ts), 18 nov 2026
    entry(LEREN_PAD, 0.7, "monthly"),
    entry(LEREN_BEDRIJF_PAD, 0.7, "monthly"),

    entry("/app", 0.6, "monthly"),
    entry("/demo", 0.6, "monthly"),
    entry("/rekentools", 0.7, "monthly"),
    entry("/rekentools/zzp-uurtarief-berekenen", 0.8, "monthly"),
    entry("/rekentools/kosten-uitzendkracht-berekenen", 0.8, "monthly"),
    entry("/rekentools/wet-dba-check", 0.8, "monthly"),
    // XR Vision: spullen scannen met de camera en de waarde zien (27 dec 2026)
    entry("/vision", 0.6, "monthly"),
    entry("/rekentools/btw-nummer-check", 0.8, "monthly"),
    entry("/klus-plaatsen", 0.8, "monthly"),
    entry("/over-ons", 0.6, "monthly"),
    // de vacatures van ZekerFlex zelf (lib/marketing/werken-bij.ts), 26 dec 2026; met de datum van de laatste echte wijziging
    entry("/werken-bij", 0.6, "weekly", WERKEN_BIJ_GEWIJZIGD),
    entry("/werken-bij/verkoper", 0.7, "weekly", WERKEN_BIJ_GEWIJZIGD),
    entry("/werken-bij/telefonisch-verkoper", 0.7, "weekly", WERKEN_BIJ_GEWIJZIGD),
    entry("/beveiliging", 0.5, "monthly"),
    entry("/contact", 0.5, "yearly"),
    entry("/links", 0.4, "monthly"),
    entry("/developers", 0.6, "monthly"),
    entry("/developers/authenticatie", 0.5, "monthly"),
    entry("/developers/api", 0.6, "monthly"),
    entry("/developers/webhooks", 0.5, "monthly"),
    entry("/developers/afspraken", 0.5, "monthly"),
    entry("/developers/voorbeelden", 0.5, "monthly"),
    entry("/developers/wijzigingen", 0.4, "monthly"),

    // Knowledge hub — the long-tail keyword surface
    entry("/kennis", 0.7, "weekly"),
    entry("/kennis/wet-dba", 0.8, "monthly"),
    entry("/zzp-inhuren-2027", 0.8, "monthly"),
    entry("/kennis/werkgevers", 0.7, "monthly"),
    entry("/kennis/faq", 0.6, "monthly"),
    entry("/kennis/blog", 0.6, "weekly"),
    entry("/kennis/whitepapers", 0.6, "monthly"),
    entry("/uitleg", 0.5, "monthly"),
    entry("/uitleg/videos", 0.5, "monthly"),
    entry("/rekentools/platformkosten-berekenen", 0.6, "monthly"),
    entry("/nieuwsbrief", 0.4, "monthly"),
    ...GUIDES.map((g) => entry(`/kennis/${g.slug}`, 0.6, "monthly", g.updated)),
    ...POSTS.map((p) => entry(`/kennis/blog/${p.slug}`, 0.5, "yearly", p.date)),
    ...WHITEPAPERS.map((w) => entry(`/kennis/whitepapers/${w.slug}`, 0.5, "monthly", w.updated)),

    // Status + legal
    entry("/status", 0.4, "daily"),
    entry("/dsa", 0.3, "yearly"),
    entry("/privacy", 0.3, "yearly"),
    entry("/voorwaarden", 0.3, "yearly"),
    entry("/voorwaarden/snelle-uitbetaling", 0.3, "yearly"),
    entry("/cookiebeleid", 0.3, "yearly"),
    entry("/copyright", 0.3, "yearly"),
    // één canonieke inlogpagina (22 nov 2026): Google zag 45 varianten met ?callbackUrl als dubbel
    entry("/login", 0.3, "yearly"),
    entry("/toegankelijkheid", 0.3, "yearly"),
    entry("/verwerkersovereenkomst", 0.3, "yearly"),
  ];

  // Vlag `publiek-alleen-flexwerk`: de verborgen pagina's (developers, de klussenkaart, de partnerpagina's, /aanbod, …)
  // vallen uit de sitemap. Ze blijven bestaan en bereikbaar via een directe link. De shop, de apps en de online-tools zijn
  // sinds 22 nov 2026 helemaal weg (next.config.mjs stuurt ze door).
  if (await alleenFlexwerkAan().catch(() => false)) {
    return regels.filter((r) => !isNietFlexwerkPad(r.url.slice(SITE.url.length)));
  }
  return regels;
}
