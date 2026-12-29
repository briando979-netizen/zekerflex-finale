import { NextResponse } from "next/server";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { featureEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import { passportReference } from "@/lib/passport/seal";
import { isPassportPublic } from "@/lib/passport/share";
import { passportToken } from "@/lib/passport/token";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";
import { SITE } from "@/lib/seo";
import { walletConfig } from "@/lib/wallet/config";
import { maakPkpass } from "@/lib/wallet/pkpass";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KOP = { "Cache-Control": "private, no-store" };

/**
 * GET /api/me/paspoort/wallet: het eigen werkpaspoort als pas voor Apple Wallet. Zonder certificaat of met de
 * vlag 'apple-wallet' uit bestaat de knop niet en antwoordt deze route 404. De QR staat alleen op de pas als
 * delen aan staat.
 */
export async function GET(): Promise<Response> {
  try {
    const p = await requirePrincipal();
    const config = walletConfig();
    if (!config || !(await featureEnabled("apple-wallet"))) throw AppError.notFound("Apple Wallet is nog niet beschikbaar.");
    const profiel = await prisma.freelancerProfile.findUnique({
      where: { userId: p.userId },
      select: { user: { select: { fullName: true } } },
    });
    if (!profiel) throw AppError.validation("Een werkpaspoort is er alleen voor professionals (zzp/flex/uitzend).");
    await enforceRateLimit({ name: "paspoort-wallet", identifier: p.userId, limit: 10, windowSeconds: 600 });
    const paspoortUrl = (await isPassportPublic(p.userId)) ? `${SITE.url}/paspoort/${passportToken(p.userId)}` : null;
    const pas = await maakPkpass({ naam: profiel.user.fullName, referentie: passportReference(p.userId), paspoortUrl }, config).catch(
      (err: unknown) => {
        // alleen de soort fout: de uitvoer van openssl hoort niet in het log
        logger.error("wallet-pas maken mislukt", { soort: err instanceof Error ? err.name : "onbekend" });
        throw AppError.upstream("De pas voor Apple Wallet maken lukte niet. Probeer het later opnieuw.");
      },
    );
    return new Response(Buffer.from(pas), {
      headers: {
        ...KOP,
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": 'attachment; filename="zekerflex-werkpas.pkpass"',
      },
    });
  } catch (err) {
    const { status, body, headers } = toErrorBody(err);
    return NextResponse.json(body, { status, headers: { ...headers, ...KOP } });
  }
}
