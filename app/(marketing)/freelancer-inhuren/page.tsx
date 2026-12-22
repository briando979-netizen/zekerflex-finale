import type { Metadata } from "next";
import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { SnelAanvraagBlok } from "@/components/marketing/SnelAanvraagBlok";
import { LinkRij } from "@/components/marketing/StadCijfers";
import { TekstBlok, VergelijkTabel, Verwijzingen, faqJsonLd } from "@/components/marketing/FreelanceLanding";
import { sectorFoto } from "@/lib/marketing/fotos";
import { breadcrumbJsonLd } from "@/lib/seo";
import { INHUREN_PAD, freelancerInhuren, freelancerInhurenMetadata } from "@/lib/seo-freelancer-inhuren";
import { inhurenStand } from "@/lib/seo-freelance-server";
import { klusUrl } from "@/lib/klusconcept/concept";

// /freelancer-inhuren (10 dec 2026): een freelancer of zzp'er inhuren, voor bedrijven. De tekst en de bedragen staan in
// lib/seo-freelancer-inhuren.ts (tarieven uit lib/pricing/tiers.ts, het minimum per sector uit lib/zzp/tariefgrens.ts).
export const revalidate = 900;

// De canonical staat in freelancerInhurenMetadata: canonical("/freelancer-inhuren") (en de sitemap heeft hem).
export const metadata: Metadata = freelancerInhurenMetadata();

export default async function FreelancerInhurenPage() {
  const p = freelancerInhuren(await inhurenStand());
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([breadcrumbJsonLd([["Home", "/"], ["Voor bedrijven", "/bedrijven"], [p.titel, INHUREN_PAD]]), faqJsonLd(p.faq)]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto("algemeen", 2)}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={klusUrl()} className="btn-primary">
              Gratis klus plaatsen
            </Link>
            <Link href="/demo" className="btn-ghost">
              Demo aanvragen
            </Link>
          </div>
        </HeroMetFoto>
        {/* 22 dec 2026: de foto-advertenties aan bedrijven verwijzen naar deze pagina: direct onder de kop de lichte weg */}
        <div className="mt-10">
          <SnelAanvraagBlok bron={INHUREN_PAD} />
        </div>
        <h2 className="mt-12 font-display text-xl font-bold text-ink">{p.stappenKop}</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {p.stappen.map(([t, b], i) => (
            <li key={t} className="rounded-2xl border border-hair bg-white p-5">
              <p className="text-sm font-semibold text-brand-600">Stap {i + 1}</p>
              <h3 className="mt-1 font-display font-bold text-ink">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{b}</p>
            </li>
          ))}
        </ol>
        <TekstBlok kop={p.kostenKop} alineas={p.kosten} />
        <div className="mt-6 grid max-w-4xl gap-8 md:grid-cols-2">
          <div>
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
          {p.minimumKop ? (
            <div>
              <h3 className="font-semibold text-ink">{p.minimumKop}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{p.minimumUitleg}</p>
              <table className="mt-3 w-full text-left text-sm">
                <tbody>
                  {p.minima.map((m) => (
                    <tr key={m.branche} className="border-b border-hair">
                      <th scope="row" className="py-2 pr-4 font-normal text-neutralx-700">
                        {m.branche}
                      </th>
                      <td className="py-2 text-right tabular-nums text-ink">{m.prijs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
        <div className="mt-14 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-ink">{p.dbaKop}</h2>
          <p className="mt-3 leading-relaxed text-neutralx-600">{p.dba[0]}</p>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-neutralx-600">
            {p.dbaPunten.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {p.dba.slice(1).map((a) => (
            <p key={a} className="mt-3 leading-relaxed text-neutralx-600">
              {a}
            </p>
          ))}
          <Verwijzingen links={p.dbaLinks} />
        </div>
        <div className="mt-14 max-w-4xl">
          <h2 className="font-display text-xl font-bold text-ink">{p.verschilKop}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-neutralx-600">{p.verschilIntro}</p>
          <VergelijkTabel kop={p.verschilKop} kolommen={p.tabel.kolommen} rijen={p.tabel.rijen} />
        </div>
        <LinkRij kop={p.branchesKop} links={p.branches} />
        <LinkRij kop={p.stedenKop} links={p.steden} />
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={p.faqKop} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
      </Section>
      <CtaBand title={p.ctaTitel} body={p.ctaTekst} primaryHref={klusUrl()} primaryLabel="Klus plaatsen" secondaryHref="/personeel-inhuren" secondaryLabel="Personeel inhuren" />
    </>
  );
}
