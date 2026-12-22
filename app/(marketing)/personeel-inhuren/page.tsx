import type { Metadata } from "next";
import { ldJson } from "@/lib/seo/json-ld";
import Link from "next/link";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { BedrijfsVragen } from "@/components/marketing/VraagLanding";
import { sectorFoto } from "@/lib/marketing/fotos";
import { CITIES } from "@/lib/seo-cities";
import { SECTORS, inhurenHubKop } from "@/lib/seo-sectors";
import { breadcrumbJsonLd, canonical } from "@/lib/seo";
import { klusUrl } from "@/lib/klusconcept/concept";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";
import { LinkRij } from "@/components/marketing/StadCijfers";
import { TekstBlok, VergelijkTabel } from "@/components/marketing/FreelanceLanding";
import { personeelInhuren } from "@/lib/seo-personeel-inhuren";
import { inhurenStand } from "@/lib/seo-freelance-server";
import { SnelAanvraagBlok } from "@/components/marketing/SnelAanvraagBlok";

// 22 nov 2026: "personeel inhuren" is het zoekwoord met de meeste vertoningen (Search Console, plek 31), en
// "flexibel personeel inhuren" en "personeel inhuren zakelijk" komen erbij. Plus vragen met FAQPage voor Google.
// 22 nov 2026 (later): het exacte zoekwoord vooraan in de titel en de h1 ("personeel inhuren", 413 vertoningen, plek 34).
const TITLE = "Personeel inhuren in heel Nederland — flexibel, per klus, voor flex- en uitzendkrachten";
const DESCRIPTION =
  "Personeel inhuren in heel Nederland: plaats een klus voor flexkrachten en zzp'ers, voor het uurtarief plus € 3,50 per gewerkt uur, zonder abonnement. Uitzendkrachten via een aangesloten uitzendbureau.";

export const metadata: Metadata = {
  title: { absolute: seoTitel(TITLE) },
  description: seoBeschrijving(DESCRIPTION),
  keywords: ["personeel inhuren", "klus plaatsen", "uitzendbureau", "uitzendbureau alternatief", "flexkrachten inhuren", "zzp'er inhuren", "tijdelijk personeel"],
  ...canonical("/personeel-inhuren", { title: TITLE, description: DESCRIPTION }),
};

const FAQ = [
  {
    q: "Hoe huur ik personeel in via ZekerFlex?",
    a: "Je plaatst een klus met de datum, de plek, het werk en het uurtarief. ZekerFlex deelt hem met passende, geverifieerde zzp'ers en flexwerkers binnen reisafstand. Je ziet wie reageert, met reviews en ervaring, en kiest zelf wie je inroostert.",
  },
  {
    q: "Wat kost personeel inhuren?",
    a: "Je betaalt het uurtarief van de kracht plus € 3,50 per gewerkt uur aan ZekerFlex. Geen abonnement, geen inschrijfkosten en geen uitzendmarge. Je betaalt alleen voor uren die echt gewerkt zijn.",
  },
  {
    q: "Is ZekerFlex een uitzendbureau?",
    a: "Nee. ZekerFlex is zelf geen uitzendbureau, maar een platform waarop je zelf zzp'ers en flexwerkers inhuurt. Wil je liever uitzendkrachten, dan krijg je die via een aangesloten uitzendbureau: dat bureau is de werkgever en regelt het contract, de loonadministratie en het pensioen volgens zijn cao.",
  },
  {
    q: "Kan ik zakelijk een zzp'er inhuren zonder gedoe met de Wet DBA?",
    a: "ZekerFlex legt de afspraken per opdracht vast en signaleert onder meer als iemand veel uren bij jou maakt. Dat geeft geen garantie over de arbeidsrelatie: hoe er in de praktijk gewerkt wordt, blijft bepalend.",
  },
  {
    q: "Kan ik ook voor één dag of één dienst iemand inhuren?",
    a: "Ja. Je plaatst een klus voor precies de dienst die je nodig hebt, zonder vast contract of abonnement. Krachten die bevallen zet je bij je favorieten, zodat je ze een volgende keer opnieuw vraagt.",
  },
];

// 12 dec 2026: de uitleg (wat het is, de vormen, de kosten, waar je op let) staat in lib/seo-personeel-inhuren.ts.
// De gratis eerste maand volgt dezelfde schakelaar als /klus-plaatsen, daarom wordt de pagina elk kwartier ververst.
export const revalidate = 900;

function Kaarten({ kop, lijst }: { kop: string; lijst: [string, string][] }) {
  return (
    <div className="mt-14">
      <h2 className="font-display text-xl font-bold text-ink">{kop}</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {lijst.map(([t, b]) => (
          <li key={t} className="rounded-2xl border border-hair bg-white p-5">
            <h3 className="font-display font-bold text-ink">{t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{b}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function PersoneelInhurenPage() {
  const p = personeelInhuren({ gratisMaand: (await inhurenStand()).gratisMaand });
  const vragen = [...FAQ, ...p.faq];
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([["Home", "/"], ["Personeel inhuren", "/personeel-inhuren"]]),
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: vragen.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto("algemeen", 0)}>
        <SectionHead
          kop="h1"
          eyebrow="Voor bedrijven"
          title="Personeel inhuren, flexibel en door heel Nederland"
          intro="Plaats een klus en ZekerFlex vindt geverifieerde zzp'ers en flexwerkers in de buurt van je locatie. Je betaalt € 3,50 per gewerkt uur, zonder abonnement. Liever uitzendkrachten? Die krijg je via een aangesloten uitzendbureau; dat bureau is dan de werkgever."
        />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={klusUrl()} className="btn-primary">
            Gratis klus plaatsen
          </Link>
          <Link href="/bedrijven" className="btn-ghost">
            Hoe het werkt
          </Link>
        </div>
        </HeroMetFoto>
        {/* 22 dec 2026: direct onder de kop de lichte weg: laat je nummer achter, zonder klus samen te stellen */}
        <div className="mt-10">
          <SnelAanvraagBlok bron="/personeel-inhuren" />
        </div>
        <TekstBlok kop={p.watKop} alineas={p.wat} />
        <div className="mt-14 max-w-4xl">
          <h2 className="font-display text-xl font-bold text-ink">{p.vormenKop}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-neutralx-600">{p.vormenIntro}</p>
          <VergelijkTabel kop={p.vormenKop} kolommen={p.tabel.kolommen} rijen={p.tabel.rijen} />
        </div>
        <Kaarten kop={p.andereKop} lijst={p.andere} />
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{p.stappenKop}</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {p.stappen.map(([t, b], i) => (
            <li key={t} className="rounded-2xl border border-hair bg-white p-5">
              <p className="text-sm font-semibold text-brand-600">Stap {i + 1}</p>
              <h3 className="mt-1 font-display font-bold text-ink">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{b}</p>
            </li>
          ))}
        </ol>
        <TekstBlok kop={p.kostenKop} alineas={p.kosten} />
        <div className="mt-6 max-w-md">
          <h3 className="font-semibold text-ink">{p.staffelKop}</h3>
          <table className="mt-3 w-full text-left text-sm">
            <tbody>
              {p.staffel.map((s) => (
                <tr key={s.vanaf} className="border-b border-hair">
                  <th scope="row" className="py-2 pr-4 font-normal text-neutralx-700">
                    {s.vanaf}
                  </th>
                  <td className="py-2 text-right tabular-nums text-ink">{s.prijs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Kaarten kop={p.wanneerKop} lijst={p.wanneer} />
        <Kaarten kop={p.letOpKop} lijst={p.letOp} />
        <LinkRij kop="Meer lezen" links={p.links} />
        <h2 className="mt-14 font-display text-xl font-bold text-ink">Personeel inhuren per stad</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {CITIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/personeel-inhuren/${c.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">Personeel inhuren {c.name}</span>
                <span className="block text-xs text-neutralx-500">{c.sectors.slice(0, 3).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mt-14 font-display text-xl font-bold text-ink">Personeel inhuren per sector</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SECTORS.map((s) => (
            <li key={s.slug}>
              <Link href={`/${s.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">{inhurenHubKop(s)}</span>
                <span className="block text-xs text-neutralx-500">{s.rolesShort}</span>
              </Link>
            </li>
          ))}
        </ul>
        {/* 10 dec 2026: de eigen pagina voor "freelancer inhuren" en "zzp'er inhuren" (lib/seo-freelancer-inhuren.ts) */}
        <p className="mt-6 text-sm text-neutralx-600">
          Zoek je een zelfstandige?{" "}
          <Link href="/freelancer-inhuren" className="font-medium text-brand-600 hover:underline">
            {"Freelancer of zzp'er inhuren: kosten en de Wet DBA →"}
          </Link>
        </p>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title="Personeel inhuren via ZekerFlex" />
        <div className="mt-8 max-w-3xl">
          <FaqList items={vragen} />
          <BedrijfsVragen />
        </div>
      </Section>
      <CtaBand
        title="Vandaag nog iemand nodig?"
        body="Plaats je klus in een paar minuten — je betaalt alleen voor gewerkte uren."
        primaryHref={klusUrl()}
        primaryLabel="Klus plaatsen"
        secondaryHref="/prijzen"
        secondaryLabel="Prijzen"
      />
    </>
  );
}
