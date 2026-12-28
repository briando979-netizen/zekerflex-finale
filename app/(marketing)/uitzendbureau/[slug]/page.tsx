import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UitzendBrancheView, UitzendStad } from "@/components/marketing/UitzendbureauLanding";
import { publicOpenShifts } from "@/lib/public-shifts";
import { shiftCategory } from "@/lib/shifts/category";
import { CITIES, RADIUS_KM, cityBySlug } from "@/lib/seo-cities";
import { UITZEND_BRANCHES, uitzendBrancheBySlug, uitzendBrancheMetadata, uitzendStadMetadata } from "@/lib/seo-uitzendbureau";

export const revalidate = 900;
export const dynamicParams = false;

// "Uitzendbureau <stad>" en "<branche> uitzendbureau" (28 dec 2026): één segment voor beide, zoals /freelance-werk/[stad].
// De slugs botsen niet (tests/seo-uitzendbureau.test.ts). /uitzendbureau zelf stuurt door naar /starten-als-uitzendkracht.
export function generateStaticParams() {
  return [...CITIES.map((c) => ({ slug: c.slug })), ...UITZEND_BRANCHES.map((b) => ({ slug: b.slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const c = cityBySlug(slug);
  if (c) return uitzendStadMetadata(c);
  const b = uitzendBrancheBySlug(slug);
  return b ? uitzendBrancheMetadata(b) : {};
}

export default async function UitzendbureauPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const branche = uitzendBrancheBySlug(slug);
  if (branche) {
    const alle = await publicOpenShifts().catch(() => []);
    const shifts = alle.filter((s) => shiftCategory(s.title, s.skill).key === branche.sector).slice(0, 12);
    return <UitzendBrancheView branche={branche} shifts={shifts} />;
  }
  const c = cityBySlug(slug);
  if (!c) notFound();
  const shifts = await publicOpenShifts({ near: { lat: c.lat, lng: c.lng, km: RADIUS_KM }, take: 12 }).catch(() => []);
  return <UitzendStad city={c} shifts={shifts} />;
}
