import Link from "next/link";
import { ldJson } from "@/lib/seo/json-ld";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { LinkRij } from "@/components/marketing/StadCijfers";
import { PublicShiftList } from "@/components/marketing/PublicShiftList";
import { sectorFoto } from "@/lib/marketing/fotos";
import { breadcrumbJsonLd } from "@/lib/seo";
import type { PublicShift } from "@/lib/public-shifts";
import type { Vraag } from "@/lib/seo-stad";
import { FREELANCE_PAD, branchePad, type BuitenLink, type FreelanceBranchePagina } from "@/lib/seo-freelance";

// De onderdelen van de freelancepagina's (10 dec 2026, lib/seo-freelance.ts en lib/seo-freelancer-inhuren.ts): een tabel,
// een lijst links (binnen en naar de Belastingdienst of de KVK) en de hele pagina van een branche, /freelance-werk/<branche>.
// Servercomponenten; de teksten komen uit de lib-bestanden, zodat de bewakers dezelfde tekst lezen als de bezoeker.

export function faqJsonLd(faq: Vraag[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

const extern = (href: string): boolean => /^https?:\/\//.test(href);

/** Een lijst links: binnen de site met Link, naar buiten in een nieuw tabblad. */
export function Verwijzingen({ links }: { links: BuitenLink[] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-2">
      {links.map((l) => (
        <li key={l.href}>
          {extern(l.href) ? (
            <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full border border-hairstrong bg-white px-3 py-1 text-sm text-neutralx-700 hover:border-brand-500">
              {l.label} ↗
            </a>
          ) : (
            <Link href={l.href} className="inline-block rounded-full border border-hairstrong bg-white px-3 py-1 text-sm text-neutralx-700 hover:border-brand-500">
              {l.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Een vergelijkingstabel: de eerste kolom is de rijkop. */
export function VergelijkTabel({ kop, kolommen, rijen }: { kop: string; kolommen: string[]; rijen: string[][] }) {
  return (
    <div className="relative mt-6 overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">{kop}</caption>
        <thead>
          <tr className="border-b border-hairstrong text-neutralx-500">
            {kolommen.map((k, i) => (
              <th key={`${i}-${k}`} scope="col" className="py-2 pr-4 font-medium">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rijen.map((r) => (
            <tr key={r[0]} className="border-b border-hair align-top">
              {r.map((cel, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-2 pr-4 font-semibold text-ink">
                    {cel}
                  </th>
                ) : (
                  <td key={i} className="py-2 pr-4 text-neutralx-700">
                    {cel}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Een kop met alinea's, binnen de leesbreedte. */
export function TekstBlok({ kop, alineas, id }: { kop: string; alineas: string[]; id?: string }) {
  return (
    <div id={id} className={`mt-14 max-w-3xl ${id ? "scroll-mt-24" : ""}`}>
      <h2 className="font-display text-xl font-bold text-ink">{kop}</h2>
      {alineas.map((a, i) => (
        <p key={i} className="mt-3 leading-relaxed text-neutralx-600">
          {a}
        </p>
      ))}
    </div>
  );
}

/** /freelance-werk/<branche>: de hele pagina. De open klussen zijn al gefilterd op de branche. */
export function FreelanceBrancheView({ p, shifts }: { p: FreelanceBranchePagina; shifts: PublicShift[] }) {
  const b = p.b;
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([breadcrumbJsonLd([["Home", "/"], ["Freelance werk", FREELANCE_PAD], [b.kop, branchePad(b)]]), faqJsonLd(p.faq)]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto(b.sector, b.slug)}>
          <SectionHead kop="h1" eyebrow={p.eyebrow} title={b.kop} intro={p.intro} />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register?type=freelancer" className="btn-primary">
              Gratis account maken
            </Link>
            <Link href={FREELANCE_PAD} className="btn-ghost">
              Alle freelance werk
            </Link>
          </div>
        </HeroMetFoto>
        <h2 className="mt-12 font-display text-xl font-bold text-ink">
          {p.klussenKop}
          {shifts.length > 0 ? ` (${shifts.length})` : ""}
        </h2>
        <div className="mt-4">
          <PublicShiftList shifts={shifts} empty={p.klussenLeeg} />
        </div>
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{p.werkKop}</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {b.klussen.map((k) => (
            <li key={k.titel} className="rounded-2xl border border-hair bg-white p-5">
              <h3 className="font-display font-bold text-ink">{k.titel}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{k.tekst}</p>
            </li>
          ))}
        </ul>
        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">{p.eisenKop}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-neutralx-600">
              {b.eisen.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-ink">{p.wanneerKop}</h2>
            <p className="mt-3 leading-relaxed text-neutralx-600">{b.wanneer}</p>
          </div>
        </div>
        <TekstBlok kop={p.verdienKop} alineas={p.verdien} />
        <div className="mt-14 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-ink">{p.regelKop}</h2>
          <p className="mt-3 leading-relaxed text-neutralx-600">
            {p.regel}{" "}
            <Link href={p.regelLink.href} className="font-medium text-brand-600 hover:underline">
              {p.regelLink.label} →
            </Link>
          </p>
        </div>
        {p.rijen.map((r) => (
          <LinkRij key={r.kop} kop={r.kop} links={r.links} />
        ))}
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={p.faqKop} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
      </Section>
      <CtaBand
        title={p.ctaTitel}
        body="Maak gratis een account en reageer op klussen die bij je passen, met of zonder KVK."
        primaryHref="/register?type=freelancer"
        primaryLabel="Gratis account maken"
        secondaryHref="/starten-als-uitzendkracht"
        secondaryLabel="Werken zonder KVK"
      />
    </>
  );
}
