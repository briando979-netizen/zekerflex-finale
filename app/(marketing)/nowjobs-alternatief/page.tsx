import type { Metadata } from "next";
import { AlternatiefPagina } from "@/components/marketing/AlternatiefPagina";
import { alternatiefPagina } from "@/lib/marketing/alternatief";
import { EERSTE_MAAND_GRATIS_VLAG } from "@/lib/billing/partnerdeal-vrij";
import { featureEnabled } from "@/lib/flags";
import { canonical } from "@/lib/seo";

// /nowjobs-alternatief (29 dec 2026): de vergelijking met Nowjobs voor bedrijven die zoeken op "nowjobs alternatief". De tekst en de
// regels voor vergelijkende reclame staan in lib/marketing/alternatief.ts.
const inhoud = alternatiefPagina("nowjobs", { gratisMaand: false });

export const metadata: Metadata = {
  title: inhoud.titel,
  description: inhoud.beschrijving,
  keywords: inhoud.zoektermen,
  ...canonical(inhoud.pad, { title: inhoud.titel, description: inhoud.beschrijving }),
};

// De vlag eerste-maand-gratis komt bij elk bezoek uit de database (geen bouwtijd-stand zonder database), zoals op /klus-plaatsen.
export const dynamic = "force-dynamic";

export default async function NowjobsAlternatiefPage() {
  // de gratis eerste maand staat er alleen als de vlag aan staat (zoals op /klus-plaatsen); zonder de vlag de gewone prijs
  const gratisMaand = await featureEnabled(EERSTE_MAAND_GRATIS_VLAG).catch(() => false);
  return <AlternatiefPagina p={alternatiefPagina("nowjobs", { gratisMaand })} />;
}
