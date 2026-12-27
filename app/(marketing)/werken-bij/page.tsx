import { getSiteT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { SiteZinnen } from "@/components/marketing/SiteZinnen";
import { VerkoperCheck } from "@/components/marketing/VerkoperCheck";
import { VerkoperRekenhulp } from "@/components/marketing/VerkoperRekenhulp";
import { SALES_PARTNER, SALES_PARTNER_FAQ } from "@/lib/sales-partner";
import { VACATURES, VACATURE_WAARDEN, vacaturePad, vacaturePlaats } from "@/lib/marketing/werken-bij";
import {
  BRANCHES,
  EXTRA_VRAGEN,
  NIET,
  SOLLICITEER_PAD,
  STAPPEN,
  VERDIENSTEN,
  VERKOPER_KLIENT_ZINNEN,
  WEL,
} from "@/lib/marketing/verkopers-werving";
import { canonical } from "@/lib/seo";
import { seoTitel } from "@/lib/seo-tekst";

const PATH = "/werken-bij";
// 27 dec 2026: binnen 60 tekens, met de woorden waarop werkzoekers zoeken ("verkoper op commissiebasis")
const title = "Werken bij ZekerFlex: verkoper op commissiebasis (zzp)";
const description =
  "Verkoopopdrachten voor zzp'ers: breng bedrijven naar ZekerFlex en verdien € 30 per bedrijf dat 8 uur laat werken. Eigen tijden, geen target, geen kosten om te beginnen.";

export const metadata: Metadata = {
  title: { absolute: seoTitel(title) },
  description,
  keywords: ["werken bij ZekerFlex", "verkoper zzp", "verkoopopdrachten zzp", "sales op commissie", "thuiswerk verkoper", "acquisitie zzp"],
  ...canonical(PATH, { title, description }),
};

// Een voorbeeld van het salesdashboard in de kop (verzonnen zaken, als voorbeeld gemarkeerd). De namen zijn die uit de
// voorbeeldfactuur in het belpakket voor verkopers.
const VOORBEELD = [
  { naam: "Café De Hoek", plaats: "Amsterdam", uren: 8 },
  { naam: "Magazijn Noord", plaats: "Rotterdam", uren: 6 },
  { naam: "Partyverhuur West", plaats: "Amsterdam", uren: null },
] as const;

const ANKERS = [
  { href: "#check", label: "Kom je in aanmerking?" },
  { href: "#verdiensten", label: "Verdiensten" },
  { href: "#zo-werkt-het", label: "Zo werkt het" },
  { href: "#vacatures", label: "Vacatures" },
  { href: "#vragen", label: "Vragen" },
] as const;

// Werken bij ZekerFlex (26 dec 2026 het vacatureoverzicht; 27 dec 2026, eigenaar: "bekijk salesprofessionals.eu, zo eentje
// wil ik ook voor zekerflex"): de wervingspagina voor verkopers, opgebouwd als zo'n wervingssite. Kop met de feiten,
// geschiktheidstest, branches, rekenvoorbeeld, zo werkt het, wel/niet, eerlijk vooraf, vacaturekaarten, vragen en een
// slotknop. Teksten in lib/marketing/verkopers-werving.ts; bedragen uit lib/sales-partner.ts (MODEL_C), zoals het belpakket.
export default async function WerkenBijPage() {
  const tx = await getSiteT();
  const { bedrag, uren } = VACATURE_WAARDEN;
  const w = { bedrag, uren };
  const vragen = [...SALES_PARTNER_FAQ, ...EXTRA_VRAGEN].map((f) => ({ q: tx(f.q), a: tx(f.a, w) }));
  const kerncijfers = [
    { waarde: bedrag, label: tx("per bedrijf dat jij aanbrengt") },
    { waarde: tx("14 dagen"), label: tx("na je factuur staat het op je rekening") },
    { waarde: "€ 0", label: tx("om te beginnen: geen licentie, geen target") },
  ];

  return (
    <>
      <div className="hero-ink text-white">
        <div className="shell grid items-center gap-12 py-16 md:py-20 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="inline-flex flex-wrap items-center gap-x-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/80">
              <span>{tx("Verkoopopdrachten voor zzp'ers")}</span>
              <span aria-hidden="true">·</span>
              <span>{tx("Vanuit huis of langs de deur")}</span>
            </p>
            <p className="eyebrow mt-6 text-brand-mint">{tx("Werken bij ZekerFlex · verkoper op commissie")}</p>
            <h1 className="mt-3 text-balance font-display text-4xl font-bold leading-tight md:text-6xl">
              {tx("Verkopen voor ZekerFlex: opdrachten voor zzp'ers")}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-white/75">
              {tx("Je brengt zaken die mensen tekortkomen naar ZekerFlex. Per bedrijf dat {uren} uur laat werken verdien je {bedrag}. Eigen tijden, vanuit huis of langs de deur.", w)}
            </p>
            <dl className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
              {kerncijfers.map((k) => (
                <div key={k.label} className="rounded-xl border border-white/15 bg-white/5 p-4">
                  <dt className="sr-only">{k.label}</dt>
                  <dd className="num font-display text-2xl font-bold text-brand-mint">{k.waarde}</dd>
                  <dd className="mt-1 text-sm text-white/70">{k.label}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={SOLLICITEER_PAD} className="btn-mint">{tx("Solliciteer in 3 minuten")}</Link>
              <a href="#vacatures" className="btn-ghost-invert">{tx("Bekijk de vacatures")}</a>
            </div>
          </div>

          <figure className="mx-auto w-full max-w-md">
            <div className="rounded-3xl bg-white p-5 text-ink shadow-2xl ring-1 ring-white/20">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutralx-500">{tx("Jouw salesdashboard")}</p>
                <span className="pill bg-paper-soft text-neutralx-600">{tx("Voorbeeld")}</span>
              </div>
              <ul className="mt-4 space-y-3">
                {VOORBEELD.map((b) => {
                  const pct = b.uren === null ? 0 : Math.min(100, Math.round((b.uren / uren) * 100));
                  const geldig = b.uren !== null && b.uren >= uren;
                  return (
                    <li key={b.naam} className="rounded-2xl border border-hair p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold">{b.naam}</p>
                          <p className="text-xs text-neutralx-500">{b.plaats}</p>
                        </div>
                        {geldig ? (
                          <span className="pill-ok">{tx("Geldig")} · {bedrag}</span>
                        ) : b.uren === null ? (
                          <span className="pill bg-plan-soft text-plan-ink">{tx("Uitgenodigd")}</span>
                        ) : (
                          <span className="pill bg-paper-soft text-neutralx-700">{tx("{n} van {totaal} uur", { n: b.uren, totaal: uren })}</span>
                        )}
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-soft" aria-hidden="true">
                        <div className={`h-full rounded-full ${geldig ? "bg-brand-600" : "bg-plan"}`} style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-money-soft px-4 py-3">
                <span className="text-sm font-medium text-money-ink">{tx("Klaar om te factureren")}</span>
                <span className="num font-display text-xl font-bold text-money-ink">{bedrag}</span>
              </div>
            </div>
            <figcaption className="mt-3 text-center text-xs text-white/60">
              {tx("Zo ziet je dashboard eruit. De bedrijven zijn een voorbeeld.")}
            </figcaption>
          </figure>
        </div>
      </div>

      <nav aria-label={tx("Op deze pagina")} className="border-b border-hair bg-white">
        <ul className="shell flex gap-6 overflow-x-auto py-3 text-sm font-medium text-neutralx-700">
          {ANKERS.map((a) => (
            <li key={a.href} className="flex-shrink-0">
              <a href={a.href} className="hover:text-ink hover:underline">{tx(a.label)}</a>
            </li>
          ))}
        </ul>
      </nav>

      <Section id="check" tone="paper">
        <SectionHead eyebrow={tx("Kom je in aanmerking?")} title={tx("Past verkopen voor ZekerFlex bij jou?")} intro={tx("Drie vragen. Je ziet meteen of het past.")} />
        <div className="mt-8">
          <SiteZinnen zinnen={VERKOPER_KLIENT_ZINNEN}>
            <VerkoperCheck />
          </SiteZinnen>
        </div>
      </Section>

      <Section tone="soft">
        <SectionHead eyebrow={tx("Waar je bedrijven vindt")} title={tx("Hier vind je het snelst een bedrijf")} intro={tx("Zaken die vaker mensen nodig hebben, niet één keer. Zo'n bedrijf blijft boeken.")} />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BRANCHES.map((b) => (
            <div key={b.kop} className="card border-t-4 border-t-brand-500 p-5">
              <h3 className="font-display text-lg font-bold text-ink">{tx(b.kop)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{tx(b.tekst)}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-neutralx-600">{tx("Geen beveiliging: daar is een vergunning voor nodig.")}</p>
      </Section>

      <Section id="verdiensten" tone="paper">
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <div>
            <SectionHead eyebrow={tx("Verdiensten")} title={tx("Wat levert een maand verkopen op?")} intro={tx("Schuif hoeveel bedrijven je per maand aanbrengt.")} />
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {VERDIENSTEN.map((v) => (
                <div key={v.kop}>
                  <h3 className="font-semibold text-ink">{tx(v.kop)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-neutralx-600">{tx(v.tekst, w)}</p>
                </div>
              ))}
            </div>
          </div>
          <SiteZinnen zinnen={VERKOPER_KLIENT_ZINNEN}>
            <VerkoperRekenhulp perBedrijfEur={SALES_PARTNER.perLeadEur} uren={uren} />
          </SiteZinnen>
        </div>
      </Section>

      <Section id="zo-werkt-het" tone="soft">
        <SectionHead eyebrow={tx("Zo werkt het")} title={tx("Van sollicitatie naar je eerste bedrijf")} intro={tx("Je kunt dezelfde week beginnen.")} />
        <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STAPPEN.map((s, i) => (
            <li key={s.kop} className="relative rounded-2xl border border-hair bg-white p-6">
              <span className="num flex h-10 w-10 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-white" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{tx(s.kop)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{tx(s.tekst, w)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="paper">
        <SectionHead eyebrow={tx("Is dit iets voor jou?")} title={tx("Eerlijk: voor wie het past, en voor wie niet")} />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-brand-500/40 bg-mintwash p-6">
            <h3 className="font-display text-lg font-bold text-ink">{tx("Wel, als je…")}</h3>
            <ul className="mt-4 space-y-2.5 text-[0.97rem] text-ink-soft">
              {WEL.map((r) => (
                <li key={r} className="flex gap-3">
                  <span aria-hidden="true" className="font-bold text-brand-700">✓</span>
                  <span>{tx(r)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-hairstrong bg-paper-soft p-6">
            <h3 className="font-display text-lg font-bold text-ink">{tx("Niet, als je…")}</h3>
            <ul className="mt-4 space-y-2.5 text-[0.97rem] text-ink-soft">
              {NIET.map((r) => (
                <li key={r} className="flex gap-3">
                  <span aria-hidden="true" className="font-bold text-neutralx-500">✕</span>
                  <span>{tx(r)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section tone="ink">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
          <SectionHead
            invert
            eyebrow={tx("Eerlijk vooraf")}
            title={tx("De werkers staan klaar. De bedrijven haal jij binnen.")}
            intro={tx("Er staan honderden werkers in de app, de meeste in Amsterdam en Rotterdam. Nu zoeken we de bedrijven erbij: dat is jouw werk. Hoe snel je je eerste {bedrag} hebt, hangt af van wanneer het bedrijf zijn eerste dienst plant. Reken op een paar weken.", w)}
          />
          <Link href={SOLLICITEER_PAD} className="btn-mint">{tx("Solliciteer nu")}</Link>
        </div>
      </Section>

      <Section id="vacatures" tone="soft">
        <SectionHead eyebrow={tx("Vacatures")} title={tx("Openstaande vacatures")} />
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {VACATURES.map((v) => (
            <Link key={v.slug} href={vacaturePad(v)} className="card group flex flex-col p-6 transition-shadow hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500">
              <h3 className="font-display text-xl font-bold text-ink">{tx(v.titel)}</h3>
              <p className="mt-1 text-sm text-neutralx-600">
                {tx(v.werkvorm)} · {tx(vacaturePlaats(v))}
              </p>
              <p className="mt-3 flex-1 text-[0.97rem] leading-relaxed text-ink-soft">{tx(v.kort, VACATURE_WAARDEN)}</p>
              <p className="mt-4 text-sm font-semibold text-brand-700">{tx("Bekijk de vacature")} →</p>
            </Link>
          ))}
          <Link href="/over-ons#werken-bij" className="group flex flex-col rounded-2xl border border-dashed border-hairstrong p-6 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500">
            <h3 className="font-display text-xl font-bold text-ink">{tx("Niets voor jou bij?")}</h3>
            <p className="mt-3 flex-1 text-[0.97rem] leading-relaxed text-ink-soft">{tx("Goede mensen zijn altijd welkom. Stuur je cv en vertel wat je wilt doen.")}</p>
            <p className="mt-4 text-sm font-semibold text-brand-700">{tx("Stuur een open sollicitatie")} →</p>
          </Link>
        </div>
      </Section>

      <Section id="vragen" tone="paper">
        <SectionHead eyebrow={tx("Veelgestelde vragen")} title={tx("Goed om te weten")} />
        <div className="mt-8"><FaqList items={vragen} /></div>
      </Section>

      <CtaBand
        title={tx("Klaar om voor jezelf te verkopen?")}
        body={tx("Solliciteren kost drie minuten. Je kunt dezelfde week beginnen.")}
        primaryHref={SOLLICITEER_PAD}
        primaryLabel={tx("Solliciteer nu")}
        secondaryHref="/bedrijven"
        secondaryLabel={tx("Zo werkt ZekerFlex voor bedrijven")}
      />
    </>
  );
}
