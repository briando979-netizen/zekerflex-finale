import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { LinkRij } from "@/components/marketing/StadCijfers";
import { SnelAanvraagBlok } from "@/components/marketing/SnelAanvraagBlok";
import { breadcrumbJsonLd } from "@/lib/seo";
import { functieFoto } from "@/lib/seo-functies";
import type { Vraag } from "@/lib/seo-stad";
import { INHUREN_HUB, INHUREN_PAD, inhuurGroepen, inhuurPad, inhuurPagina, type InhuurFunctie } from "@/lib/seo-inhuren";

// "<functie> inhuren" (28 dec 2026): de bedrijvenkant van /werken-als/<functie>. Tekst in lib/seo-inhuren.ts (puur, getest).

const faqJsonLd = (faq: Vraag[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

function Lijst({ kop, items }: { kop: string; items: readonly string[] }) {
  return (
    <div className="rounded-2xl border border-hair bg-white p-5 md:p-6">
      <h2 className="font-display text-xl font-bold text-ink">{kop}</h2>
      <ul className="mt-4 space-y-2 text-[0.975rem] leading-relaxed text-neutralx-600">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InhuurFunctieView({ inhuur }: { inhuur: InhuurFunctie }) {
  const p = inhuurPagina(inhuur);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([
              ["Home", "/"],
              [INHUREN_HUB.kop, INHUREN_PAD],
              [p.i.kop, inhuurPad(p.i.functie)],
            ]),
            {
              "@context": "https://schema.org",
              "@type": "Service",
              name: p.i.kop,
              serviceType: p.sector?.serviceType ?? "Personeel inhuren",
              provider: { "@type": "Organization", name: "ZekerFlex" },
              areaServed: { "@type": "Country", name: "Nederland" },
            },
            faqJsonLd(p.faq),
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={functieFoto(p.f)}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.i.kop} intro={p.i.intro} />
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={p.klusHref} className="btn-primary">
              Klus plaatsen
            </Link>
            <Link href="/demo" className="btn-ghost">
              Demo aanvragen
            </Link>
          </div>
        </HeroMetFoto>
        <div className="mt-10">
          <SnelAanvraagBlok bron={inhuurPad(p.i.functie)} functie={p.i.naam} />
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Lijst kop={p.takenKop} items={p.f.taken} />
          <Lijst kop={p.nodigKop} items={p.f.nodig} />
        </div>
        <div className="mt-12 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-ink">{p.wanneerKop}</h2>
          <p className="mt-3 leading-relaxed text-neutralx-600">{p.f.tijden}</p>
        </div>
        <div className="mt-12">
          <h2 className="font-display text-xl font-bold text-ink">{p.stappenKop}</h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            {p.stappen.map((s, n) => (
              <li key={s.titel} className="rounded-2xl border border-hair bg-white p-5">
                <p className="text-sm font-semibold text-brand-600">Stap {n + 1}</p>
                <p className="mt-1 font-display font-bold text-ink">{s.titel}</p>
                <p className="mt-2 text-sm text-neutralx-600">{s.tekst}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-12 max-w-3xl">
          <Lijst kop={p.kostenKop} items={p.kosten} />
        </div>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={`Vragen over ${p.i.kop.toLowerCase()}`} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
        {p.steden.length ? <LinkRij kop={p.stedenKop} links={p.steden} /> : null}
        <LinkRij kop="Verder lezen" links={p.verder} />
      </Section>
      <CtaBand
        title={`${p.i.naam} nodig?`}
        body="Plaats je klus in een paar minuten. Je betaalt alleen voor gewerkte uren, zonder abonnement."
        primaryHref={p.klusHref}
        primaryLabel="Klus plaatsen"
        secondaryHref={INHUREN_PAD}
        secondaryLabel="Andere functies"
      />
    </>
  );
}

export function InhurenHub() {
  const groepen = inhuurGroepen();
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([
              ["Home", "/"],
              [INHUREN_HUB.kop, INHUREN_PAD],
            ]),
          ]),
        }}
      />
      <Section>
        <SectionHead kop="h1" eyebrow="Voor bedrijven" title={INHUREN_HUB.kop} intro={INHUREN_HUB.intro} />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/klus-plaatsen" className="btn-primary">
            Klus plaatsen
          </Link>
          <Link href="/personeel-inhuren" className="btn-ghost">
            Personeel per stad
          </Link>
        </div>
        <div className="mt-10">
          <SnelAanvraagBlok bron={INHUREN_PAD} />
        </div>
        {groepen.map((g) => (
          <LinkRij key={g.kop} kop={g.kop} links={g.links} />
        ))}
      </Section>
      <CtaBand
        title="Staat je functie er niet bij?"
        body="Op ZekerFlex plaats je een klus voor elke functie. Kies het werk, de tijden en het uurtarief, en kies zelf wie er komt."
        primaryHref="/klus-plaatsen"
        primaryLabel="Klus plaatsen"
        secondaryHref="/demo"
        secondaryLabel="Demo aanvragen"
      />
    </>
  );
}
