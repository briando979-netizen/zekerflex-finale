import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { PublicShiftList } from "@/components/marketing/PublicShiftList";
import { LinkRij, StadBlok } from "@/components/marketing/StadCijfers";
import { paginaFoto, sectorFoto } from "@/lib/marketing/fotos";
import { WIN_TEKST } from "@/lib/marketing/werken-in-nederland";
import { breadcrumbJsonLd } from "@/lib/seo";
import type { PublicShift } from "@/lib/public-shifts";
import type { Vraag } from "@/lib/seo-stad";
import {
  BELGIE_HUB,
  BELGIE_ONDERWERPEN,
  BELGIE_PAD,
  BELGIE_VOORWAARDEN,
  BELGISCHE_STEDEN,
  BRONNEN,
  CONTRACTEN,
  belgiePad,
  belgieStadPagina,
  type BelgieKant,
  type BelgieOnderwerp,
  type BelgischeStad,
} from "@/lib/seo-belgie";
import {
  BUITENLAND_STEDEN,
  andereSteden,
  buitenlandPad,
  buitenlandPagina,
  type BuitenlandStad,
  type BuitenlandTaal,
} from "@/lib/seo-buitenland-stad";

// Vindbaar in België, Duitsland en voor internationals (29 dec 2026). De tekst staat in lib/seo-belgie.ts en
// lib/seo-buitenland-stad.ts (puur, getest); hier alleen de opmaak. De Duitse en Engelse pagina's gaan bewust niet door de
// sitevertaling (tx): ze zijn al in hun eigen taal.

const faqJsonLd = (faq: Vraag[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

function JsonLd({ data }: { data: unknown[] }) {
  // eslint-disable-next-line react/no-danger
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}

function Kant({ k }: { k: BelgieKant }) {
  return (
    <div className="rounded-2xl border border-hair bg-white p-5 md:p-6">
      <h2 className="font-display text-lg font-bold text-ink">{k.kop}</h2>
      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-neutralx-600">
        {k.punten.map((p) => (
          <li key={p} className="flex gap-2">
            <span aria-hidden="true" className="mt-1 text-brand-600">
              ✓
            </span>
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {k.links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="font-semibold text-brand-600 hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stappen({ kop, stappen }: { kop: string; stappen: readonly { titel: string; tekst: string }[] }) {
  return (
    <div className="mt-12">
      <h2 className="font-display text-xl font-bold text-ink">{kop}</h2>
      <ol className="mt-4 grid gap-4 sm:grid-cols-2">
        {stappen.map((s, i) => (
          <li key={s.titel} className="rounded-2xl border border-hair bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Stap {i + 1}</p>
            <h3 className="mt-1 font-display font-bold text-ink">{s.titel}</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{s.tekst}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Contracten() {
  return (
    <div className="mt-12">
      <h2 className="font-display text-xl font-bold text-ink">Studentenjob of flexi-job</h2>
      <div className="relative mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">Studentenjob en flexi-job naast elkaar</caption>
          <thead>
            <tr className="border-b border-hairstrong text-neutralx-500">
              {CONTRACTEN.kolommen.map((k, i) => (
                <th key={i} scope="col" className="py-2 pr-4 align-bottom font-medium">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CONTRACTEN.rijen.map((r) => (
              <tr key={r[0]} className="border-b border-hair align-top">
                <th scope="row" className="py-3 pr-4 font-semibold text-ink">
                  {r[0]}
                </th>
                <td className="py-3 pr-4 text-neutralx-700">{r[1]}</td>
                <td className="py-3 pr-4 text-neutralx-700">{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-3xl leading-relaxed text-neutralx-600">{CONTRACTEN.noot}</p>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="text-neutralx-500">Bron:</span>
        {BRONNEN.map((b) => (
          <a key={b.href} href={b.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
            {b.label}
          </a>
        ))}
      </p>
    </div>
  );
}

function Klussen({ kop, leeg, shifts, taal = "nl" }: { kop: string; leeg: string; shifts: PublicShift[]; taal?: "nl" | "de" | "en" }) {
  return (
    <>
      <h2 className="mt-12 font-display text-xl font-bold text-ink">
        {kop}
        {shifts.length > 0 ? ` (${shifts.length})` : ""}
      </h2>
      <div className="mt-4">
        <PublicShiftList shifts={shifts} empty={leeg} taal={taal} />
      </div>
    </>
  );
}

const stedenLinks = () => BELGISCHE_STEDEN.map((s) => ({ href: belgiePad(s.slug), label: s.naam }));

// ---- /belgie/<stad> ---------------------------------------------------------------------------------------------------

export function BelgieStad({ stad: s, shifts }: { stad: BelgischeStad; shifts: PublicShift[] }) {
  const p = belgieStadPagina(s);
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            ["Home", "/"],
            ["België", BELGIE_PAD],
            [s.naam, belgiePad(s.slug)],
          ]),
          faqJsonLd(p.faq),
        ]}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(s.foto, `${s.slug}be`)}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/register?type=freelancer" className="btn-primary">
              Gratis account maken
            </Link>
            <Link href="/klus-plaatsen" className="btn-ghost">
              Klus plaatsen
            </Link>
          </div>
        </HeroMetFoto>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Kant k={p.werker} />
          <Kant k={p.bedrijf} />
        </div>
        <StadBlok kop={p.lokaal.kop} tekst={p.lokaal.tekst} />
        <Stappen kop={p.stappenKop} stappen={p.stappen} />
        <Contracten />
        <Klussen kop={p.klussenKop} leeg={p.klussenLeeg} shifts={shifts} />
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={p.faqKop} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
        {p.rijen.map((r) => (
          <LinkRij key={r.kop} kop={r.kop} links={r.links} />
        ))}
      </Section>
      <CtaBand {...p.cta} />
    </>
  );
}

// ---- /belgie/jobstudent-zoeken en /belgie/flexi-jobber-zoeken ------------------------------------------------------------

export function BelgieOnderwerpView({ o, shifts }: { o: BelgieOnderwerp; shifts: PublicShift[] }) {
  const ander = BELGIE_ONDERWERPEN.find((x) => x.slug !== o.slug);
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            ["Home", "/"],
            ["België", BELGIE_PAD],
            [o.titel, belgiePad(o.slug)],
          ]),
          faqJsonLd(o.faq),
        ]}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(o.foto, `${o.slug}be`)}>
          <SectionHead kop="h1" eyebrow={o.eyebrow} title={o.kop} intro={o.intro} />
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/register?type=bedrijf" className="btn-primary">
              Gratis bedrijfsaccount
            </Link>
            <Link href={BELGIE_VOORWAARDEN} className="btn-ghost">
              Bemiddelingsvoorwaarden
            </Link>
          </div>
        </HeroMetFoto>
        <div className="mt-12 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-ink">{o.watKop}</h2>
          <ul className="mt-4 space-y-3 leading-relaxed text-neutralx-600">
            {o.wat.map((w) => (
              <li key={w} className="flex gap-2">
                <span aria-hidden="true" className="mt-1 text-brand-600">
                  ✓
                </span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="text-neutralx-500">Bron:</span>
            {o.bronnen.map((b) => (
              <a key={b.href} href={b.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
                {b.label}
              </a>
            ))}
          </p>
        </div>
        <Stappen kop={o.regelKop} stappen={o.regels} />
        <Klussen kop="Open klussen in Vlaanderen" leeg="Er staan nu geen open klussen in Vlaanderen. Plaats de eerste: een account is gratis en zonder abonnement." shifts={shifts} />
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={`Vragen over ${o.slug === "jobstudent-zoeken" ? "jobstudenten" : "flexi-jobbers"}`} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={o.faq} />
        </div>
        <LinkRij kop={`${o.slug === "jobstudent-zoeken" ? "Jobstudenten" : "Flexi-jobbers"} per stad`} links={stedenLinks()} />
        <LinkRij
          kop="Meer over België"
          links={[
            { href: BELGIE_PAD, label: "ZekerFlex in België" },
            ...(ander ? [{ href: belgiePad(ander.slug), label: ander.titel }] : []),
            { href: BELGIE_VOORWAARDEN, label: "Bemiddelingsvoorwaarden" },
          ]}
        />
      </Section>
      <CtaBand
        title="Plaats je eerste klus in Vlaanderen"
        body="Gratis account, geen abonnement. Je betaalt pas als er gewerkt is."
        primaryHref="/register?type=bedrijf"
        primaryLabel="Gratis bedrijfsaccount"
        secondaryHref={BELGIE_PAD}
        secondaryLabel="Zo werkt het in België"
      />
    </>
  );
}

// ---- /belgie ------------------------------------------------------------------------------------------------------------

export function BelgieHub({ shifts }: { shifts: PublicShift[] }) {
  const h = BELGIE_HUB;
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            ["Home", "/"],
            ["België", BELGIE_PAD],
          ]),
          faqJsonLd(h.faq),
        ]}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto("horeca", "belgie")}>
          <SectionHead kop="h1" eyebrow={h.eyebrow} title={h.kop} intro={h.intro} />
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/register?type=freelancer" className="btn-primary">
              Ik zoek een job
            </Link>
            <Link href="/register?type=bedrijf" className="btn-ghost">
              Ik zoek personeel
            </Link>
          </div>
        </HeroMetFoto>
        <Stappen kop={h.stappenBedrijfKop} stappen={h.stappenBedrijf} />
        <Stappen kop={h.stappenWerkerKop} stappen={h.stappenWerker} />
        <Contracten />
        <LinkRij kop={h.stedenKop} links={stedenLinks()} />
        <LinkRij kop={h.onderwerpenKop} links={BELGIE_ONDERWERPEN.map((o) => ({ href: belgiePad(o.slug), label: o.titel }))} />
        <Klussen kop="Open klussen in Vlaanderen" leeg="Er staan nu geen open klussen in Vlaanderen. Maak gratis een account, dan krijg je bericht zodra er een klus bij je in de buurt is." shifts={shifts} />
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title="Vragen over ZekerFlex in België" />
        <div className="mt-8 max-w-3xl">
          <FaqList items={h.faq} />
        </div>
        <LinkRij
          kop="Meer lezen"
          links={[
            { href: BELGIE_VOORWAARDEN, label: "Bemiddelingsvoorwaarden voor België" },
            { href: "/werken-in-nederland", label: "Werken in Nederland" },
          ]}
        />
      </Section>
      <CtaBand
        title="Studentenjob, flexi-job of personeel nodig?"
        body="Een account is gratis. Werkers kiezen zelf hun klussen, bedrijven kiezen zelf wie er komt."
        primaryHref="/register?type=freelancer"
        primaryLabel="Ik zoek een job"
        secondaryHref="/register?type=bedrijf"
        secondaryLabel="Ik zoek personeel"
      />
    </>
  );
}

// ---- /de/arbeiten-in/<stad> en /en/jobs-in/<stad> --------------------------------------------------------------------

const HOME: Record<BuitenlandTaal, string> = { de: "Startseite", en: "Home" };
const FAQ_EYEBROW: Record<BuitenlandTaal, string> = { de: "Häufige Fragen", en: "Frequently asked questions" };

export function BuitenlandStadView({ taal, stad: s, shifts }: { taal: BuitenlandTaal; stad: BuitenlandStad; shifts: PublicShift[] }) {
  const p = buitenlandPagina(taal, s);
  const basis = paginaFoto("werken-in-nederland");
  const foto = basis ? { ...basis, alt: WIN_TEKST[taal].fotoAlt } : undefined;
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            [HOME[taal], "/"],
            [p.knopMeer.label, p.knopMeer.href],
            [s.naam, buitenlandPad(taal, s.slug)],
          ]),
          faqJsonLd(p.faq),
        ]}
      />
      <Section>
        <HeroMetFoto foto={foto}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/register?type=freelancer" className="btn-primary">
              {p.knopStart}
            </Link>
            <Link href={p.knopMeer.href} className="btn-ghost">
              {p.knopMeer.label}
            </Link>
          </div>
        </HeroMetFoto>
        <StadBlok kop={p.lokaal.kop} tekst={p.lokaal.tekst} />
        <div className="mt-12">
          <h2 className="font-display text-xl font-bold text-ink">{p.manierenKop}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {p.manieren.map((m) => (
              <div key={m.kop} className="rounded-2xl border border-hair bg-white p-5 md:p-6">
                <h3 className="font-display text-lg font-bold text-ink">{m.kop}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{m.tekst}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-hair bg-white p-5 md:p-6">
            <h2 className="font-display text-lg font-bold text-ink">{p.nodigKop}</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-neutralx-600">
              {p.nodig.map((n) => (
                <li key={n} className="flex gap-2">
                  <span aria-hidden="true" className="mt-1 text-brand-600">
                    ✓
                  </span>
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-hair bg-white p-5 md:p-6">
            <h2 className="font-display text-lg font-bold text-ink">{p.tipsKop}</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-neutralx-600">
              {p.tips.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm">
              <a href={p.tipLink.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
                {p.tipLink.label}
              </a>
            </p>
          </div>
        </div>
        <Klussen kop={p.klussenKop} leeg={p.klussenLeeg} shifts={shifts} taal={taal} />
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow={FAQ_EYEBROW[taal]} title={p.faqKop} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
        <LinkRij kop={p.andereKop} links={andereSteden(taal, s)} />
      </Section>
      <CtaBand {...p.cta} />
    </>
  );
}

/** De steden van één taal als links, voor de pagina "Werken in Nederland" in die taal. */
export function BuitenlandStedenRij({ taal, kop }: { taal: BuitenlandTaal; kop: string }) {
  return <LinkRij kop={kop} links={BUITENLAND_STEDEN[taal].map((s) => ({ href: buitenlandPad(taal, s.slug), label: s.naam }))} />;
}
