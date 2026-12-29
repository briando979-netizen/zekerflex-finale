import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuitenlandStadView } from "@/components/marketing/BuitenlandLanding";
import { publicOpenShifts } from "@/lib/public-shifts";
import { BUITENLAND_RADIUS_KM, BUITENLAND_STEDEN, buitenlandMetadata, buitenlandStad } from "@/lib/seo-buitenland-stad";

export const revalidate = 900;
export const dynamicParams = false;

// Arbeiten in <Stadt> (29 dec 2026): Grenzgänger aan de Duitse grens. Tekst in lib/seo-buitenland-stad.ts.
export function generateStaticParams() {
  return BUITENLAND_STEDEN.de.map((s) => ({ stad: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ stad: string }> }): Promise<Metadata> {
  const s = buitenlandStad("de", (await params).stad);
  return s ? buitenlandMetadata("de", s) : {};
}

export default async function ArbeitenInStadPage({ params }: { params: Promise<{ stad: string }> }) {
  const s = buitenlandStad("de", (await params).stad);
  if (!s) notFound();
  const shifts = await publicOpenShifts({ near: { lat: s.lat, lng: s.lng, km: BUITENLAND_RADIUS_KM }, take: 12 }).catch(() => []);
  return <BuitenlandStadView taal="de" stad={s} shifts={shifts} />;
}
