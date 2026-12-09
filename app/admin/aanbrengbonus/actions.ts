"use server";

import { revalidatePath } from "next/cache";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { beheerHandeling, type BeheerActie } from "@/lib/rewards/aanbrengbonus-server";

// De knoppen van Beheer → Klantenservice → Aanbrengbonus (lib/rewards/aanbrengbonus-server.ts). Alleen platformbeheerders;
// elke handeling staat met datum en wie in het auditspoor. ZekerFlex verplaatst hier geen geld: "markeer als uitbetaald" zet
// de beheerder pas nadat hij het bedrag zelf heeft overgemaakt.

export interface AanbrengActieState {
  ok: boolean;
  message: string;
}

const ACTIES: readonly BeheerActie[] = ["uitbetaald", "goedkeuren", "afwijzen"];
const KLAAR: Record<BeheerActie, string> = {
  uitbetaald: "Gemarkeerd als uitbetaald.",
  goedkeuren: "Toegekend. De werker krijgt een bericht.",
  afwijzen: "Afgewezen. Deze aanbreng telt niet mee.",
};

export async function aanbrengActie(_prev: AanbrengActieState, fd: FormData): Promise<AanbrengActieState> {
  try {
    const p = await requirePrincipal();
    requireRole(p, "PLATFORM_ADMIN");
    const tenantId = String(fd.get("tenantId") ?? "").slice(0, 64);
    const actie = String(fd.get("actie") ?? "") as BeheerActie;
    if (!tenantId || !ACTIES.includes(actie)) return { ok: false, message: "Onbekende handeling." };
    const uit = await beheerHandeling(tenantId, actie, { userId: p.userId, naam: p.fullName || p.email });
    if (!uit.ok) return { ok: false, message: "Dat kon niet: de stand is intussen veranderd. Vernieuw de pagina." };
    revalidatePath("/admin/aanbrengbonus");
    return { ok: true, message: KLAAR[actie] };
  } catch {
    return { ok: false, message: "Dat is niet gelukt. Probeer het opnieuw." };
  }
}
