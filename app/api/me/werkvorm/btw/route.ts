import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { toErrorBody, AppError } from "@/lib/errors";
import { checkVies } from "@/lib/integrations/vies";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { recordAudit } from "@/lib/audit";
import { btwBijAnderAccount, btwNaarProfiel } from "@/lib/fiscal/btw-profiel-server";
import { getFiscal, setFiscal } from "@/lib/fiscal/store";
import { wordZzpMetBtw } from "@/lib/fiscal/zzp-met-btw";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Een uitzendkracht op een gewone klus vult zijn btw-nummer in en wordt dan vanzelf zzp'er (30 dec 2026, eigenaar;
// components/app/ReageerBlokSheet.tsx). Alleen een nummer dat VIES goedkeurt verandert iets (lib/fiscal/zzp-met-btw.ts).
// Een afgewezen nummer geeft 422 met een eigen code, nooit 403 (CrowdSec); het scherm toont de tekst in de taal van de werker.

const schema = z.object({ btwNummer: z.string().trim().min(1).max(40) });

const MELDING: Record<string, string> = {
  "btw-vorm": "Dit is geen btw-nummer.",
  "btw-ongeldig": "Dit btw-nummer is niet geldig volgens VIES.",
  "btw-onbereikbaar": "Het btw-nummer kan nu niet worden gecontroleerd. Probeer het zo opnieuw.",
  "btw-dubbel": "Dit btw-nummer is al gekoppeld aan een ander account.",
};

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    const input = schema.parse(
      await request.json().catch(() => {
        throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.").metSleutel("common.verzoek");
      }),
    );

    const uit = await wordZzpMetBtw(principal.userId, input.btwNummer, {
      getFiscal,
      setFiscal,
      checkVies: (n) => checkVies(n),
      btwBijAnderAccount,
      naarProfiel: async (userId, f) => {
        // zoals PUT /api/me/fiscal: de matching en de push lezen de btw-vlag van het profiel; een storing houdt het niet tegen
        await prisma.freelancerProfile.updateMany({ where: { userId }, data: { vatValid: f.vatValid } }).catch((err: unknown) => {
          logger.warn("btw-vlag naar profiel mislukt", { error: (err as Error).message });
        });
        await btwNaarProfiel(userId, f).catch((err: unknown) => {
          logger.warn("btw-nummer en land naar profiel mislukt", { error: (err as Error).message });
        });
      },
    });

    if (!uit.ok) {
      return NextResponse.json({ error: { code: uit.code, message: MELDING[uit.code] ?? "Opslaan lukte niet." } }, { status: 422 });
    }

    if (uit.werdZzp) {
      await recordAudit({
        category: "COMPANY",
        action: "werkvorm.zzp_met_btw",
        actorUserId: principal.userId,
        actorLabel: "user",
        summary: "Uitzendkracht werd zzp'er met een gecontroleerd btw-nummer",
        targetType: "user",
        targetId: principal.userId,
      }).catch(() => undefined);
    }
    return NextResponse.json({ ok: true, werdZzp: uit.werdZzp });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
