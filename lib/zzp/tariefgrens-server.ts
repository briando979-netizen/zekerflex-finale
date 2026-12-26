import { env } from "@/lib/env";
import { featureEnabled } from "@/lib/flags";
import { isUitzendPartnerTenant } from "@/lib/uitzend/partners";
import { ZEKERFLEX_UITZENDER } from "@/lib/uitzend/model";
import { ZZP_SECTORMINIMUM_VLAG, ZZP_TARIEFGRENS_VLAG, sectorMinima, zzpOndergrens } from "@/lib/zzp/tariefgrens";
import type { ShiftCategoryKey } from "@/lib/shifts/category";

// De serverkant van de tariefgrens voor zzp-klussen (lib/zzp/tariefgrens.ts): leest de schakelaar en of het bedrijf een
// uitzendpartner is. featureEnabled gooit nooit; bij een storing geldt de standaard van de schakelaar (aan).

export async function tariefgrensAan(): Promise<boolean> {
  return featureEnabled(ZZP_TARIEFGRENS_VLAG);
}

/** Staat het minimum per sector aan (lib/zzp/tariefgrens.ts, 10 dec 2026)? Het werkt alleen als de tariefgrens uit staat. */
export async function sectorMinimumAan(): Promise<boolean> {
  return featureEnabled(ZZP_SECTORMINIMUM_VLAG);
}

/**
 * De minima per sector voor het klusformulier van dit bedrijf, of null als ze niet gelden (uitzendpartner, tariefgrens aan,
 * schakelaar uit). Het formulier kiest de sector uit de titel; createShift controleert het nog eens.
 */
export async function sectorMinimaVoor(tenantId: string | null | undefined, dag: string): Promise<Record<ShiftCategoryKey, number> | null> {
  if (!tenantId || ZEKERFLEX_UITZENDER) return null;
  const [grens, sector, partner] = await Promise.all([tariefgrensAan(), sectorMinimumAan(), isUitzendPartnerTenant(tenantId).catch(() => false)]);
  if (grens || !sector || partner) return null;
  return sectorMinima(dag);
}

/**
 * Welk tariefadvies het klusformulier van dit bedrijf toont (26 dec 2026), of null als er geen advies hoort: een uitzendpartner
 * (dan is het uurbedrag loon van het bureau) of een harde tariefgrens die al alles regelt. `werknemer`: het advies "een
 * werknemer kost hier ongeveer ..." (alleen als het minimum per sector uit staat; staat het aan, dan blokkeert het formulier al).
 */
export async function tariefAdviesVoor(tenantId: string | null | undefined): Promise<{ werknemer: boolean } | null> {
  if (!tenantId || ZEKERFLEX_UITZENDER) return null;
  const [grens, sector, partner] = await Promise.all([tariefgrensAan(), sectorMinimumAan(), isUitzendPartnerTenant(tenantId).catch(() => true)]);
  if (grens || partner) return null;
  return { werknemer: !sector };
}

/**
 * Het minimum uurtarief voor een nieuwe klus van dit bedrijf, voor het formulier, met de soort (de melding over de tariefgrens
 * hoort alleen bij "grens"). Een uitzendpartner: het wettelijk minimumloon (26 dec 2026). Zolang ZekerFlex zelf uitzender zou
 * zijn (lib/uitzend/model.ts) kan een bedrijf per klus kiezen; dan geldt hier de gewone ondergrens en beslist createShift per klus.
 */
export async function minimumVoorNieuweKlus(tenantId: string | null | undefined, dag: string): Promise<{ cents: number; soort: "grens" | "sector" | "minimumloon" | "basis" }> {
  const basisCents = env.MIN_SHIFT_RATE_CENTS;
  if (!tenantId || ZEKERFLEX_UITZENDER) return { cents: basisCents, soort: "basis" };
  const [aan, partner] = await Promise.all([tariefgrensAan(), isUitzendPartnerTenant(tenantId).catch(() => false)]);
  return zzpOndergrens({ aan, viaUitzendbureau: partner, belgisch: false, basisCents, dag });
}
