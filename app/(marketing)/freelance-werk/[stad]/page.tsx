import type { Metadata } from "next";
import { ldJson } from "@/lib/seo/json-ld";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section, SectionHead, CtaBand, FaqList } from "@/components/marketing/primitives";
import { HeroMetFoto } from "@/components/marketing/HeroMetFoto";
import { sectorFoto } from "@/lib/marketing/fotos";
import { PublicShiftList } from "@/components/marketing/PublicShiftList";
import { FreelanceBrancheView, faqJsonLd } from "@/components/marketing/FreelanceLanding";
import { publicOpenShifts } from "@/lib/public-shifts";
import { shiftCategory } from "@/lib/shifts/category";
import { CITIES, RADIUS_KM, cityBySlug } from "@/lib/seo-cities";
import { SECTORS, werkKop } from "@/lib/seo-sectors";
import { breadcrumbJsonLd } from "@/lib/seo";
import { StadCijfers } from "@/components/marketing/StadCijfers";
import { buurLabel, dichtbij } from "@/lib/seo-stad";
import {
  FREELANCE_BRANCHES,
  bijBranche,
  branchePad,
  freelanceBranche,
  freelanceBrancheBySlug,
  freelanceBrancheMetadata,
  freelanceStad,
  freelanceStadMetadata,
} from "@/lib/seo-freelance";
import { freelanceStand } from "@/lib/seo-freelance-server";

export const revalidate = 900;
export const dynamicParams = false;

// 10 dec 2026: dit segment draagt twee soorten pagina's. Een stad (lib/seo-cities.ts) en, sinds die dag, een branche met
// zzp-werk (FREELANCE_BRANCHES in lib/seo-freelance.ts: /freelance-werk/horeca, /freelance-werk/schoonmaak, …). De slugs
// botsen niet (tests/seo-freelance.test.ts). De branchepagina tekent components/marketing/FreelanceLanding.tsx.
export function generateStaticParams() {
  return [...CITIES.map((c) => ({ stad: c.slug })), ...FREELANCE_BRANCHES.map((b) => ({ stad: b.slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ stad: string }> }): Promise<Metadata> {
  const slug = (await params).stad;
  const c = cityBySlug(slug);
  if (c) return freelanceStadMetadata(c);
  const b = freelanceBrancheBySlug(slug);
  return b ? freelanceBrancheMetadata(b) : {};
}

export default async function FreelanceWerkStadPage({ params }: { params: Promise<{ stad: string }> }) {
  const slug = (await params).stad;
  const branche = freelanceBrancheBySlug(slug);
  if (branche) {
    const [alle, stand] = await Promise.all([publicOpenShifts().catch(() => []), freelanceStand()]);
    const shifts = alle.filter((s) => bijBranche(branche, s, shiftCategory(s.title, s.skill).key)).slice(0, 12);
    return <FreelanceBrancheView p={freelanceBranche(branche, stand)} shifts={shifts} />;
  }
  const c = cityBySlug(slug);
  if (!c) notFound();
  const shifts = await publicOpenShifts({ near: { lat: c.lat, lng: c.lng, km: RADIUS_KM }, take: 30 }).catch(() => []);
  // 22 nov 2026: de cijfers van het CBS voor deze stad (lib/seo-stad.ts); 10 dec: de tekst staat in lib/seo-freelance.ts
  const p = freelanceStad(c);

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: ldJson([
            // het overzicht /freelance-werk, niet /klussen: die lijst staat met de vlag publiek-alleen-flexwerk op noindex
            breadcrumbJsonLd([["Home", "/"], ["Freelance werk", "/freelance-werk"], [`Freelance werk ${c.name}`, `/freelance-werk/${c.slug}`]]),
            faqJsonLd(p.faq),
          ]),
        }}
      />
      <Section>
        <HeroMetFoto foto={sectorFoto("freelance", c.slug)}>
        <SectionHead kop="h1" eyebrow={p.eyebrow} title={p.titel} intro={p.intro} />
        </HeroMetFoto>
        <h2 className="mt-12 font-display text-xl font-bold text-ink">
          {p.klussenKop}
          {shifts.length > 0 ? ` (${shifts.length})` : ""}
        </h2>
        <div className="mt-4">
          <PublicShiftList shifts={shifts} empty={p.klussenLeeg} />
        </div>
        <p className="mt-6 text-sm text-neutralx-600">
          Liever zonder KVK werken?{" "}
          <Link href="/starten-als-uitzendkracht" className="font-medium text-brand-600 hover:underline">
            Werk als uitzendkracht via een aangesloten uitzendbureau
          </Link>
          . Ben je een bedrijf in {c.name}?{" "}
          <Link href={`/personeel-inhuren/${c.slug}`} className="font-medium text-brand-600 hover:underline">
            Huur hier flexkrachten in
          </Link>
          .
        </p>
        {p.cijfers ? <StadCijfers blok={p.cijfers} /> : null}
        <h2 className="mt-14 font-display text-xl font-bold text-ink">{p.branchesKop}</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-neutralx-600">{p.branchesUitleg}</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {p.branches.map(({ b, cijfer }) => (
            <li key={b.slug}>
              <Link href={branchePad(b)} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">{b.kop}</span>
                {cijfer ? <span className="block text-xs text-neutralx-500">{cijfer}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mt-14 font-display text-xl font-bold text-ink">Werk per branche in {c.name}</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SECTORS.map((s) => (
            <li key={s.workerSlug}>
              <Link href={`/${s.workerSlug}/${c.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
                <span className="font-semibold text-ink">
                  {werkKop(s)} in {c.name}
                </span>
                <span className="block text-xs text-neutralx-500">{s.rolesShort}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/bijbaan/${c.slug}`} className="block rounded-xl border border-hair bg-white px-4 py-3 text-sm hover:border-brand-500">
              <span className="font-semibold text-ink">Bijbaan in {c.name}</span>
              <span className="block text-xs text-neutralx-500">vanaf 18 jaar, naast studie of school</span>
            </Link>
          </li>
        </ul>
      </Section>
      <Section tone="soft">
        <SectionHead eyebrow="Veelgestelde vragen" title={p.faqKop} />
        <div className="mt-8 max-w-3xl">
          <FaqList items={p.faq} />
        </div>
        <h2 className="mt-14 font-display text-lg font-bold text-ink">{p.burenKop}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {/* op afstand, dichtstbij eerst (hemelsbreed) */}
          {dichtbij(c, CITIES.length).map((b) => (
            <li key={b.city.slug}>
              <Link href={`/freelance-werk/${b.city.slug}`} className="inline-block rounded-full border border-hairstrong bg-white px-3 py-1 text-sm text-neutralx-700 hover:border-brand-500">
                {buurLabel(b)}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <CtaBand
        title={p.ctaTitel}
        body="Maak gratis een account en reageer op klussen die bij je passen."
        primaryHref="/register?type=freelancer"
        primaryLabel="Gratis account maken"
        secondaryHref="/freelance-werk"
        secondaryLabel="Freelance werk in heel Nederland"
      />
    </>
  );
}
