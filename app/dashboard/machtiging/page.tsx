import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePrincipal } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFreelancerDict } from "@/lib/i18n/server";
import { getFiscal, invoiceModeFor } from "@/lib/fiscal/store";
import { leesMachtigingStand } from "@/lib/machtiging/store";
import { machtigingStand } from "@/lib/machtiging/kern";
import { MachtigingKaart } from "@/components/app/MachtigingKaart";
import { PageHeader } from "@/components/app/ui";

export const dynamic = "force-dynamic";

// "Machtiging" in de werkersapp (16 dec 2026, voorwaarden art. 4), onder Account: de machtiging die ZekerFlex geeft om na
// goedkeuring van de uren de factuur op naam van de werker te maken. De werker ziet de stand, kan de machtiging intrekken
// (dan neemt hij geen nieuwe klussen meer aan, lib/machtiging/poort.ts) en hem opnieuw geven. In de taal van de werker.
// Een uitzendkracht factureert niet zelf (loonadministratie): die heeft deze pagina niet.
export default async function MachtigingPage() {
  const principal = await requirePrincipal();
  const [ft, fiscal, aangemeld] = await Promise.all([
    getFreelancerDict(),
    getFiscal(principal.userId).catch(() => null),
    prisma.user.findUnique({ where: { id: principal.userId }, select: { createdAt: true } }).catch(() => null),
  ]);
  if (fiscal && invoiceModeFor(fiscal) === "payroll") redirect("/dashboard/account");
  const t = ft.machtiging;
  // een storing in de KV: de machtiging telt als actief (zo ook de poort, lib/machtiging/poort.ts)
  const stand = await leesMachtigingStand(principal.userId, aangemeld?.createdAt).catch(() => machtigingStand(null, aangemeld?.createdAt));

  return (
    <>
      <div className="mb-5">
        <Link href="/dashboard/account" className="text-sm font-medium text-neutralx-500 hover:text-brand-600">
          ← {ft.nav.account}
        </Link>
      </div>
      <PageHeader title={t.titel} />
      <MachtigingKaart initieel={stand} texts={t} />
    </>
  );
}
