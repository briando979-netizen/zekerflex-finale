import type { Metadata } from "next";
import { ldJson } from "@/lib/seo/json-ld";
import Link from "next/link";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { sectorFoto } from "@/lib/marketing/fotos";
import { PublicShiftList } from "@/components/marketing/PublicShiftList";
import { TekstBlok, VergelijkTabel, Verwijzingen, faqJsonLd } from "@/components/marketing/FreelanceLanding";
import { publicOpenShifts } from "@/lib/public-shifts";
import { CITIES } from "@/lib/seo-cities";
import { breadcrumbJsonLd } from "@/lib/seo";
import { FREELANCE_BRANCHES, branchePad, freelanceHub, freelanceHubMetadata } from "@/lib/seo-freelance";
import { freelanceStand } from "@/lib/seo-freelance-server";

export const revalidate = 600;

// 10 dec 2026: de inhoud staat in lib/seo-freelance.ts (wat je verdient met het minimum uit de code, wat je zelf regelt,
// belasting, het verschil met een uitzendkracht en een oproepkracht, en of ZekerFlex een freelance uitzendbureau is).
// De lijst /klussen is met de vlag publiek-alleen-flexwerk verborgen voor Google: daar linkt deze pagina dus niet meer heen.
// De canonical staat in freelanceHubMetadata: canonical("/freelance-werk").
export const metadata: Metadata = freelanceHubMetadata();

export default async function FreelanceWerkPage() {
  const [shifts, stand] = await Promise.all([publicOpenShifts({ take: 12 }).catch(() => []), freelanceStand()]);
  const p = freelanceHub(stand);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([breadcrumbJsonLd([["Home", "/"], ["Freelance werk", "/freelance-werk"]]), faqJsonLd(p.faq)]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto("freelance", 0)}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
        </HeroMetFoto>
        <h2 className="mt-12 font-display text-xl font-bold text-ink">{p.klussenKop}</h2>
        <div className="mt-4">
          <PublicShiftList shifts={shifts} empty={p.klussenLeeg} />
        </div>
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{p.stappenKop}</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {p.stappen.map(([t, b], i) => (
            <li key={t} className="rounded-2xl border border-hair bg-white p-5">
              <p className="text-sm font-semibold text-brand-600">Stap {i + 1}</p>
              <h3 className="mt-1 font-display font-bold text-ink">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{b}</p>
            </li>
          ))}
        </ol>
        <TekstBlok kop={p.verdienKop} alineas={p.verdien} />
        <div className="mt-14 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-ink">{p.regelKop}</h2>
          <ul className="mt-4 space-y-4">
            {p.regel.map((r) => (
              <li key={r.titel}>
                <h3 className="font-semibold text-ink">{r.titel}</h3>
                <p className="mt-1 leading-relaxed text-neutralx-600">
                  {r.tekst}
                  {r.link ? (
                    <>
                      {" "}
                      <Link href={r.link.href} className="font-medium text-brand-600 hover:underline">
                        {r.link.label} →
                      </Link>
                    </>
                  ) : null}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <TekstBlok id="belasting" kop={p.belastingKop} alineas={p.belasting} />
        <div className="max-w-3xl">
          <Verwijzingen links={p.belastingLinks} />
        </div>
        <div className="mt-14 max-w-4xl">
          <h2 className="font-display text-xl font-bold text-ink">{p.verschilKop}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-neutralx-600">{p.verschilIntro}</p>
          <VergelijkTabel kop={p.verschilKop} kolommen={p.tabel.kolommen} rijen={p.tabel.rijen} />
        </div>
        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">{p.bureauKop}</h2>
            <p className="mt-3 leading-relaxed text-neutralx-600">{p.bureau}</p>
            <p className="mt-3 text-sm">
              <Link href={p.bureauLink.href} className="font-medium text-brand-600 hover:underline">
                {p.bureauLink.label} →
              </Link>
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-ink">{p.bijverdienenKop}</h2>
            <p className="mt-3 leading-relaxed text-neutralx-600">{p.bijverdienen}</p>
            <p className="mt-3 text-sm">
              <Link href={p.bijverdienenLink.href} className="font-medium text-brand-600 hover:underline">
                {p.bijverdienenLink.label} →
              </Link>
            </p>
          </div>
        </div>
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{p.branchesKop}</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FREELANCE_BRANCHES.map((b) => (
            <li key={b.slug}>
              <Link href={branchePad(b)} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">{b.kop}</span>
                <span className="block text-xs text-neutralx-500">{b.klussen.map((k) => k.titel.toLowerCase()).join(" · ")}</span>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{p.stedenKop}</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {CITIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/freelance-werk/${c.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">Freelance werk {c.name}</span>
                <span className="block text-xs text-neutralx-500">{c.sectors.slice(0, 3).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={p.faqKop} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
      </Section>
      <CtaBand
        title="Vind een klus die bij je past"
        body="Gratis account, KVK- of btw-nummer koppelen, of zonder KVK via een aangesloten uitzendbureau."
        primaryHref="/register?type=freelancer"
        primaryLabel="Gratis account maken"
        secondaryHref="/starten-als-uitzendkracht"
        secondaryLabel="Werken zonder KVK"
      />
    </>
  );
}
