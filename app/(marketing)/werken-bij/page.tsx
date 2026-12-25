import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Section, SectionHead } from "@/components/marketing/primitives";
import { VACATURES, VACATURE_WAARDEN, vacaturePad } from "@/lib/marketing/werken-bij";
import { canonical } from "@/lib/seo";

const PATH = "/werken-bij";
const title = "Werken bij ZekerFlex: vacatures";
const description = "De open vacatures van ZekerFlex, het flexwerkplatform. Bekijk wat er open staat of stuur een open sollicitatie.";

export const metadata: Metadata = {
  title,
  description,
  ...canonical(PATH, { title, description }),
};

// Het vacatureoverzicht van ZekerFlex zelf (26 dec 2026). Elke vacature uit lib/marketing/werken-bij.ts krijgt hier een
// kaart; de open sollicitatie blijft op /over-ons#werken-bij (het formulier met cv, /api/werken-bij).
export default async function WerkenBijPage() {
  const tx = await getSiteT();
  return (
    <>
      <div className="hero-ink text-white">
        <div className="shell py-16 md:py-20">
          <p className="eyebrow text-brand-mint">{tx("Werken bij ZekerFlex")}</p>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-bold md:text-5xl">{tx("Bouw mee aan ZekerFlex")}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/75">
            {tx("Dit zijn de vacatures die nu open staan. Staat er niets voor jou bij? Stuur dan een open sollicitatie.")}
          </p>
        </div>
      </div>

      <Section tone="paper">
        <SectionHead eyebrow={tx("Vacatures")} title={tx("Open vacatures")} />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {VACATURES.map((v) => (
            <Link key={v.slug} href={vacaturePad(v)} className="card group block p-6 transition-shadow hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500">
              <h2 className="font-display text-xl font-bold text-ink">{tx(v.titel)}</h2>
              <p className="mt-1 text-sm text-neutralx-600">
                {tx(v.werkvorm)} · {v.plaatsen.join(" · ")}
              </p>
              <p className="mt-3 text-[0.97rem] leading-relaxed text-ink-soft">{tx(v.kort, VACATURE_WAARDEN)}</p>
              <p className="mt-4 text-sm font-semibold text-brand-700">{tx("Bekijk de vacature")} →</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section tone="soft">
        <SectionHead eyebrow={tx("Open sollicitatie")} title={tx("Niets voor jou bij?")} intro={tx("Goede mensen zijn altijd welkom. Stuur je cv en vertel wat je wilt doen.")} />
        <div className="mt-6">
          <Link href="/over-ons#werken-bij" className="btn-primary">{tx("Stuur een open sollicitatie")}</Link>
        </div>
      </Section>
    </>
  );
}
