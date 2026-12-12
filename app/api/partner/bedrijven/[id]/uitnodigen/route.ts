import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { withAuth } from "@/lib/auth/handlers";
import { getLocale } from "@/lib/i18n/server";
import { isSalesPartner } from "@/lib/sales-partners/store";
import { verstuurUitnodiging } from "@/lib/sales-partners/uitnodiging-server";
import { PARTNER_TEKSTEN, partnerTaal } from "@/lib/sales-partners/teksten";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/partner/bedrijven/<id>/uitnodigen: de sales partner mailt het geregistreerde bedrijf de account-uitnodiging
// (lib/sales-partners/uitnodiging-server.ts). Alleen voor sales partners (anders 404, geen 403: CrowdSec). Antwoord: de
// bijgewerkte registratie.
export const POST = withAuth<{ id: string }>(async (_request, { principal, params }) => {
  const tx = PARTNER_TEKSTEN[partnerTaal(await getLocale())];
  if (!(await isSalesPartner(principal.userId))) throw AppError.notFound(tx.fout.geenPartner);
  const { id } = params;
  const bedrijf = await verstuurUitnodiging({ userId: principal.userId, naam: principal.fullName }, id);
  return NextResponse.json({ bedrijf });
});
