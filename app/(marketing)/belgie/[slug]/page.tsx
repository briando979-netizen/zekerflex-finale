import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BelgieOnderwerpView, BelgieStad } from "@/components/marketing/BuitenlandLanding";
import { isBelgischeKlus } from "@/lib/belgie/klus-kern";
import { publicOpenShifts } from "@/lib/public-shifts";
import {
  BELGIE_ONDERWERPEN,
  BELGIE_RADIUS_KM,
  BELGISCHE_STEDEN,
  belgieOnderwerp,
  belgieOnderwerpMetadata,
  belgieStadMetadata,
  belgischeStad,
} from "@/lib/seo-belgie";

export const revalidate = 900;
export const dynamicParams = false;

// /belgie/<stad> (twaalf Vlaamse steden) en /belgie/jobstudent-zoeken, /belgie/flexi-jobber-zoeken (29 dec 2026): één segment
// voor beide, zoals /uitzendbureau/[slug]. /belgie/voorwaarden is een eigen, vaste pagina. Alleen klussen met een Belgische
// werklocatie (rond Antwerpen ligt Nederland binnen de straal).
export function generateStaticParams() {
  return [...BELGISCHE_STEDEN.map((s) => ({ slug: s.slug })), ...BELGIE_ONDERWERPEN.map((o) => ({ slug: o.slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const s = belgischeStad(slug);
  if (s) return belgieStadMetadata(s);
  const o = belgieOnderwerp(slug);
  return o ? belgieOnderwerpMetadata(o) : {};
}

export default async function BelgieSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const o = belgieOnderwerp(slug);
  if (o) {
    const alle = await publicOpenShifts().catch(() => []);
    return <BelgieOnderwerpView o={o} shifts={alle.filter((x) => isBelgischeKlus(x.postalCode)).slice(0, 12)} />;
  }
  const s = belgischeStad(slug);
  if (!s) notFound();
  const dichtbij = await publicOpenShifts({ near: { lat: s.lat, lng: s.lng, km: BELGIE_RADIUS_KM }, take: 24 }).catch(() => []);
  return <BelgieStad stad={s} shifts={dichtbij.filter((x) => isBelgischeKlus(x.postalCode)).slice(0, 12)} />;
}
