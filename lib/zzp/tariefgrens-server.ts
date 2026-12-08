import { env } from "@/lib/env";
import { featureEnabled } from "@/lib/flags";
import { isUitzendPartnerTenant } from "@/lib/uitzend/partners";
import { ZEKERFLEX_UITZENDER } from "@/lib/uitzend/model";
import { ZZP_TARIEFGRENS_VLAG, zzpMinimumCents } from "@/lib/zzp/tariefgrens";

// De serverkant van de tariefgrens voor zzp-klussen (lib/zzp/tariefgrens.ts): leest de schakelaar en of het bedrijf een
// uitzendpartner is. featureEnabled gooit nooit; bij een storing geldt de standaard van de schakelaar (aan).

export async function tariefgrensAan(): Promise<boolean> {
  return featureEnabled(ZZP_TARIEFGRENS_VLAG);
}

/**
 * Het minimum uurtarief voor een nieuwe klus van dit bedrijf, voor het formulier. Een uitzendpartner houdt het gewone minimum.
 * Zolang ZekerFlex zelf uitzender zou zijn (lib/uitzend/model.ts) kan een bedrijf per klus kiezen; dan geldt hier het gewone
 * minimum en beslist createShift per klus.
 */
export async function minimumVoorNieuweKlus(tenantId: string | null | undefined, dag: string): Promise<number> {
  const basisCents = env.MIN_SHIFT_RATE_CENTS;
  if (!tenantId || ZEKERFLEX_UITZENDER) return basisCents;
  const [aan, partner] = await Promise.all([tariefgrensAan(), isUitzendPartnerTenant(tenantId).catch(() => false)]);
  return zzpMinimumCents({ aan, viaUitzendbureau: partner, belgisch: false, basisCents, dag });
}
