import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { PublicShiftList } from "@/components/marketing/PublicShiftList";
import { SnelAanvraagBlok } from "@/components/marketing/SnelAanvraagBlok";
import { LinkRij, StadBlok, StadCijfers } from "@/components/marketing/StadCijfers";
import { sectorFoto } from "@/lib/marketing/fotos";
import { personeelNaam } from "@/lib/seo-sectors";
import { breadcrumbJsonLd } from "@/lib/seo";
import type { City } from "@/lib/seo-cities";
import type { PublicShift } from "@/lib/public-shifts";
import type { Link as LinkData, Vraag } from "@/lib/seo-stad";
import {
  TWEE_MANIEREN,
  UITZEND_UITLEG,
  brancheVanStad,
  uitzendBranchePagina,
  uitzendPad,
  uitzendStadPagina,
  type UitzendBranche,
  type UitzendKant,
} from "@/lib/seo-uitzendbureau";

// "Uitzendbureau <stad>" en "<branche> uitzendbureau" (28 dec 2026). De tekst staat in lib/seo-uitzendbureau.ts (puur, getest);
// hier alleen de opmaak. ZekerFlex is zelf geen uitzendbureau: dat staat in de inleiding, de tabel en de eerste vraag.

const faqJsonLd = (faq: Vraag[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

function Knoppen({ knoppen }: { knoppen: [LinkData, LinkData] }) {
  const [eerste, tweede] = knoppen;
  return (
    <div className="mt-10 flex flex-wrap gap-3">
      <Link href={eerste.href} className="btn-primary">
        {eerste.label}
      </Link>
      <Link href={tweede.href} className="btn-ghost">
        {tweede.label}
      </Link>
    </div>
  );
}

function Kant({ k }: { k: UitzendKant }) {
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

function TweeManieren() {
  return (
    <div className="mt-12">
      <h2 className="font-display text-xl font-bold text-ink">Uitzendklus of freelance klus</h2>
      <div className="relative mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">Uitzendklus en freelance klus naast elkaar</caption>
          <thead>
            <tr className="border-b border-hairstrong text-neutralx-500">
              {TWEE_MANIEREN.kolommen.map((k, i) => (
                <th key={i} scope="col" className="py-2 pr-4 align-bottom font-medium">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TWEE_MANIEREN.rijen.map((r) => (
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
      <p className="mt-4 max-w-3xl leading-relaxed text-neutralx-600">{TWEE_MANIEREN.noot}</p>
    </div>
  );
}

function Vragen({ kop, faq }: { kop: string; faq: Vraag[] }) {
  return (
    <>
      <SectionHead eyebrow="Veelgestelde vragen" title={kop} />
      <div className="mt-8 max-w-3xl">
        <FaqList items={faq} />
      </div>
    </>
  );
}

// ---- /uitzendbureau/<stad> ----------------------------------------------------

export function UitzendStad({ city: c, shifts }: { city: City; shifts: PublicShift[] }) {
  const p = uitzendStadPagina(c);
  const foto = sectorFoto(brancheVanStad(c)[0]?.key ?? "freelance", `${c.slug}u`);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([
              ["Home", "/"],
              [UITZEND_UITLEG.label, UITZEND_UITLEG.href],
              [`Uitzendbureau ${c.name}`, uitzendPad(c.slug)],
            ]),
            faqJsonLd(p.faq),
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={foto}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
          <Knoppen knoppen={p.knoppen} />
        </HeroMetFoto>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Kant k={p.werker} />
          <Kant k={p.bedrijf} />
        </div>
        {p.cijfers ? <StadCijfers blok={p.cijfers} /> : null}
        <StadBlok kop={p.stad.kop} tekst={p.stad.tekst} />
        {p.branches.length ? (
          <div className="mt-12">
            <h2 className="font-display text-xl font-bold text-ink">{p.branchesKop}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {p.branches.map((b) => (
                <li key={b.kop} className="rounded-2xl border border-hair bg-white p-5">
                  <h3 className="font-display font-bold text-ink">{b.kop}</h3>
                  <p className="mt-2 text-sm text-neutralx-600">{b.tekst}</p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {b.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="font-semibold text-brand-600 hover:underline">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <TweeManieren />
        <h2 className="mt-12 font-display text-xl font-bold text-ink">
          {p.klussenKop}
          {shifts.length > 0 ? ` (${shifts.length})` : ""}
        </h2>
        <div className="mt-4">
          <PublicShiftList shifts={shifts} empty={p.klussenLeeg} />
        </div>
        <div className="mt-12">
          <SnelAanvraagBlok bron={uitzendPad(c.slug)} plaats={c.name} />
        </div>
        <div className="mt-12 max-w-3xl rounded-2xl border border-hair bg-white p-5 md:p-6">
          <h2 className="font-display text-lg font-bold text-ink">{p.bureau.kop}</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{p.bureau.tekst}</p>
          <p className="mt-3 text-sm">
            <Link href={p.bureau.link.href} className="font-semibold text-brand-600 hover:underline">
              {p.bureau.link.label}
            </Link>
          </p>
        </div>
      </Section>
      <Section tone="soft">
        <Vragen kop={p.faqKop} faq={p.faq} />
        {p.rijen.map((r) => (
          <LinkRij key={r.kop} kop={r.kop} links={r.links} />
        ))}
      </Section>
      <CtaBand {...p.cta} />
    </>
  );
}

// ---- /uitzendbureau/<branche> -------------------------------------------------

export function UitzendBrancheView({ branche, shifts }: { branche: UitzendBranche; shifts: PublicShift[] }) {
  const p = uitzendBranchePagina(branche);
  const b = p.b;
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            breadcrumbJsonLd([
              ["Home", "/"],
              [UITZEND_UITLEG.label, UITZEND_UITLEG.href],
              [b.kop, uitzendPad(b.slug)],
            ]),
            faqJsonLd(p.faq),
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(b.sector, `${b.slug}u`)}>
          <SectionHead kop="h1" eyebrow={`${b.kort.charAt(0).toUpperCase()}${b.kort.slice(1)} uitzendbureau`} title={b.kop} intro={b.intro} />
          <Knoppen
            knoppen={[
              { href: "/register?type=freelancer", label: "Gratis aanmelden voor werk" },
              { href: "/klus-plaatsen", label: "Personeel nodig" },
            ]}
          />
        </HeroMetFoto>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-hair bg-white p-5 md:p-6">
            <h2 className="font-display text-lg font-bold text-ink">Je zoekt werk in de {b.kort}</h2>
            <p className="mt-3 text-sm leading-relaxed text-neutralx-600">{b.werk}</p>
            <p className="mt-3 text-sm">
              <Link href={UITZEND_UITLEG.href} className="font-semibold text-brand-600 hover:underline">
                Zo start je als uitzendkracht
              </Link>
            </p>
          </div>
          <div className="rounded-2xl border border-hair bg-white p-5 md:p-6">
            <h2 className="font-display text-lg font-bold text-ink">Je zoekt personeel in de {b.kort}</h2>
            <p className="mt-3 text-sm leading-relaxed text-neutralx-600">{b.bedrijf}</p>
            {p.sector ? (
              <p className="mt-3 text-sm">
                <Link href={`/${p.sector.slug}`} className="font-semibold text-brand-600 hover:underline">
                  Zo huur je {personeelNaam(p.sector)} in
                </Link>
              </p>
            ) : null}
          </div>
        </div>
        <TweeManieren />
        <h2 className="mt-12 font-display text-xl font-bold text-ink">
          Open klussen in de {b.kort}
          {shifts.length > 0 ? ` (${shifts.length})` : ""}
        </h2>
        <div className="mt-4">
          <PublicShiftList shifts={shifts} empty="Er staan nu geen open klussen in deze branche. Meld je gratis aan: de app laat het je weten als er een klus bij jou in de buurt komt." />
        </div>
        <div className="mt-12">
          <SnelAanvraagBlok bron={uitzendPad(b.slug)} functie={b.kort} />
        </div>
      </Section>
      <Section tone="soft">
        <Vragen kop={`Vragen over ${b.kort} uitzendwerk`} faq={p.faq} />
        <LinkRij kop={`${b.kort.charAt(0).toUpperCase()}${b.kort.slice(1)} uitzendbureau per stad`} links={p.steden} />
        {p.werkSteden.length ? <LinkRij kop={`Werk in de ${b.kort} per stad`} links={p.werkSteden} /> : null}
      </Section>
      <CtaBand
        title={`Aan de slag in de ${b.kort}?`}
        body="Maak gratis je account, check je ID en kies je eerste klus. Personeel nodig? Plaats je klus in een paar minuten."
        primaryHref="/register?type=freelancer"
        primaryLabel="Gratis aanmelden"
        secondaryHref="/klus-plaatsen"
        secondaryLabel="Klus plaatsen"
      />
    </>
  );
}
