import Link from "next/link";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { breadcrumbJsonLd } from "@/lib/seo";
import { ldJson } from "@/lib/seo/json-ld";
import { STAND, type AlternatiefPagina as Inhoud } from "@/lib/marketing/alternatief";

// De vergelijkingspagina "Een alternatief voor …" (30 nov 2026): één onderdeel voor /temper-alternatief en
// /youngones-alternatief. De tekst staat in lib/marketing/alternatief.ts (met de regels voor vergelijkende reclame);
// hier alleen de opmaak. Bewust alleen Nederlands (geen vertaling): zie dat bestand.

function Vink() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="mt-1 flex-shrink-0 text-brand-500">
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AlternatiefPagina({ p }: { p: Inhoud }) {
  const vragen = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: ldJson([breadcrumbJsonLd([["Home", "/"], ["Voor bedrijven", "/bedrijven"], [p.h1, p.pad]]), vragen]) }}
      />

      <div className="hero-ink text-white">
        <div className="shell py-10 md:py-20">
          <p className="eyebrow text-brand-mint">
            <Link href="/bedrijven" className="hover:underline">
              Voor bedrijven
            </Link>{" "}
            · vergelijken
          </p>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.08] md:text-6xl">{p.h1}</h1>
          <p className="mt-6 max-w-2xl text-lg text-white/70">{p.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/klus-plaatsen" className="btn-mint text-base">
              Plaats een klus
            </Link>
            <Link href="/prijzen" className="btn-ghost-invert text-base">
              Bekijk de prijzen
            </Link>
          </div>
          <p className="mt-5 text-sm text-white/60">Stand {STAND}, op basis van de openbare pagina&apos;s van {p.naam}.</p>
        </div>
      </div>

      <Section tone="soft">
        <div className="grid gap-5 md:grid-cols-3">
          {p.kort.map((k) => (
            <div key={k.kop} className="rounded-2xl border border-hair bg-white p-6">
              <h2 className="font-display text-lg font-bold text-ink">{k.kop}</h2>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-neutralx-600">{k.tekst}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHead eyebrow="Vergelijking" title={p.tabelTitel} />
        {/* een brede tabel schuift binnen zijn eigen kader (relative: dan blijft ook een verborgen tekst erbinnen) */}
        <div className="relative mt-8 overflow-x-auto rounded-2xl border border-hair bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-[0.95rem]">
            <caption className="px-5 pb-1 pt-4 text-left text-sm text-neutralx-500">Bedragen exclusief btw. Stand {STAND}.</caption>
            <thead>
              <tr className="border-b border-hair bg-paper-soft text-sm text-ink">
                <th scope="col" className="w-[22%] px-5 py-3 font-semibold">
                  Onderdeel
                </th>
                <th scope="col" className="w-[39%] px-5 py-3 font-semibold">
                  ZekerFlex
                </th>
                <th scope="col" className="w-[39%] px-5 py-3 font-semibold">
                  {p.naam}
                </th>
              </tr>
            </thead>
            <tbody>
              {p.tabel.map((r) => (
                <tr key={r.kop} className="border-b border-hair align-top last:border-b-0">
                  <th scope="row" className="px-5 py-4 font-semibold text-ink">
                    {r.kop}
                  </th>
                  <td className="px-5 py-4 leading-relaxed text-neutralx-600">{r.zekerflex}</td>
                  <td className="px-5 py-4 leading-relaxed text-neutralx-600">{r.concurrent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-5 max-w-3xl text-sm leading-relaxed text-neutralx-600">
          <p>
            {p.bronKop}
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {p.bronnen.map((b) => (
              <li key={b.href}>
                <a href={b.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 underline">
                  {b.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3">
            De gegevens over ZekerFlex staan op{" "}
            <Link href="/prijzen" className="font-semibold text-brand-600 underline">
              Prijzen
            </Link>{" "}
            en{" "}
            <Link href="/bedrijven" className="font-semibold text-brand-600 underline">
              Voor bedrijven
            </Link>
            . Klopt er iets niet meer? Mail{" "}
            <a href="mailto:info@zekerflex.com" className="font-semibold text-brand-600 underline">
              info@zekerflex.com
            </a>
            , dan passen we het aan.
          </p>
        </div>
        <p className="mt-8 max-w-3xl text-[1.02rem] leading-relaxed text-neutralx-600">{p.voorbeeldTekst}</p>
      </Section>

      <Section tone="soft">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-hair bg-white p-7">
            <h2 className="font-display text-2xl font-bold text-ink">Voor wie past ZekerFlex</h2>
            <ul className="mt-5 space-y-3 text-[0.97rem] leading-relaxed text-neutralx-600">
              {p.zekerflexPast.map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Vink />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-hair bg-white p-7">
            <h2 className="font-display text-2xl font-bold text-ink">{p.concurrentKop}</h2>
            <ul className="mt-5 space-y-3 text-[0.97rem] leading-relaxed text-neutralx-600">
              {p.concurrentPast.map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Vink />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section>
        <SectionHead eyebrow="Overstappen" title="Zo begin je met ZekerFlex" />
        <ol className="mt-10 grid gap-6 md:grid-cols-2">
          {p.stappen.map((s, i) => (
            <li key={s.titel} className="flex gap-4">
              <span className="num grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-brand-500 font-mono text-base text-white">{i + 1}</span>
              <div>
                <h3 className="font-display text-xl font-bold text-ink">{s.titel}</h3>
                <p className="mt-1.5 max-w-xl text-[0.98rem] leading-relaxed text-neutralx-600">{s.tekst}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-10">
          <Link href="/klus-plaatsen" className="btn-primary">
            Stel je klus samen
          </Link>
        </div>
      </Section>

      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={`Vragen over ZekerFlex en ${p.naam}`} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
        <p className="mt-8 text-sm text-neutralx-600">
          Ook vergelijken met {p.andere.naam}?{" "}
          <Link href={p.andere.pad} className="font-semibold text-brand-600 underline">
            Een alternatief voor {p.andere.naam}
          </Link>
          . Meer over de kosten staat bij{" "}
          <Link href="/prijzen" className="font-semibold text-brand-600 underline">
            Prijzen
          </Link>{" "}
          en in de{" "}
          <Link href="/rekentools/kosten-uitzendkracht-berekenen" className="font-semibold text-brand-600 underline">
            rekentool voor de kosten per uur
          </Link>
          .
        </p>
      </Section>

      <CtaBand
        title="Probeer ZekerFlex met één klus"
        body="Stel je klus samen zonder account en zie meteen wat het kost. Je betaalt alleen voor gewerkte uren."
        primaryHref="/klus-plaatsen"
        primaryLabel="Plaats een klus"
        secondaryHref="/prijzen"
        secondaryLabel="Bekijk de prijzen"
      />
    </>
  );
}
