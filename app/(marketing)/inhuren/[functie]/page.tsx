import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InhuurFunctieView } from "@/components/marketing/InhurenLanding";
import { INHUUR_FUNCTIES, inhuurBySlug, inhuurMetadata } from "@/lib/seo-inhuren";

export const dynamicParams = false;

// "<functie> inhuren" (28 dec 2026): de bedrijvenkant van /werken-als/<functie>, tekst in lib/seo-inhuren.ts.
export function generateStaticParams() {
  return INHUUR_FUNCTIES.map((i) => ({ functie: i.functie }));
}

export async function generateMetadata({ params }: { params: Promise<{ functie: string }> }): Promise<Metadata> {
  const i = inhuurBySlug((await params).functie);
  return i ? inhuurMetadata(i) : {};
}

export default async function Page({ params }: { params: Promise<{ functie: string }> }) {
  const i = inhuurBySlug((await params).functie);
  if (!i) notFound();
  return <InhuurFunctieView inhuur={i} />;
}
