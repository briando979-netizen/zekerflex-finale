import { env } from "@/lib/env";
import { featureEnabled } from "@/lib/flags";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { sectorMinimumAan, tariefgrensAan } from "@/lib/zzp/tariefgrens-server";
import { AANBRENGBONUS_VLAG } from "@/lib/rewards/aanbrengbonus";
import { EERSTE_MAAND_GRATIS_VLAG } from "@/lib/billing/partnerdeal-vrij";
import type { FreelanceStand, MinimumStand } from "@/lib/seo-freelance";

// De schakelaars achter de freelancepagina's (lib/seo-freelance.ts en lib/seo-freelancer-inhuren.ts), op de server.
// featureEnabled gooit nooit; bij een storing geldt de standaard. Staat de tariefgrens aan (ook de standaard tijdens een
// build zonder KV), dan noemen de pagina's geen minimum: anders zou daar de grens staan, en die noemen we niet.

export async function minimumStand(nu: Date = new Date()): Promise<MinimumStand> {
  const [grens, sector] = await Promise.all([tariefgrensAan().catch(() => true), sectorMinimumAan().catch(() => false)]);
  if (grens) return { soort: "onbekend" };
  // zonder minimum per sector noemen we geen bedrag (26 dec 2026): het bedrijf kiest het tarief zelf, en env MIN_SHIFT_RATE_CENTS
  // is alleen nog een ondergrens tegen typfouten (lib/shifts/uurtarief.ts); "minimaal € 10" zou een minimum beloven dat er niet is
  if (!sector) return { soort: "onbekend" };
  return { soort: "sector", dag: amsterdamDayKey(nu), basisCents: env.MIN_SHIFT_RATE_CENTS };
}

/** Voor de werkerkant: het minimum en de aanbrengbonus. */
export async function freelanceStand(): Promise<FreelanceStand> {
  const [minimum, bonus] = await Promise.all([minimumStand(), featureEnabled(AANBRENGBONUS_VLAG).catch(() => false)]);
  return { minimum, bonus };
}

/** Voor de bedrijvenkant: het minimum en de gratis eerste maand (dezelfde schakelaar als /klus-plaatsen). */
export async function inhurenStand(): Promise<{ minimum: MinimumStand; gratisMaand: boolean }> {
  const [minimum, gratisMaand] = await Promise.all([minimumStand(), featureEnabled(EERSTE_MAAND_GRATIS_VLAG).catch(() => false)]);
  return { minimum, gratisMaand };
}
