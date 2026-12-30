import { vt } from "@/lib/i18n/site";
import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { SectionHead, FaqList } from "@/components/marketing/primitives";
import { KlusConcept, type ConceptTemplate } from "@/components/marketing/KlusConcept";
import { SiteZinnen } from "@/components/marketing/SiteZinnen";
import { SnelAanvraagBlok } from "@/components/marketing/SnelAanvraagBlok";
import { BedrijfWelkomFoto } from "@/components/marketing/BedrijfWelkomFoto";
import { MIN_SHIFT_RATE_CENTS, SHIFT_TEMPLATES } from "@/lib/shifts/create";
import { getSupplyMap } from "@/lib/shifts/supply-map";
import { supplyLabel, supplyNear } from "@/lib/klusconcept/concept";
import { leesVia } from "@/lib/klusconcept/via";
import { leesKanaal } from "@/lib/klusconcept/kanaal";
import { CITIES } from "@/lib/seo-cities";
import { breadcrumbJsonLd, canonical } from "@/lib/seo";
import { ldJson } from "@/lib/seo/json-ld";
import { featureEnabled } from "@/lib/flags";
import { EERSTE_KLUS_GRATIS_VLAG } from "@/lib/billing/eerste-klus";
import { KLUS_ZINNEN } from "@/lib/marketing/klus-concept-teksten";

export const metadata: Metadata = {
  title: vt("Klus plaatsen — zie direct wat het kost"),
  description:
    vt("Stel zonder account een klus samen en zie meteen wat het kost en hoeveel krachten er in de buurt wonen. Plaatsen is gratis; je betaalt pas na het werk."),
  keywords: ["klus plaatsen", "personeel aanvragen", "flexkracht aanvragen", "dienst plaatsen", "zzp'er inhuren", "uitzendkracht aanvragen"],
  ...canonical("/klus-plaatsen"),
};

// The supply count reads the database (cached 10 min in lib/shifts/supply-map.ts).
export const dynamic = "force-dynamic";

// De veelgestelde vragen; de eerste klus gratis alleen zolang de vlag eerste-klus-gratis aan staat (anders klopt het niet).
const faq = (gratisMaand: boolean) => [
  {
    q: vt("Kost het plaatsen van een klus iets?"),
    a: gratisMaand
      ? vt("Nee. Een klus plaatsen en een account maken zijn gratis. Je betaalt het uurtarief van de kracht plus € 3,50 platformkosten per gewerkt uur, en alleen als er echt gewerkt is. Je eerste klus is gratis: geen platformkosten.")
      : vt("Nee. Een klus plaatsen en een account maken zijn gratis. Je betaalt het uurtarief van de kracht plus € 3,50 platformkosten per gewerkt uur, en alleen als er echt gewerkt is."),
  },
  {
    q: vt("Kan het ook zonder account?"),
    a: vt("Ja. Laat onder de kosten je naam en je telefoonnummer of e-mailadres achter. Wij nemen binnen één werkdag contact op en zetten je klus samen met je online. Pas dan maak je een account."),
  },
  {
    q: vt("Wat gebeurt er met mijn klus als ik op plaatsen klik?"),
    a: vt("Je klus wordt in je eigen browser bewaard. Na het aanmelden staat hij klaar bij Diensten → Nieuwe dienst. Daar kies je nog je vestiging en controleer je alles voordat de klus echt online gaat."),
  },
  {
    q: vt("Hoe komen jullie aan het aantal krachten in de buurt?"),
    a: vt("We tellen anoniem hoeveel mensen met een ZekerFlex-profiel in de omgeving wonen, in vakken van zo'n 16 kilometer. We tonen het pas als het er genoeg zijn, en nooit iemands adres."),
  },
];

export default async function KlusPlaatsenPage(props: { searchParams: Promise<{ functie?: string; plaats?: string; via?: string | string[] }> }) {
  const tx = await getSiteT();
  const { functie, plaats, via: viaRuw } = await props.searchParams;
  // 23 dec 2026 (eigenaar): het aantal werkers staat niet meer bovenaan; alleen de gratis belofte als de regeling aan staat (30 dec: eerste klus gratis)
  const gratisMaand = await featureEnabled(EERSTE_KLUS_GRATIS_VLAG).catch(() => false);
  const FAQ = faq(gratisMaand);
  // de tip van een werker (/klus-plaatsen?via=werker): alleen de bron "werker", als totaal geteld (lib/klusconcept/via.ts)
  const via = leesVia(viaRuw);
  // een eigen kanaal (/klus-plaatsen?via=flyer, bellen, facebook, …): ook alleen een totaal per maand (lib/klusconcept/kanaal.ts)
  const kanaal = leesKanaal(viaRuw);
  // From a sector/city page (klusUrl): only a known template and a known city are taken over.
  const templateKey = SHIFT_TEMPLATES.some((t) => t.key === functie) ? functie : undefined;
  const functieLabel = SHIFT_TEMPLATES.find((t) => t.key === templateKey)?.label;
  const city = CITIES.find((c) => c.name.toLowerCase() === (plaats ?? "").trim().toLowerCase())?.name;
  const cells = (await getSupplyMap().catch(() => null))?.cells ?? [];
  const cities = CITIES.map((c) => ({ name: c.name, supply: supplyLabel(supplyNear(cells, c)) }));
  const templates: ConceptTemplate[] = SHIFT_TEMPLATES.map((t) => ({
    key: t.key,
    label: t.label,
    rateCents: Math.max(t.hourlyRateCents, MIN_SHIFT_RATE_CENTS),
    breakMinutes: t.breakMinutes,
    description: t.description,
    branche: t.branche,
  }));

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([["Home", "/"], ["Voor bedrijven", "/bedrijven"], ["Klus plaatsen", "/klus-plaatsen"]]),
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]),
        }}
      />
      <div className="hero-ink text-white">
        {/* op de telefoon een compactere kop (12 nov, meting op 390 px): anders lag het eerste veld onder de cookiemelding.
            29 dec 2026: even breed als de kopbalk en /bedrijven (shell-4k), eerder smaller (shell) */}
        <div className="shell-4k py-8 md:py-16">
          <p className="eyebrow text-brand-mint">
            <Link href="/bedrijven" className="hover:underline">
              {tx("Voor bedrijven")}
            </Link>{" "}
            {tx("· klus plaatsen")}
          </p>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.08] md:text-6xl">
            {tx("Stel je klus samen")}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/70">
            {tx("Zonder account. Vul in wat je nodig hebt en zie meteen wat het kost. Zet hem daarna online met een gratis account, of laat je nummer achter en wij doen het samen met je.")}
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-brand-mint">
            {gratisMaand ? <li>{tx("Eerste klus gratis, geen platformkosten")}</li> : null}
            <li>{tx("Je betaalt pas na het werk")}</li>
          </ul>
          {/* 29 dec 2026 (eigenaar): één duidelijke start. Eerst stond het formulier "laat je nummer achter" boven het samenstellen,
              met een websitevak ertussen: drie vakken onder elkaar. Nu gaat de pagina meteen door met samenstellen en springt de
              tweede knop naar het formulier onderaan. */}
          <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
            <a href="#samenstellen" className="btn-mint text-base">
              {tx("Begin met je klus")}
            </a>
            <a href="#nummer-achterlaten" className="btn-ghost-invert text-base">
              {tx("Liever bellen? Laat je nummer achter")}
            </a>
          </div>
        </div>
      </div>

      <section id="samenstellen" className="scroll-mt-24 bg-paper-soft">
        <div className="shell-4k py-10 md:py-12">
        {/* het formulier, de functiekiezer, de simulatie en de aanvraag zijn clientonderdelen: ze krijgen hun vertaalde zinnen hier mee */}
        <SiteZinnen zinnen={KLUS_ZINNEN}>
          <KlusConcept
            templates={templates}
            minRateCents={MIN_SHIFT_RATE_CENTS}
            cities={cities}
            initial={{ ...(templateKey ? { templateKey } : {}), ...(city ? { city } : {}) }}
            via={via}
            kanaal={kanaal}
            gratisMaand={gratisMaand}
          />
        </SiteZinnen>
        </div>
      </section>

      {/* 22 dec 2026: de lichte weg voor wie geen klus wil samenstellen (242 bezoeken in 28 dagen, 0 aanvragen). Stond tot 29 dec
          bovenaan; nu onderaan met een knop ernaartoe in de kop, en op een groot scherm met de foto en wat er daarna gebeurt ernaast. */}
      <section id="nummer-achterlaten" className="scroll-mt-24 bg-paper">
        <div className="shell-4k grid gap-6 py-10 md:py-12 lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] lg:gap-8">
          <SnelAanvraagBlok bron="/klus-plaatsen" plaats={city} functie={functieLabel} />
          <BedrijfWelkomFoto />
        </div>
      </section>

      <section className="bg-paper-soft">
        <div className="shell-4k py-10 md:py-12">
          <SectionHead eyebrow={tx("Veelgestelde vragen")} title={tx("Over een klus plaatsen")} />
          <div className="mt-10">
            <FaqList items={FAQ.map((f) => ({ q: tx(f.q), a: tx(f.a) }))} />
          </div>
        </div>
      </section>
    </>
  );
}
