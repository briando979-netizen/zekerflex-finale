import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { klusUrl } from "@/lib/klusconcept/concept";
import { ldJson } from "@/lib/seo/json-ld";
import { breadcrumbJsonLd, canonical } from "@/lib/seo";
import { tariefgrensCents } from "@/lib/zzp/tariefgrens";
import { LATE_CANCEL_RELIABILITY_PENALTY, NO_SHOW_RELIABILITY_PENALTY, NOTICE_HOURS } from "@/lib/claims/policy";

const PATH = "/zzp-inhuren-2027";
const title = "Zzp'ers inhuren in 2027: de nieuwe regels en hoe ZekerFlex helpt";
const description =
  "Vanaf 1 januari 2027 geldt het rechtsvermoeden bij € 39 per uur of minder. Wat er verandert voor bedrijven die zzp'ers en flexwerkers inhuren, en hoe ZekerFlex je de route, de waarschuwingen en het bewijs geeft.";

export const metadata: Metadata = {
  title,
  description,
  keywords: ["zzp inhuren 2027", "rechtsvermoeden 39 euro", "schijnzelfstandigheid 2027", "wet DBA 2027", "zzp regels 2027", "flexwerkers inhuren"],
  ...canonical(PATH, { title, description }),
};

const euro = (cents: number) => `€ ${(cents / 100).toFixed(0)}`;
const punten = (straf: number) => Math.round(straf * 100);

// De grens op 1 januari 2027 (lib/zzp/tariefgrens.ts): de bron voor elk bedrag op deze pagina
const GRENS = euro(tariefgrensCents("2027-01-01"));

// Vragen en antwoorden: ook als FAQPage voor Google, dus gewone tekst
const FAQ: { q: string; a: string }[] = [
  {
    q: "Mag ik in 2027 nog een zzp'er inhuren voor minder dan € 39 per uur?",
    a: "Ja. Het rechtsvermoeden is geen verbod en geen minimumtarief. Zegt de zzp'er later dat hij eigenlijk werknemer is, dan moet jij als opdrachtgever aantonen dat het zelfstandig werk was. Een opdracht met een eigen tarief, een tegenbod, vrijheid om te weigeren en geen leiding zoals bij je vaste mensen helpt daarbij.",
  },
  {
    q: "Gaat de Belastingdienst in 2027 boetes geven voor schijnzelfstandigheid?",
    a: "De minister zegde in december 2026 toe dat er geen verzuimboetes komen tot de Zelfstandigenwet ingaat. Naheffingen van loonheffing en vergrijpboetes bij opzet of grove schuld blijven wel mogelijk. Na de zomer van 2027 volgt een evaluatie.",
  },
  {
    q: "Is ZekerFlex een uitzendbureau?",
    a: "Nee. ZekerFlex leent zelf geen mensen uit. Zzp'ers en flexwerkers werken in opdracht van het bedrijf dat de klus plaatst. Uitzendkrachten werken alleen via een uitzendbureau dat zelf de werkgever is; we sluiten de eerste bureaus nu aan.",
  },
  {
    q: "Is werken via ZekerFlex daarmee altijd DBA-proof?",
    a: "Nee, en dat kan geen enkel platform beloven. Of iemand zelfstandig werkt, hangt af van hoe jullie in de praktijk samenwerken. ZekerFlex geeft je de route, de waarschuwingen en het bewijs; de samenwerking zelf blijft jouw verantwoordelijkheid. Dit is geen juridisch advies.",
  },
];

// Een landingspagina voor bedrijven over de regels van 2027 (26 dec 2026, eigenaar: "geen zorgen over de regelgeving van de toekomst,
// maak tekst waarom ZekerFlex nog steeds met freelancers, zzp of uitzend kan"). Alleen wat de code echt doet en wat officieel
// bekend is (Rijksoverheid 18 dec 2026, toezegging minister dec 2026); geen beloftes over zekerheid of garanties (Reclamecode,
// art. 6:194 BW: wij moeten elke claim kunnen bewijzen). Bedragen uit lib/zzp/tariefgrens.ts en lib/claims/policy.ts.
export default async function ZzpInhuren2027Page() {
  const tx = await getSiteT();
  const veranderingen = [
    {
      kop: tx("Het rechtsvermoeden bij {grens} per uur", { grens: GRENS }),
      tekst: tx("Vanaf 1 januari 2027 (formeel vanaf {dag}) kan een zzp'er die {grens} of minder per uur verdient makkelijker zeggen dat hij eigenlijk werknemer is. Dan moet de opdrachtgever het tegendeel aantonen. Het is geen verbod.", {
        grens: GRENS,
        dag: "31 december 2026",
      }),
    },
    {
      kop: tx("De Belastingdienst handhaaft"),
      tekst: tx("Het handhavingsmoratorium is sinds 2025 voorbij. Verzuimboetes komen er niet tot de Zelfstandigenwet ingaat (toezegging van de minister, december 2026), maar naheffingen en vergrijpboetes kunnen wel."),
    },
    {
      kop: tx("Uitlenen alleen met een toelating"),
      tekst: tx("Met de Wtta mag vanaf 2028 alleen nog wie is toegelaten personeel uitlenen. Wie inleent bij een bureau zonder toelating, riskeert zelf een boete."),
    },
    {
      kop: tx("Regels voor platforms en algoritmes"),
      tekst: tx("Een Europese richtlijn vraagt platforms uit te leggen hoe ze werk verdelen en een mens te laten beslissen over een blokkade. De Nederlandse wet is in de maak; de AI-verordening volgt in december 2027."),
    },
  ];
  const waarborgen = [
    {
      kop: tx("Je weet het vóór je plaatst"),
      tekst: tx("Bij het uurtarief zie je wat een werknemer in die branche kost, en of het tarief onder de grens van het rechtsvermoeden valt. Jij kiest het tarief; de zzp'er kan een tegenbod doen."),
    },
    {
      kop: tx("Je bewijs op één plek"),
      tekst: tx("Per samenwerking een overeenkomst die vastlegt dat er geen werkgeversgezag is, digitaal te tekenen door beide partijen. Daarbij het tarief, het tegenbod, de in- en uitchecktijden, de goedgekeurde uren en de facturen."),
    },
    {
      kop: tx("Een waarschuwing vóór het misgaat"),
      tekst: tx("Werkt iemand veel uren, veel weken achter elkaar of voor een groot deel van zijn omzet voor jou, dan zie je dat in je overzicht onder Compliance. Zo stuur je bij voordat de samenwerking op loondienst gaat lijken."),
    },
    {
      kop: tx("Elke route apart"),
      tekst: tx("Een zzp'er of flexwerker werkt in jouw opdracht, met een eigen tarief. Een uitzendkracht werkt via een uitzendbureau dat zelf de werkgever is; we sluiten de eerste bureaus nu aan. ZekerFlex leent zelf niemand uit."),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
            breadcrumbJsonLd([["Home", "/"], ["Zzp'ers inhuren in 2027", PATH]]),
          ]),
        }}
      />

      <div className="hero-ink text-white">
        <div className="shell py-16 md:py-24">
          <p className="eyebrow text-brand-mint">{tx("Nieuwe regels voor flexwerk")}</p>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-bold leading-tight md:text-5xl">
            {tx("Zzp'ers inhuren in 2027. Zo zit ZekerFlex in elkaar.")}
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/75">
            {tx("Veel bedrijven twijfelen: mag ik nog wel zzp'ers inhuren? Bij ZekerFlex hoef je dat niet te raden. Je ziet per klus wat de regels betekenen, je ziet het als een samenwerking op loondienst gaat lijken en je bewijs staat op één plek.")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={klusUrl()} className="btn-mint">{tx("Plaats een klus")}</Link>
            <a href="#zo-helpt-zekerflex" className="btn-ghost-invert">{tx("Zo helpt ZekerFlex")}</a>
          </div>
        </div>
      </div>

      <Section tone="paper">
        <SectionHead eyebrow={tx("Wat er verandert")} title={tx("De regels op een rij")} />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {veranderingen.map((v) => (
            <div key={v.kop} className="card p-6">
              <h2 className="font-display text-lg font-semibold text-ink">{v.kop}</h2>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{v.tekst}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="zo-helpt-zekerflex" tone="soft">
        <SectionHead eyebrow={tx("Zo helpt ZekerFlex")} title={tx("De route, de waarschuwingen en het bewijs")} />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {waarborgen.map((w) => (
            <div key={w.kop} className="rounded-2xl border border-hair bg-white p-6">
              <h3 className="font-display text-lg font-bold text-ink">{w.kop}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{w.tekst}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="zo-kiezen-we" tone="paper">
        <SectionHead
          eyebrow={tx("Open over het algoritme")}
          title={tx("Zo kiest ZekerFlex wie een klus als eerste ziet")}
          intro={tx("Elke werker kan elke klus zien en erop reageren zodra zijn aanmelding klaar is. Het bedrijf kiest zelf wie komt; automatisch inplannen staat standaard uit.")}
        />
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="max-w-xl space-y-3 text-[0.97rem] leading-relaxed text-ink-soft">
            <p>{tx("Bij een nieuwe klus krijgen eerst de werkers die het best passen een melding, in groepjes van vijf. Hoe goed iemand past, rekenen we zo uit:")}</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>{tx("40% betrouwbaarheid: komt iemand opdagen en zegt hij op tijd af;")}</li>
              <li>{tx("35% reistijd naar de werkplek;")}</li>
              <li>{tx("25% de beoordeling voor de vaardigheid die de klus vraagt.")}</li>
            </ul>
          </div>
          <div className="max-w-xl space-y-3 text-[0.97rem] leading-relaxed text-ink-soft">
            <p>
              {tx("Iedereen begint op 100% betrouwbaarheid. Afzeggen korter dan {uren} uur van tevoren kost {laat} punten, niet komen opdagen {weg} punten. Een misser telt na een half jaar nog maar half, en na drie goede diensten ook. Na twee jaar telt hij niet meer mee.", {
                uren: NOTICE_HOURS,
                laat: punten(LATE_CANCEL_RELIABILITY_PENALTY),
                weg: punten(NO_SHOW_RELIABILITY_PENALTY),
              })}
            </p>
            <p>
              {tx("Ben je het niet eens met een beslissing, een blokkade of je betrouwbaarheid? Stuur ons een bericht via de contactpagina. Een medewerker kijkt ernaar en legt uit waarom.")}{" "}
              <Link href="/contact" className="font-semibold text-brand-600 hover:underline">{tx("Naar contact")}</Link>
            </p>
          </div>
        </div>
      </Section>

      <Section tone="soft">
        <SectionHead eyebrow={tx("Veelgestelde vragen")} title={tx("Eerlijk is eerlijk")} />
        <div className="mt-8"><FaqList items={FAQ.map((f) => ({ q: tx(f.q), a: tx(f.a) }))} /></div>
        <p className="mt-8 max-w-2xl text-sm text-neutralx-600">
          {tx("Meer weten over de Wet DBA en het rechtsvermoeden?")}{" "}
          <Link href="/kennis/wet-dba" className="font-semibold text-brand-600 hover:underline">{tx("De Wet DBA uitgelegd")}</Link>
          {" · "}
          {tx("Bronnen: Rijksoverheid (18 december 2026), Staatsblad 2026, 158. Stand: {dag}.", { dag: "26 december 2026" })}
        </p>
      </Section>

      <CtaBand
        title={tx("Personeel nodig in 2027?")}
        body={tx("Plaats je klus, kies zelf wie komt en houd je bewijs op één plek.")}
        primaryHref={klusUrl()}
        primaryLabel={tx("Plaats een klus")}
        secondaryHref="/kennis/wet-dba"
        secondaryLabel={tx("De Wet DBA uitgelegd")}
      />
    </>
  );
}
