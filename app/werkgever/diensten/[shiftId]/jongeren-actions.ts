"use server";

import { revalidatePath } from "next/cache";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { recordAudit } from "@/lib/audit";
import { featureEnabled } from "@/lib/flags";
import { getDict } from "@/lib/i18n/server";
import { fmt, nl as nlDict } from "@/lib/i18n/dictionaries";
import { isUitzendPartnerTenant } from "@/lib/uitzend/partners";
import { JONGEREN_VLAG } from "@/lib/jongeren/vlag";
import { zetJongerenKlus } from "@/lib/jongeren/klus";
import { jongerenDieNietPassen } from "@/lib/jongeren/poort";
import { toetsDienst, type GeschiktVanaf } from "@/lib/jongeren/regels";

// ---------------------------------------------------------------------------
// De actie van het paneel "Geschikt voor jongeren" op de kluspagina (components/werkgever/JongerenKlusPaneel.tsx, 7 dec
// 2026). Het bedrijf kiest vanaf welke leeftijd de klus geschikt is en verklaart dat het werk daarbij past; wie dat deed
// en wanneer staat in de KV (lib/jongeren/klus.ts) en in het auditspoor. Alleen bij een klus in loondienst, en alleen als
// de tijden van de klus voor die leeftijd kunnen (lib/jongeren/regels.ts): een nachtdienst wordt nooit "vanaf 13".
// ---------------------------------------------------------------------------

export interface JongerenActieUitslag {
  ok: boolean;
  message: string;
  vanaf?: GeschiktVanaf;
}

const KLASSE = { 13: "13-14", 15: "15", 16: "16-17" } as const;

export async function zetJongerenKlusAction(shiftId: string, keuze: string, verklaard: boolean, zondagVerklaard = false): Promise<JongerenActieUitslag> {
  const j = (await getDict().catch(() => nlDict)).jongeren;
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");
    if (!(await featureEnabled(JONGEREN_VLAG).catch(() => false))) return { ok: false, message: j.nietGevonden };
    const scope = await resolveEmployerScope(principal);
    const scopeWhere = scope.branchIds ? { id: { in: scope.branchIds } } : { tenantId: { in: scope.tenantIds } };
    const shift = await prisma.shift.findFirst({
      where: { AND: [{ id: shiftId }, { branch: scopeWhere }] },
      select: { id: true, startsAt: true, endsAt: true, breakMinutes: true, viaUitzendbureau: true, branch: { select: { tenantId: true } } },
    });
    if (!shift) return { ok: false, message: j.nietGevonden };

    const vanaf: GeschiktVanaf = keuze === "13" ? 13 : keuze === "15" ? 15 : keuze === "16" ? 16 : null;
    // zondagswerk kan alleen voor 16 en 17 jaar, met de extra verklaring uit het paneel
    const zondag = vanaf === 16 && verklaard && zondagVerklaard === true;
    if (vanaf !== null) {
      if (!shift.viaUitzendbureau && !(await isUitzendPartnerTenant(shift.branch.tenantId))) return { ok: false, message: j.alleenLoondienst };
      if (!verklaard) return { ok: false, message: j.vinkEerst };
      // kunnen de tijden van deze klus voor de jongste leeftijd waarvoor hij open gaat?
      const weigering = toetsDienst(KLASSE[vanaf], { start: shift.startsAt, eind: shift.endsAt, pauzeMinuten: shift.breakMinutes }, [], vanaf, zondag);
      if (weigering) return { ok: false, message: fmt(j.tijdenPassenNiet, { reden: weigering.tekst }) };
    }
    // staat er al een jongere op die bij de nieuwe keuze niet meer past, dan kan de keuze niet omhoog
    if (await jongerenDieNietPassen(shift.id, { startsAt: shift.startsAt, endsAt: shift.endsAt, breakMinutes: shift.breakMinutes }, vanaf, zondag)) {
      return { ok: false, message: j.alIngepland };
    }
    await zetJongerenKlus(shift.id, vanaf, principal.userId, zondag);
    await recordAudit({
      category: "SECURITY",
      action: "jongeren.klus.geschikt",
      summary: vanaf === null ? "Klus weer alleen voor 18 jaar en ouder" : `Klus geschikt verklaard voor jongeren vanaf ${vanaf} jaar`,
      actorUserId: principal.userId,
      targetType: "shift",
      targetId: shift.id,
      metadata: { vanaf, zondag },
    }).catch(() => undefined);
    revalidatePath(`/werkgever/diensten/${shift.id}`);
    return { ok: true, message: j.bewaard, vanaf };
  } catch {
    return { ok: false, message: j.mislukt };
  }
}
