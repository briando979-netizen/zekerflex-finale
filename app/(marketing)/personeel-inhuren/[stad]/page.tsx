import type { Metadata } from "next";
import { ldJson } from "@/lib/seo/json-ld";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { sectorFoto } from "@/lib/marketing/fotos";
import { CITIES, cityBySlug } from "@/lib/seo-cities";
import { SECTORS, inhurenKop } from "@/lib/seo-sectors";
import { breadcrumbJsonLd, canonical } from "@/lib/seo";
import { klusUrl } from "@/lib/klusconcept/concept";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";
import { StadCijfers } from "@/components/marketing/StadCijfers";
import { aantalVraag, buurLabel, cijferBlok, dichtbij, opsomming, snelVraag, studentenVraag, wervenVraag } from "@/lib/seo-stad";
import { SnelAanvraagBlok } from "@/components/marketing/SnelAanvraagBlok";

export const dynamicParams = false;

export function generateStaticParams() {
  return CITIES.map((c) => ({ stad: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ stad: string }> }): Promise<Metadata> {
  const c = cityBySlug((await params).stad);
  if (!c) return {};
  const title = `Personeel inhuren in ${c.name} — klus plaatsen, flexkrachten & uitzendkrachten`;
  // 22 nov 2026: de prijs vooraan; achteraan viel hij weg als Google (seoBeschrijving) de zin inkortte
  const description = `Personeel inhuren in ${c.name}: het uurtarief plus € 3,50 per gewerkt uur, zonder abonnement. Flexkrachten en zzp'ers voor ${opsomming(c.sectors.slice(0, 3))}.`;
  return {
    title: { absolute: seoTitel(title) },
    description: seoBeschrijving(description),
    keywords: [`personeel inhuren ${c.name}`, `uitzendbureau ${c.name}`, `flexkrachten ${c.name}`, `zzp'er inhuren ${c.name}`, `klus plaatsen ${c.name}`, `tijdelijk personeel ${c.name}`],
    ...canonical(`/personeel-inhuren/${c.slug}`, { title, description }),
  };
}

export default async function PersoneelInhurenStadPage({ params }: { params: Promise<{ stad: string }> }) {
  const c = cityBySlug((await params).stad);
  if (!c) notFound();
  // 22 nov 2026: de cijfers van het CBS voor deze stad (lib/seo-stad.ts) en de andere steden op afstand, zodat de
  // stadspagina's niet meer op elkaar lijken
  const cijfers = cijferBlok(c, "algemeen", "bedrijf", `Bedrijven in ${c.name} in cijfers`);
  const eigen = [aantalVraag(c, "algemeen"), studentenVraag(c)].flatMap((v) => (v ? [v] : []));
  const faq = [
    ...eigen,
    // 22 nov 2026: zoals bedrijven het vragen ("ik moet snel personeel aannemen in 's-hertogenbosch"), zonder belofte over snelheid
    snelVraag(c, "algemeen"),
    // 12 dec 2026: "welke vacaturesites werken het beste om ... te werven in <stad>?": de wegen naast elkaar
    wervenVraag(c),
    {
      q: "Wat kost het?",
      a: "Je betaalt het uurtarief van de flexkracht plus € 3,50 per gewerkt uur aan ZekerFlex. Geen abonnement, geen inschrijfkosten en geen uitzendmarge van 30–50%.",
    },
    {
      q: "Wat is het verschil met een uitzendbureau?",
      a: "Je kiest zelf: zzp'ers en flexwerkers huur je via het platform, met uren, facturen en betalingen automatisch. Wil je liever uitzendkrachten, dan krijg je die via een aangesloten uitzendbureau: dat bureau is de werkgever en regelt het contract, de loonadministratie en het pensioen volgens zijn cao.",
    },
    {
      q: "Hoe ondersteunt ZekerFlex bij de Wet DBA?",
      a: "ZekerFlex legt afspraken vast en signaleert onder meer urenconcentratie per opdrachtgever. Dit geeft geen garantie over de arbeidsrelatie: de feitelijke werkwijze blijft bepalend.",
    },
    {
      q: "Moet mijn bedrijf geverifieerd zijn?",
      a: "Ja — voor de veiligheid van flexkrachten controleren we je KVK-inschrijving. Je kunt al een klus plaatsen en reacties ontvangen; inplannen kan na de controle van je bedrijf.",
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([["Home", "/"], ["Voor bedrijven", "/bedrijven"], [`Personeel inhuren ${c.name}`, `/personeel-inhuren/${c.slug}`]]),
            {
              "@context": "https://schema.org",
              "@type": "Service",
              name: `Flexpersoneel inhuren in ${c.name}`,
              serviceType: "Flexwerk- en uitzendplatform",
              provider: { "@type": "Organization", name: "ZekerFlex" },
              areaServed: { "@type": "City", name: c.name },
              offers: { "@type": "Offer", price: "3.50", priceCurrency: "EUR", description: "Platformfee per gewerkt uur" },
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto("algemeen", c.slug)}>
        <SectionHead
          kop="h1"
          eyebrow={`${c.name} · voor bedrijven`}
          title={`Personeel inhuren in ${c.name}`}
          intro={`${c.local} Met ZekerFlex plaats je een klus en bereik je geverifieerde flexkrachten in de buurt voor ${c.sectors.join(", ")} — voor € 3,50 per gewerkt uur, zonder abonnement.`}
        />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={klusUrl({ city: c.name })} className="btn-primary">
            Gratis klus plaatsen
          </Link>
          <Link href="/demo" className="btn-ghost">
            Demo aanvragen
          </Link>
        </div>
        </HeroMetFoto>
        {/* 22 dec 2026: direct onder de kop de lichte weg: laat je nummer achter, zonder klus samen te stellen */}
        <div className="mt-10">
          <SnelAanvraagBlok bron={`/personeel-inhuren/${c.slug}`} plaats={c.name} />
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-3">
          {[
            ["Gematcht op reistijd", `Je klus gaat eerst naar mensen die snel in ${c.name} kunnen zijn — minder no-shows, minder reiskosten.`],
            ["Alles geregeld", "Urenregistratie met GPS-check-in, automatische facturen en een modelovereenkomst."],
            ["Zzp of uitzend", "Huur zzp'ers en flexwerkers met een klus, of krijg uitzendkrachten via een aangesloten uitzendbureau."],
          ].map(([t, b]) => (
            <li key={t} className="rounded-2xl border border-hair bg-white p-5">
              <p className="font-display font-bold text-ink">{t}</p>
              <p className="mt-2 text-sm text-neutralx-600">{b}</p>
            </li>
          ))}
        </ul>
        {cijfers ? <StadCijfers blok={cijfers} /> : null}
        {/* 22 nov 2026: naar de branchepagina's van deze stad (die kregen alleen links van elkaar en van het overzicht) */}
        <h2 className="mt-14 font-display text-xl font-bold text-ink">Personeel per branche in {c.name}</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SECTORS.map((s) => (
            <li key={s.slug}>
              <Link href={`/${s.slug}/${c.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">
                  {inhurenKop(s)} in {c.name}
                </span>
                <span className="block text-xs text-neutralx-500">{s.rolesShort}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={`Flexkrachten in ${c.name}`} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={faq} />
        </div>
        <h2 className="mt-14 font-display text-lg font-bold text-ink">Personeel inhuren in andere steden</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {/* op afstand, dichtstbij eerst (hemelsbreed) */}
          {dichtbij(c, CITIES.length).map((b) => (
            <li key={b.city.slug}>
              <Link href={`/personeel-inhuren/${b.city.slug}`} className="inline-block rounded-full border border-hairstrong bg-white px-3 py-1 text-sm text-neutralx-700 hover:border-brand-500">
                {buurLabel(b)}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <CtaBand
        title={`Vandaag nog iemand nodig in ${c.name}?`}
        body="Plaats je klus in een paar minuten. Je betaalt alleen voor gewerkte uren."
        primaryHref={klusUrl({ city: c.name })}
        primaryLabel="Klus plaatsen"
        secondaryHref={`/freelance-werk/${c.slug}`}
        secondaryLabel={`Werk zoeken in ${c.name}`}
      />
    </>
  );
}
