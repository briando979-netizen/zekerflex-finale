"use server";

import { revalidatePath } from "next/cache";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { analyseerZaak } from "@/lib/zaken/analyse";
import { heropenZaak, sluitZaak } from "@/lib/zaken/haken";
import { getZaak, werkZaakBij } from "@/lib/zaken/store";

// De knoppen van Beheer → Klantenservice → Zaken. Alleen platformbeheerders. Een zaak van een geschil volgt het geschil
// zelf (Beheer → Disputen): daar sluit of heropen je hem niet met de hand.

async function beheerder(): Promise<string> {
  const p = await requirePrincipal();
  requireRole(p, "PLATFORM_ADMIN");
  return p.userId;
}

function ververs(id: string): void {
  revalidatePath("/admin/zaken");
  revalidatePath(`/admin/zaken/${id}`);
  revalidatePath("/admin/zaken/kwaliteit");
}

const idUit = (fd: FormData): string => String(fd.get("id") ?? "").slice(0, 64);

async function leg(actie: string, door: string, id: string, nummer: string): Promise<void> {
  await recordAudit({ category: "ADMIN", action: `zaak.${actie}`, actorUserId: door, actorLabel: "user", summary: `Zaak ${nummer}: ${actie}`, targetType: "zaak", targetId: id }).catch(() => undefined);
}

export async function sluitZaakAction(fd: FormData): Promise<void> {
  const door = await beheerder();
  const zaak = await getZaak(idUit(fd));
  if (!zaak || zaak.bron === "geschil") return;
  await sluitZaak(zaak.id, door);
  await leg("opgelost", door, zaak.id, zaak.nummer);
  ververs(zaak.id);
}

export async function heropenZaakAction(fd: FormData): Promise<void> {
  const door = await beheerder();
  const zaak = await getZaak(idUit(fd));
  if (!zaak || zaak.bron === "geschil") return;
  await heropenZaak(zaak.id);
  await leg("heropend", door, zaak.id, zaak.nummer);
  ververs(zaak.id);
}

/** Een open zaak naar "bij ZekerFlex": er moet iemand met meer bevoegdheid naar kijken. Sluit daarna niet vanzelf. */
export async function escaleerZaakAction(fd: FormData): Promise<void> {
  const door = await beheerder();
  const zaak = await getZaak(idUit(fd));
  if (!zaak || zaak.bron === "geschil" || zaak.status !== "open") return;
  await werkZaakBij(zaak.id, { status: "geescaleerd" });
  await leg("geescaleerd", door, zaak.id, zaak.nummer);
  ververs(zaak.id);
}

export async function analyseerZaakAction(fd: FormData): Promise<void> {
  await beheerder();
  const id = idUit(fd);
  await analyseerZaak(id);
  ververs(id);
}

export async function notitieZaakAction(fd: FormData): Promise<void> {
  await beheerder();
  const id = idUit(fd);
  const notitie = String(fd.get("notitie") ?? "").trim().slice(0, 1000);
  await werkZaakBij(id, { notitie: notitie || undefined });
  ververs(id);
}
