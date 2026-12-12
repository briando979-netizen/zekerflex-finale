import { getSiteT } from "@/lib/i18n/server";
import { vulInMet } from "@/lib/i18n/site";
import type { Metadata } from "next";
import { Section, SectionHead, CtaBand, FaqList, Stat } from "@/components/marketing/primitives";
import { FotoKolom } from "@/components/marketing/HeroMetFoto";
import { paginaFoto } from "@/lib/marketing/fotos";
import { canonical } from "@/lib/seo";
import { SalesPartnerForm } from "@/components/marketing/SalesPartnerForm";
import { SiteZinnen } from "@/components/marketing/SiteZinnen";
import { SALES_PARTNER_FORM_ZINNEN } from "@/lib/marketing/sales-partner-teksten";
import { SALES_PARTNER, HOW_IT_WORKS, SALES_PARTNER_FAQ, perMaandEur } from "@/lib/sales-partner";
import { robotsVerborgen } from "@/lib/seo/verbergen";

const title = "Sales voor ZekerFlex: € 30 per lead";
const description =
  "Breng als zzp'er bedrijven naar ZekerFlex en verdien € 30 per bedrijf dat 8 uur laat werken. Niet per uur, geen target, eigen salesdashboard met pitch en uitnodiging per mail.";

const metaBasis: Metadata = {
  title,
  description,
  keywords: ["sales op commissie", "acquisitie zzp", "per lead betaald", "sales bijbaan", "bijverdienen sales", "leads aanbrengen"],
  ...canonical("/sales-partner", { title, description }),
};
// vlag `publiek-alleen-flexwerk`: uit Google en uit de voettekst als de vlag aan is; de pagina blijft bereikbaar via een directe link
export async function generateMetadata(): Promise<Metadata> {
  return { ...metaBasis, ...(await robotsVerborgen("/sales-partner")) };
}

const euro0 = (n: number) => `€ ${n.toFixed(0)}`;

// De wervingspagina voor salesmensen (12 dec 2026, eigenaar: per lead € 30 na 8 gewerkte uren, niet per uur). De bedragen
// komen uit lib/sales-partner.ts, die ze uit de rekenregel van het dashboard haalt (lib/sales-partners/model.ts).
export default async function SalesPartnerPage() {
  const tx = await getSiteT();
  const perLead = euro0(SALES_PARTNER.perLeadEur);

  return (
    <>
      <div className="hero-ink text-white">
        <div className="shell grid items-center gap-10 py-20 md:py-24 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="eyebrow text-brand-mint">{tx("Sales voor ZekerFlex · zzp, per lead")}</p>
            <h1 className="mt-4 font-display text-4xl font-bold md:text-6xl">{tx("{bedrag} per bedrijf dat jij aanbrengt", { bedrag: perLead })}</h1>
            <p className="mt-6 max-w-2xl text-lg text-white/70">
              {vulInMet(
                tx("Jij vindt zaken die mensen tekortkomen en nodigt ze uit voor ZekerFlex. Zodra zo'n bedrijf {uren} uur heeft laten werken, verdien jij {bedrag}. {nietPerUur} Geen vast loon, geen target, eigen tempo.", {
                  uren: SALES_PARTNER.naGewerkteUren,
                  bedrag: perLead,
                }),
                { nietPerUur: <strong>{tx("Niet per uur, maar per geslaagde lead.")}</strong> },
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#aanmelden" className="btn-mint">{tx("Meld je aan")}</a>
              <a href="#hoe" className="btn-ghost-invert">{tx("Hoe het werkt")}</a>
            </div>
          </div>
          <FotoKolom foto={paginaFoto("sales-partner")} />
        </div>
      </div>

      <Section tone="paper">
        <SectionHead eyebrow={tx("Het aanbod")} title={tx("Eén bedrag, één voorwaarde")} intro={tx("Je verdient uit resultaat: pas als het bedrijf dat jij aanbracht echt mensen heeft laten werken.")} />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Stat value={perLead} label={tx("per aangebracht bedrijf, eenmalig, exclusief btw")} />
          <Stat value={String(SALES_PARTNER.naGewerkteUren)} label={tx("gewerkte uren bij dat bedrijf, dan staat je bedrag klaar")} />
          <Stat value={euro0(perMaandEur(10))} label={tx("bij tien geslaagde leads in een maand")} />
          <Stat value="€ 0" label={tx("instapkosten, uurloon of target: je werkt als zzp'er")} />
        </div>
        <p className="mt-8 max-w-2xl text-sm text-neutralx-600">
          {tx("Goedgekeurde uren tellen, betaald of nog niet. Een bedrijf dat via jou komt, krijgt geen gratis eerste maand: beloof die niet. Een bedrijf dat al op ZekerFlex staat of al door een ander is aangebracht, telt niet: registreer je lead dus vóór je belt of langsgaat.")}
        </p>
      </Section>

      <Section id="hoe">
        <SectionHead eyebrow={tx("Zo werkt het")} title={tx("In drie stappen naar je eerste € 30")} />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((s) => (
            <div key={s.title} className="rounded-2xl border border-hair bg-white p-6">
              <h3 className="font-display text-lg font-bold text-ink">{tx(s.title)}</h3>
              <p className="mt-2 text-sm text-neutralx-600">{tx(s.body)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="soft">
        <SectionHead eyebrow={tx("Je salesdashboard")} title={tx("Alles wat je nodig hebt staat klaar")} />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 text-sm text-neutralx-700">
          <div>
            <p className="font-semibold text-ink">{tx("Wat ZekerFlex is")}</p>
            <p className="mt-1">{tx("In drie zinnen, zodat je het aan een toonbank kunt uitleggen: diensten plaatsen, werkers reageren, betalen per gewerkt uur.")}</p>
          </div>
          <div>
            <p className="font-semibold text-ink">{tx("De pitch van 30 seconden")}</p>
            <p className="mt-1">{tx("Een kort script voor aan de telefoon of aan de deur, met de vraag, het aanbod en de volgende stap.")}</p>
          </div>
          <div>
            <p className="font-semibold text-ink">{tx("De vier fases")}</p>
            <p className="mt-1">{tx("Vinden, gesprek, uitnodigen en aanmelden, de eerste 8 uur. Per lead zie je in welke fase hij zit.")}</p>
          </div>
          <div>
            <p className="font-semibold text-ink">{tx("Uitnodiging en controle")}</p>
            <p className="mt-1">{tx("Met één knop mail je het bedrijf zijn uitnodiging. Het dashboard zegt per lead of alles klopt en wat er nog ontbreekt.")}</p>
          </div>
        </div>
      </Section>

      <Section tone="paper">
        <SectionHead eyebrow={tx("Aanmelden")} title={tx("Begin als salesmedewerker")} intro={tx("Vul het in. We nemen contact op, zetten je dashboard aan en je kunt dezelfde week beginnen.")} />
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

      <CtaBand
        title={tx("Klaar om te beginnen?")}
        body={tx("Meld je aan, of bekijk eerst hoe ZekerFlex werkt voor de bedrijven die je aanbrengt.")}
        primaryHref="#aanmelden"
        primaryLabel={tx("Aanmelden")}
        secondaryHref="/bedrijven"
        secondaryLabel={tx("Hoe het werkt voor bedrijven")}
      />
    </>
  );
}
