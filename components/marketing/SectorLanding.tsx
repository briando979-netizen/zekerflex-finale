import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { CITIES, type City } from "@/lib/seo-cities";
import { SECTORS, inhurenHubKop, inhurenKop, personeelNaam, werkHubKop, werkKop, type Sector } from "@/lib/seo-sectors";
import { BedrijfsVragen } from "@/components/marketing/VraagLanding";
import { sectorFoto } from "@/lib/marketing/fotos";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { SnelAanvraagBlok } from "@/components/marketing/SnelAanvraagBlok";
import { LinkRij, StadBlok, StadCijfers, Voordelen } from "@/components/marketing/StadCijfers";
import { breadcrumbJsonLd } from "@/lib/seo";
import { klusUrl } from "@/lib/klusconcept/concept";
import { UITZEND_WERKER, sectorStadPagina, sectorWerkStadPagina, type StadPagina, type Vraag } from "@/lib/seo-stad-pagina";
import { WERKEN_ALS_PAD, functieLink, functiesVan } from "@/lib/seo-functies";
import { branchePad, freelanceBrancheVoorSector } from "@/lib/seo-freelance";
import { HUB_PRIJS, VERGELIJK_PAD, VERGELIJKING, hubFaq, hubKosten, hubKoppen, hubStappen, hubWaarom } from "@/lib/seo-sector-hub";

// Shared template that renders a sector's hub + per-city landing pages from the
// SECTORS config. Each page combines sector copy with the city's real local
// context, so the set reads as unique pages, not spun duplicates.
// 22 nov 2026: de koppen zoals mensen zoeken (lib/seo-sectors.ts: werkKop, inhurenKop), op de stadspagina's de eigen
// tekst van die stad (lib/seo-cities.ts: local) en links naar de andere branches in dezelfde stad, en geen belofte meer
// over hoe snel een klus gevuld is of hoe snel iemand betaald wordt.
// 22 nov 2026 (later): de stadspagina's komen uit lib/seo-stad-pagina.ts, met de cijfers van het CBS per stad, de
// steden die het dichtst bij liggen en eigen vragen; de algemene uitleg en vragen staan op het overzicht van de branche.

const low = (s: Sector) => s.label.toLowerCase();

// ---- metadata: in lib/seo-sector-meta.ts (puur, te testen); hier doorgegeven voor de paginabestanden ----
export { sectorCityMetadata, sectorHubMetadata, sectorWorkerCityMetadata, sectorWorkerHubMetadata } from "@/lib/seo-sector-meta";

const faqJsonLd = (faq: Vraag[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

// One line under the hero buttons that points at the matching free rekentool.
function ToolHint({ worker = false }: { worker?: boolean }) {
  return worker ? (
    <p className="mt-5 text-sm text-neutralx-600">
      Werk je als zzp&apos;er?{" "}
      <Link href="/rekentools/zzp-uurtarief-berekenen" className="font-semibold text-brand-600 underline">
        Bereken welk uurtarief je nodig hebt
      </Link>
    </p>
  ) : (
    <p className="mt-5 text-sm text-neutralx-600">
      Wat kost een flexkracht tegenover een uitzendbureau?{" "}
      <Link href="/rekentools/kosten-uitzendkracht-berekenen" className="font-semibold text-brand-600 underline">
        Reken het uit
      </Link>
    </p>
  );
}

// ---- de delen van een stadspagina (lib/seo-stad-pagina.ts) ----------------

/** De knoppen en de regel met de rekentool onder de kop (de kop zelf, de h1, staat in de pagina). */
function StadKnoppen({ p }: { p: StadPagina }) {
  const [eerste, tweede] = p.knoppen;
  return (
    <>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href={eerste.href} className="btn-primary">
          {eerste.label}
        </Link>
        <Link href={tweede.href} className="btn-ghost">
          {tweede.label}
        </Link>
      </div>
      <p className="mt-5 text-sm text-neutralx-600">
        {p.hint.tekst}{" "}
        <Link href={p.hint.link.href} className="font-semibold text-brand-600 underline">
          {p.hint.link.label}
        </Link>
      </p>
    </>
  );
}

function StadVragen({ p }: { p: StadPagina }) {
  return (
    <>
      <SectionHead eyebrow="Veelgestelde vragen" title={p.faqKop} />
      <div className="mt-8 max-w-3xl">
        <FaqList items={p.faq} />
        <p className="mt-4 text-sm">
          <Link href={p.meer.href} className="font-semibold text-brand-600 hover:underline">
            {p.meer.label}
          </Link>
        </p>
      </div>
      {p.rijen.map((r) => (
        <LinkRij key={r.kop} kop={r.kop} links={r.links} />
      ))}
    </>
  );
}

// ---- hub page -------------------------------------------------------------
// 30 nov 2026: het overzicht voor bedrijven is een echte pagina geworden (lib/seo-sector-hub.ts): per functie uitleg, zo werkt het,
// wat het kost met een rekenvoorbeeld, een eerlijke vergelijking, waarom ZekerFlex en veelgestelde vragen. De lijst steden en de
// andere branches staan er nog, onder de uitleg.
const KAART = "rounded-2xl border border-hair bg-white p-5";

function HubKosten({ s }: { s: Sector }) {
  const kosten = hubKosten(s);
  if (!kosten) return null;
  return (
    <>
      <div className="mt-8 max-w-3xl rounded-2xl border border-hair bg-white p-5 md:p-6">
        <h3 className="font-display text-lg font-bold text-ink">Rekenvoorbeeld</h3>
        <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{kosten.voorbeeld}</p>
        <dl className="mt-4 divide-y divide-hair text-sm">
          {kosten.regels.map((r) => (
            <div key={r.label} className={`flex items-baseline justify-between gap-4 py-2 ${r.totaal ? "font-semibold text-ink" : "text-neutralx-700"}`}>
              <dt>{r.label}</dt>
              <dd className="whitespace-nowrap tabular-nums">{r.bedrag}</dd>
            </div>
          ))}
        </dl>
      </div>
      {kosten.noten.map((n) => (
        <p key={n} className="mt-4 max-w-3xl leading-relaxed text-neutralx-600">
          {n}
        </p>
      ))}
    </>
  );
}

function HubVergelijking() {
  return (
    <>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="mb-2 text-left font-semibold text-ink">ZekerFlex, uitzendbureau en zelf werven naast elkaar</caption>
          <thead>
            <tr className="border-b border-hairstrong text-neutralx-500">
              {VERGELIJKING.kolommen.map((k) => (
                <th key={k} scope="col" className="py-2 pr-4 align-bottom font-medium">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VERGELIJKING.rijen.map((r) => (
              <tr key={r[0] ?? ""} className="border-b border-hair align-top">
                {r.map((cel, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="py-3 pr-4 font-semibold text-ink">
                      {cel}
                    </th>
                  ) : (
                    <td key={i} className="py-3 pr-4 text-neutralx-700">
                      {cel}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-3xl leading-relaxed text-neutralx-600">{VERGELIJKING.noot}</p>
      <p className="mt-3 text-sm">
        <Link href={VERGELIJK_PAD} className="font-semibold text-brand-600 hover:underline">
          Lees de uitgebreide vergelijking
        </Link>
      </p>
    </>
  );
}

export function SectorHub({ sector: s }: { sector: Sector }) {
  const faq = hubFaq(s);
  const k = hubKoppen(s);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([breadcrumbJsonLd([["Home", "/"], [inhurenHubKop(s), `/${s.slug}`]]), faqJsonLd(faq)]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(s.key, 0)}>
        <SectionHead
          kop="h1"
          eyebrow={`${s.label} · voor bedrijven`}
          title={`${inhurenHubKop(s)}, door heel Nederland`}
          intro={`Uitval, no-shows of ${s.peak}? Plaats een klus en ZekerFlex deelt hem met geverifieerde ${s.roles} in de buurt van je locatie. ${HUB_PRIJS}`}
        />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={klusUrl({ sector: s.key })} className="btn-primary">
            Gratis klus plaatsen
          </Link>
          <Link href="/demo" className="btn-ghost">
            Demo aanvragen
          </Link>
        </div>
        <ToolHint />
        </HeroMetFoto>
        {/* 22 dec 2026: direct onder de kop de lichte weg: laat je nummer achter, zonder klus samen te stellen */}
        <div className="mt-10">
          <SnelAanvraagBlok bron={`/${s.slug}`} functie={s.label} />
        </div>
      </Section>
      {s.rollen && s.rollen.length > 0 ? (
        <Section tone="soft">
          <SectionHead eyebrow={k.rollen.eyebrow} title={k.rollen.titel} intro={k.rollen.intro} />
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {s.rollen.map((r) => (
              <li key={r.titel} className={KAART}>
                <h3 className="font-display text-lg font-bold text-ink">{r.titel}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{r.tekst}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-neutralx-600">
            Het richttarief per functie staat in het{" "}
            <Link href="/tarieven-overzicht" className="font-semibold text-brand-600 hover:underline">
              tarievenoverzicht
            </Link>
            .
          </p>
        </Section>
      ) : null}
      <Section>
        <SectionHead eyebrow={k.stappen.eyebrow} title={k.stappen.titel} intro={k.stappen.intro} />
        <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {hubStappen().map((st, i) => (
            <li key={st.titel} className={KAART}>
              <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 font-display font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{st.titel}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{st.tekst}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <Link href={klusUrl({ sector: s.key })} className="btn-primary">
            Gratis klus plaatsen
          </Link>
        </div>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow={k.kosten.eyebrow} title={k.kosten.titel} intro={k.kosten.intro} />
        <HubKosten s={s} />
        <p className="mt-4 text-sm text-neutralx-600">
          Alle tarieven en de korting bij veel uren staan op{" "}
          <Link href="/prijzen" className="font-semibold text-brand-600 hover:underline">
            Prijzen
          </Link>
          . Zelf rekenen kan met de{" "}
          <Link href="/rekentools/platformkosten-berekenen" className="font-semibold text-brand-600 hover:underline">
            platformkosten-rekentool
          </Link>
          .
        </p>
      </Section>
      <Section>
        <SectionHead eyebrow={k.vergelijking.eyebrow} title={k.vergelijking.titel} intro={k.vergelijking.intro} />
        <HubVergelijking />
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow={k.waarom.eyebrow} title={k.waarom.titel} intro={k.waarom.intro} />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hubWaarom().map(([titel, tekst]) => (
            <li key={titel} className={KAART}>
              <h3 className="font-display font-bold text-ink">{titel}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{tekst}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section>
        <h2 className="font-display text-xl font-bold text-ink">{inhurenKop(s)} per stad</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {CITIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/${s.slug}/${c.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">{s.label} personeel {c.name}</span>
                <span className="block text-xs text-neutralx-500">{s.rolesShort}</span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mt-14 font-display text-lg font-bold text-ink">Andere sectoren</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {SECTORS.filter((x) => x.slug !== s.slug).map((x) => (
            <li key={x.slug}>
              <Link href={`/${x.slug}`} className="inline-block rounded-full border border-hairstrong bg-white px-3 py-1 text-sm text-neutralx-700 hover:border-brand-500">
                {x.label}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={`Vragen over ${inhurenHubKop(s).toLowerCase()}`} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={faq} />
          {/* 22 nov 2026: de antwoordpagina's voor bedrijven (lib/seo-vragen.ts), die van deze branche eerst */}
          <BedrijfsVragen branche={s.key} />
        </div>
      </Section>
      <CtaBand
        title="Vandaag nog een kracht nodig?"
        body="Plaats je klus in een paar minuten — je betaalt alleen voor gewerkte uren."
        primaryHref={klusUrl({ sector: s.key })}
        primaryLabel="Klus plaatsen"
        secondaryHref="/personeel-inhuren"
        secondaryLabel="Alle sectoren"
      />
    </>
  );
}

// ---- city page ------------------------------------------------------------
export function SectorCity({ sector: s, city: c }: { sector: Sector; city: City }) {
  const p = sectorStadPagina(s, c);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([
              ["Home", "/"],
              [inhurenHubKop(s), `/${s.slug}`],
              [`${s.label} ${c.name}`, `/${s.slug}/${c.slug}`],
            ]),
            {
              "@context": "https://schema.org",
              "@type": "Service",
              name: `${inhurenKop(s)} in ${c.name}`,
              serviceType: s.serviceType,
              provider: { "@type": "Organization", name: "ZekerFlex" },
              areaServed: { "@type": "City", name: c.name },
              offers: { "@type": "Offer", price: "3.50", priceCurrency: "EUR", description: "Platformfee per gewerkt uur" },
            },
            faqJsonLd(p.faq),
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(s.key, c.slug)}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
          <StadKnoppen p={p} />
        </HeroMetFoto>
        {/* 22 dec 2026: direct onder de kop de lichte weg: laat je nummer achter, zonder klus samen te stellen */}
        <div className="mt-10">
          <SnelAanvraagBlok bron={`/${s.slug}/${c.slug}`} plaats={c.name} functie={s.label} />
        </div>
        {p.cijfers ? <StadCijfers blok={p.cijfers} /> : null}
        <Voordelen lijst={p.voordelen} />
        <StadBlok kop={p.stad.kop} tekst={p.stad.tekst} />
      </Section>
      <Section tone="soft">
        <StadVragen p={p} />
      </Section>
      <CtaBand {...p.cta} />
    </>
  );
}

// ===========================================================================
// Werker-kant: vacature-/flexwerk-pagina's om de aanbodkant organisch te vullen.
// ===========================================================================

const workerFaq = (s: Sector): Vraag[] => [
  {
    q: "Heb ik een KVK nodig?",
    a: "Niet per se. Als zzp'er heb je een Nederlands KVK-nummer of een geldig EU-btw-nummer nodig (we controleren het in VIES). Heb je geen van beide, dan werk je als uitzendkracht via een aangesloten uitzendbureau. Dat bureau is dan je werkgever en regelt je contract, loon en pensioen volgens zijn cao.",
  },
  {
    q: "Wanneer word ik betaald?",
    a: "Als zzp'er kies je dat zelf: gratis wachten tot de opdrachtgever betaalt (binnen 30 dagen), of eerder tegen een kleine fee. Als uitzendkracht betaalt het uitzendbureau je loon, met een loonstrook.",
  },
  {
    q: "Kan ik zelf kiezen wanneer ik werk?",
    a: `Ja. Je ziet open ${s.label.toLowerCase()}-diensten in de buurt en pakt alleen wat jou uitkomt — avonden, weekenden of structureel.`,
  },
  UITZEND_WERKER,
  ...(s.vragen ?? []),
];

function workerBenefits(s: Sector): [string, string][] {
  return [
    ["Kies je eigen diensten", `Je ziet open ${low(s)}-diensten in de buurt en pakt alleen wat jou uitkomt.`],
    ["Vooraf weten wat je verdient", "Bij elke dienst zie je het uurtarief en de reistijd. Als zzp'er kies je zelf hoe snel je geld op je rekening staat."],
    ["Met of zonder KVK", "Werk als zzp'er met een KVK-nummer of EU-btw-nummer, of als uitzendkracht via een aangesloten uitzendbureau — dat bureau regelt je loon, pensioen en cao."],
  ];
}

/** Wat het werk inhoudt (lib/seo-sectors.ts: werkUitleg). */
function WerkBlok({ kop, tekst, link }: { kop: string; tekst: string; link?: { href: string; label: string } | undefined }) {
  return (
    <div className="mt-12 max-w-3xl">
      <h2 className="font-display text-xl font-bold text-ink">{kop}</h2>
      <p className="mt-3 leading-relaxed text-neutralx-600">
        {tekst}
        {link ? (
          <>
            {" "}
            <Link href={link.href} className="font-semibold text-brand-600 hover:underline">
              {link.label}
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}

export function SectorWorkerHub({ sector: s }: { sector: Sector }) {
  const faq = workerFaq(s);
  // 10 dec 2026: de freelancepagina van deze branche (lib/seo-freelance.ts), als die er is
  const freelance = freelanceBrancheVoorSector(s.key);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([breadcrumbJsonLd([["Home", "/"], [werkKop(s), `/${s.workerSlug}`]]), faqJsonLd(faq)]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(s.key, 1)}>
        <SectionHead
          kop="h1"
          eyebrow={`${s.label} · voor werkers`}
          title={werkHubKop(s)}
          intro={`Zoek je werk als ${s.worker}? Op ZekerFlex vind je diensten voor ${s.roles}, met of zonder KVK. Je kiest zelf wanneer je werkt en ziet vooraf wat je verdient. Door heel Nederland.`}
        />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/register?type=freelancer" className="btn-primary">
            Gratis aanmelden
          </Link>
          <Link href="/freelance-werk" className="btn-ghost">
            Bekijk alle diensten
          </Link>
        </div>
        <ToolHint worker />
        </HeroMetFoto>
        <Voordelen lijst={workerBenefits(s)} />
        <WerkBlok kop={`Wat doe je als ${s.worker}?`} tekst={s.werkUitleg} />
        {/* 22 nov 2026: per functie de taken, de tijden en het richttarief (lib/seo-functies.ts) */}
        {functiesVan(s.key).length > 0 ? (
          <LinkRij kop="Per functie: taken, tijden en tarief" links={[...functiesVan(s.key).map(functieLink), { href: WERKEN_ALS_PAD, label: "Alle functies" }]} />
        ) : null}
        {freelance ? (
          <p className="mt-8 text-sm text-neutralx-600">
            {"Werk je als zzp'er? "}
            <Link href={branchePad(freelance)} className="font-medium text-brand-600 hover:underline">
              {freelance.kop}: tarief, eisen en wat je zelf regelt →
            </Link>
          </p>
        ) : null}
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{werkKop(s)} per stad</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {CITIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/${s.workerSlug}/${c.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">{s.label} werk {c.name}</span>
                <span className="block text-xs text-neutralx-500">{s.rolesShort}</span>
              </Link>
            </li>
          ))}
        </ul>
        <LinkRij
          kop="Ander werk"
          links={[...SECTORS.filter((x) => x.slug !== s.slug).map((x) => ({ href: `/${x.workerSlug}`, label: x.label })), { href: "/bijbaan", label: "Bijbaan" }]}
        />
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={`Werken als ${s.worker}`} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={faq} />
        </div>
      </Section>
      <CtaBand
        title="Klaar om te beginnen?"
        body="Meld je gratis aan en pak vandaag nog je eerste dienst."
        primaryHref="/register?type=freelancer"
        primaryLabel="Gratis aanmelden"
        secondaryHref={`/${s.slug}`}
        secondaryLabel={`Werkgever? ${inhurenKop(s)}`}
      />
    </>
  );
}

export function SectorWorkerCity({ sector: s, city: c }: { sector: Sector; city: City }) {
  const p = sectorWerkStadPagina(s, c);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([
              ["Home", "/"],
              [werkKop(s), `/${s.workerSlug}`],
              [`${s.label} ${c.name}`, `/${s.workerSlug}/${c.slug}`],
            ]),
            faqJsonLd(p.faq),
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(s.key, c.slug + "w")}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
          <StadKnoppen p={p} />
        </HeroMetFoto>
        {p.cijfers ? <StadCijfers blok={p.cijfers} /> : null}
        <Voordelen lijst={p.voordelen} />
        {p.werk ? <WerkBlok kop={p.werk.kop} tekst={p.werk.tekst} link={p.werk.link} /> : null}
        <StadBlok kop={p.stad.kop} tekst={p.stad.tekst} />
      </Section>
      <Section tone="soft">
        <StadVragen p={p} />
      </Section>
      <CtaBand {...p.cta} />
    </>
  );
}
