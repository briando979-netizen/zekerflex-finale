"use server";

import { revalidatePath } from "next/cache";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { bewaarRegels, kenBonToe, leesRegels } from "@/lib/rewards/cadeaubon";

// De knoppen van Beheer → Klantenservice → Beloningen. Alleen platformbeheerders; elke wijziging staat in het auditspoor.

async function beheerder(): Promise<string> {
  const p = await requirePrincipal();
  requireRole(p, "PLATFORM_ADMIN");
  return p.userId;
}

const getal = (fd: FormData, naam: string): number => Number(String(fd.get(naam) ?? "").replace(",", "."));

export async function bewaarRegelsAction(fd: FormData): Promise<void> {
  const door = await beheerder();
  const regels = await bewaarRegels(
    leesRegels({
      aan: fd.get("aan") === "on",
      minUren: getal(fd, "minUren"),
      minScore: getal(fd, "minScore"),
      minBeoordelingen: getal(fd, "minBeoordelingen"),
      bedragCents: Math.round(getal(fd, "bedragEuro") * 100),
      winkel: String(fd.get("winkel") ?? ""),
    }),
  );
  await recordAudit({
    category: "ADMIN",
    action: "cadeaubon.regels",
    actorUserId: door,
    actorLabel: "user",
    summary: `Cadeaubonregeling ${regels.aan ? "aan" : "uit"}: ${regels.minUren} uur, score ${regels.minScore}, € ${(regels.bedragCents / 100).toFixed(2)}`,
    targetType: "instelling",
    targetId: "cadeaubon",
  }).catch(() => undefined);
  revalidatePath("/admin/beloningen");
}

export interface BonState {
  ok: boolean;
  message: string;
}

export async function kenBonToeAction(_prev: BonState, fd: FormData): Promise<BonState> {
  try {
    const door = await beheerder();
    const userId = String(fd.get("userId") ?? "").slice(0, 64);
    const kwartaal = String(fd.get("kwartaal") ?? "").slice(0, 10);
    const uit = await kenBonToe({ userId, kwartaal, code: String(fd.get("code") ?? ""), door });
    if (!uit.ok) return { ok: false, message: uit.reden };
    // de code zelf hoort niet in het auditspoor
    await recordAudit({ category: "ADMIN", action: "cadeaubon.toegekend", actorUserId: door, actorLabel: "user", summary: `Cadeaubon ${kwartaal} toegekend (€ ${(uit.bon.bedragCents / 100).toFixed(2)}, ${uit.bon.winkel})`, targetType: "user", targetId: userId }).catch(() => undefined);
    revalidatePath("/admin/beloningen");
    return { ok: true, message: "Toegekend. De werker heeft de code in zijn chat met ZekerFlex Support." };
  } catch {
    return { ok: false, message: "Dat is niet gelukt. Probeer het opnieuw." };
  }
}
