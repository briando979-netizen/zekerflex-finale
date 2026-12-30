import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getFiscal } from "@/lib/fiscal/store";
import { getFreelancerDict } from "@/lib/i18n/server";
import { WerkerMeldingBalk } from "@/components/app/WerkerMeldingBalk";

/**
 * Shown across the freelancer dashboard while a changed rekeningnummer is not
 * yet confirmed (payouts are on hold until then — lib/compliance/documents.ts
 * flagIbanChanged). Not on the verification page itself.
 */
export async function IbanHoldBanner({ userId }: { userId: string }) {
  const path = (await headers()).get("x-pathname") ?? "";
  if (path.startsWith("/dashboard/verificatie")) return null;
  const [fp, fiscal] = await Promise.all([
    prisma.freelancerProfile.findUnique({ where: { userId }, select: { payoutIbanPendingVerification: true } }),
    getFiscal(userId).catch(() => null),
  ]);
  if (!fp?.payoutIbanPendingVerification && !fiscal?.ibanPendingVerification) return null;
  const D = (await getFreelancerDict()).detail;
  return <WerkerMeldingBalk icoon="bank" titel={D.ibanHoldTitle} tekst={D.ibanHoldBody} knop={D.ibanHoldCta} href="/dashboard/verificatie" />;
}
