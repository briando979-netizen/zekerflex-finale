import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Section, SectionHead, FaqList } from "@/components/marketing/primitives";
import { SalesPartnerForm } from "@/components/marketing/SalesPartnerForm";
import { SiteZinnen } from "@/components/marketing/SiteZinnen";
import { SALES_PARTNER_FORM_ZINNEN } from "@/lib/marketing/sales-partner-teksten";
import { HOW_IT_WORKS, SALES_PARTNER_FAQ } from "@/lib/sales-partner";
import { VACATURE_VERKOPER as V, VACATURE_WAARDEN, vacatureJsonLd, vulVacature } from "@/lib/marketing/werken-bij";
import { ldJson } from "@/lib/seo/json-ld";
import { breadcrumbJsonLd, canonical, SITE } from "@/lib/seo";

const PATH = "/werken-bij/verkoper";
const title = "Vacature: verkoper (zzp) bij ZekerFlex in Amsterdam of Rotterdam";
const description = vulVacature(V.kort);

export const metadata: Metadata = {
  title,
  description,
  keywords: ["vacature verkoper", "verkoper zzp", "sales op commissie", "acquisitie zzp", "bijverdienen sales", "vacature Amsterdam", "vacature Rotterdam"],
  ...canonical(PATH, { title, description }),
};

// De vacature voor verkopers (26 dec 2026, eigenaar: "een vacature zoals op Indeed, op zekerflex zelf"). Opgebouwd zoals
// een vacature op een vacaturesite: de feiten bovenaan, dan wat je doet, wat je krijgt, wat we vragen, en direct
// solliciteren met het formulier van /sales-partner (dezelfde aanmelding, dezelfde postbus). De teksten en de JobPosting
// komen uit lib/marketing/werken-bij.ts; de bedragen uit lib/sales-partner.ts.
export default async function VacatureVerkoperPage() {
  const tx = await getSiteT();
  const vul = (zin: string) => tx(zin, VACATURE_WAARDEN);
  const feiten = [
    { label: tx("Beloning"), waarde: vul(V.beloning) },
    { label: tx("Werkvorm"), waarde: tx(V.werkvorm) },
    { label: tx("Plaats"), waarde: V.plaatsen.join(" · ") },
    { label: tx("Uren"), waarde: tx("Zelf te bepalen") },
  ];
  const blokken = [
    { kop: tx("Wat ga je doen"), regels: V.watGaJeDoen },
    { kop: tx("Wat bieden wij"), regels: V.watBiedenWij },
    { kop: tx("Wat vragen wij"), regels: V.watVragenWij },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            vacatureJsonLd(V, SITE.url),
            breadcrumbJsonLd([["Home", "/"], ["Werken bij", "/werken-bij"], [V.titel, PATH]]),
          ]),
        }}
      />

      <div className="hero-ink text-white">
        <div className="shell py-16 md:py-20">
          <p className="eyebrow text-brand-mint">
            <Link href="/werken-bij" className="hover:underline">{tx("Werken bij ZekerFlex")}</Link> · {tx("Vacature")}
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold md:text-5xl">{tx(V.titel)}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/75">{vul(V.kort)}</p>
          <dl className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {feiten.map((f) => (
              <div key={f.label} className="rounded-xl border border-white/15 bg-white/5 p-4">
                <dt className="text-xs uppercase tracking-wide text-white/60">{f.label}</dt>
                <dd className="mt-1 font-semibold">{f.waarde}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#aanmelden" className="btn-mint">{tx("Solliciteer direct")}</a>
            <a href="#hoe" className="btn-ghost-invert">{tx("Hoe je verdient")}</a>
          </div>
        </div>
      </div>

      <Section tone="paper">
        <div className="grid gap-10 lg:grid-cols-3">
          {blokken.map((b) => (
            <div key={b.kop}>
              <h2 className="font-display text-xl font-bold text-ink">{b.kop}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-[0.97rem] leading-relaxed text-ink-soft">
                {b.regels.map((r) => (
                  <li key={r}>{vul(r)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-2xl text-sm text-neutralx-600">
          {tx("Over ZekerFlex: een app waarin bedrijven losse diensten plaatsen en flexwerkers erop reageren. Het bedrijf betaalt geen abonnement, alleen per gewerkt uur, en pas na het werk.")}
        </p>
      </Section>

      <Section id="hoe" tone="soft">
        <SectionHead eyebrow={tx("Zo verdien je")} title={tx("In drie stappen naar je eerste {bedrag}", VACATURE_WAARDEN)} />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((s) => (
            <div key={s.title} className="rounded-2xl border border-hair bg-white p-6">
              <h3 className="font-display text-lg font-bold text-ink">{tx(s.title)}</h3>
              <p className="mt-2 text-sm text-neutralx-600">{tx(s.body)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="paper">
        <SectionHead eyebrow={tx("Solliciteren")} title={tx("Solliciteer als verkoper")} intro={tx("Vul je gegevens in. We bellen of mailen je, zetten je salesdashboard aan en je kunt dezelfde week beginnen.")} />
        <div className="mt-8 max-w-3xl">
          <SiteZinnen zinnen={SALES_PARTNER_FORM_ZINNEN}>
            <SalesPartnerForm />
          </SiteZinnen>
        </div>
      </Section>

      <Section tone="soft">
        <SectionHead eyebrow={tx("Veelgestelde vragen")} title={tx("Goed om te weten")} />
        <div className="mt-8"><FaqList items={SALES_PARTNER_FAQ.map((f) => ({ q: tx(f.q), a: tx(f.a) }))} /></div>
      </Section>
    </>
  );
}
