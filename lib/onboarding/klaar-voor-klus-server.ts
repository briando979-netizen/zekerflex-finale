import { prisma } from "@/lib/prisma";
import { getFiscal, invoiceModeFor } from "@/lib/fiscal/store";
import { activeUitzendContract } from "@/lib/agreements/uitzend-contract";
import { werkrechtVoorWerk } from "@/lib/werkrecht/store";
import { kvkWachtVan } from "@/lib/kvk/tegoed-opslag";
import { kvkVerzoekVan } from "@/lib/kvk/verzoek-server";
import { proefklusRuimte } from "@/lib/fiscal/proefklussen";
import { nogVoorEersteKlus, type KlusFeiten, type KlusStuk } from "@/lib/onboarding/klaar-voor-klus";

// De feiten voor "Nog nodig vóór je eerste klus" (lib/onboarding/klaar-voor-klus.ts), met dezelfde bronnen en regels als
// payoutEligibility (lib/fiscal/eligibility.ts) en de ID-eis van reageren (lib/matching/apply.ts).

export async function klusFeiten(userId: string): Promise<KlusFeiten> {
  const [fiscal, profiel, user, werkrecht] = await Promise.all([
    getFiscal(userId),
    prisma.freelancerProfile.findUnique({ where: { userId }, select: { kvkValid: true, vatValid: true, payoutIban: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { kycStatus: true } }),
    werkrechtVoorWerk(userId, "NL").catch(() => ({ ok: true, reden: null })),
  ]);
  const payroll = invoiceModeFor(fiscal) === "payroll";
  const bedrijf = Boolean(profiel?.kvkValid || profiel?.vatValid || fiscal.vatValid || fiscal.korApplies);
  const iban = Boolean(fiscal.iban || profiel?.payoutIban);
  // proefklussen (lib/fiscal/proefklussen.ts), zoals de poort: alleen op het factuurspoor en alleen tellen als er iets
  // ontbreekt. De telling faalt dicht (geen ruimte), dus een storing laat de gewone lijst zien.
  const proefRuimte = !payroll && (!bedrijf || !iban) ? (await proefklusRuimte(userId)).over > 0 : false;
  return {
    soort: fiscal.workerKind ?? null,
    payroll,
    idGoedgekeurd: user?.kycStatus === "VERIFIED",
    bsn: Boolean(fiscal.bsnHash),
    // alleen bij verloning nodig; een storing telt als "getekend" (dan zegt de controle bij reageren het wel)
    contract: payroll ? Boolean(await activeUitzendContract(userId).catch(() => true)) : true,
    bedrijf,
    // de controle wacht op tegoed, of een medewerker doet hem met de hand (de werker vroeg erom in de aanmelding)
    kvkWacht: !payroll && !bedrijf && Boolean((await kvkWachtVan("werker", userId).catch(() => null)) ?? (await kvkVerzoekVan(userId))),
    iban,
    werkrechtOpen: !werkrecht.ok,
    proefRuimte,
  };
}

/** Wat deze werker na de aanmelding nog nodig heeft om te reageren (leeg bij een storing: dan geen lijst). */
export async function nogVoorEersteKlusVan(userId: string): Promise<KlusStuk[]> {
  return nogVoorEersteKlus(await klusFeiten(userId));
}
