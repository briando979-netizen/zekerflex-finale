import Link from "next/link";
import { vt } from "@/lib/i18n/site";
import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { AppDownload } from "@/components/marketing/AppDownload";
import { FaqList, Section, SectionHead } from "@/components/marketing/primitives";
import { APP_PAGINA } from "@/lib/marketing/app-pagina";
import { ldJson } from "@/lib/seo/json-ld";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  // 22 nov 2026 (SEO-audit): op "flexwerk app" en "app voor bijbaan" scoort nog geen enkel flexplatform
  title: vt("Flexwerk-app: je bijbaan en klussen op je telefoon"),
  description:
    vt("De ZekerFlex-app voor flexwerk en je bijbaan: reageer op klussen, check in op locatie, dien je uren in en volg je uitbetalingen. Voor iPhone en Android."),
  alternates: { canonical: "/app" },
};

export default async function AppPage() {
  const tx = await getSiteT();
  const faq = APP_PAGINA.faq.map((v) => ({ q: tx(v.q), a: tx(v.a) }));
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([
              ["Home", "/"],
              ["App", "/app"],
            ]),
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]),
        }}
      />
      <div className="hero-ink text-white">
        <div className="shell pt-16 md:pt-20">
          <p className="eyebrow text-brand-mint">{tx("De ZekerFlex-app")}</p>
          <h1 className="mt-3 max-w-2xl text-balance font-display text-4xl font-bold leading-tight md:text-5xl">
            {tx("De flexwerk-app voor je bijbaan en klussen")}
          </h1>
        </div>
        <AppDownload standalone />
        {/* 21 nov 2026 (eigenaar: "haal dit weg"): geen link meer naar de apps voor bedrijven, horeca, rijschool en webshop */}
      </div>
      {/* 23 dec 2026: uitleg en vragen onder de knoppen (lib/marketing/app-pagina.ts); de pagina had alleen een kop */}
      <Section>
        <SectionHead title={tx(APP_PAGINA.watKop)} intro={tx(APP_PAGINA.watIntro)} />
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {APP_PAGINA.punten.map(([kop, tekst]) => (
            <div key={kop} className="rounded-2xl border border-hair bg-white p-5 md:p-6">
              <h3 className="font-display text-lg font-bold text-ink">{tx(kop)}</h3>
              <p className="mt-2 text-[0.975rem] leading-relaxed text-neutralx-600">{tx(tekst)}</p>
            </div>
          ))}
        </div>
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{tx(APP_PAGINA.voorWieKop)}</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {APP_PAGINA.voorWie.map(([kop, tekst]) => (
            <div key={kop} className="rounded-2xl border border-hair bg-white p-5 md:p-6">
              <h3 className="font-display text-lg font-bold text-ink">{tx(kop)}</h3>
              <p className="mt-2 text-[0.975rem] leading-relaxed text-neutralx-600">{tx(tekst)}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow={tx("Veelgestelde vragen")} title={tx(APP_PAGINA.faqKop)} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={faq} />
        </div>
        <h2 className="mt-12 font-display text-xl font-bold text-ink">{tx(APP_PAGINA.meerKop)}</h2>
        <ul className="mt-4 space-y-2">
          {APP_PAGINA.links.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="font-semibold text-brand-600 hover:underline">
                {tx(label)}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
