import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuitenlandStadView } from "@/components/marketing/BuitenlandLanding";
import { publicOpenShifts } from "@/lib/public-shifts";
import { BUITENLAND_RADIUS_KM, BUITENLAND_STEDEN, buitenlandMetadata, buitenlandStad } from "@/lib/seo-buitenland-stad";

export const revalidate = 900;
export const dynamicParams = false;

// Jobs in <city> for English speakers (29 dec 2026): internationals in Nederland. Tekst in lib/seo-buitenland-stad.ts.
export function generateStaticParams() {
  return BUITENLAND_STEDEN.en.map((s) => ({ stad: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ stad: string }> }): Promise<Metadata> {
  const s = buitenlandStad("en", (await params).stad);
  return s ? buitenlandMetadata("en", s) : {};
}

export default async function JobsInCityPage({ params }: { params: Promise<{ stad: string }> }) {
  const s = buitenlandStad("en", (await params).stad);
  if (!s) notFound();
  const shifts = await publicOpenShifts({ near: { lat: s.lat, lng: s.lng, km: BUITENLAND_RADIUS_KM }, take: 12 }).catch(() => []);
  return <BuitenlandStadView taal="en" stad={s} shifts={shifts} />;
}
