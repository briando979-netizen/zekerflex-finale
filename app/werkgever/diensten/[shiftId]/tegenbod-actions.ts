"use server";

import { revalidatePath } from "next/cache";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { getEmployerShift } from "@/lib/dashboard/employer-shift";
import { setOfferStatus, wijzigTegenbodTarief } from "@/lib/offers/store";
import { tegenbodMinimumCents, tegenbodTariefGeldig } from "@/lib/offers/bedrijf-tegenbod";
import { MIN_SHIFT_RATE_CENTS } from "@/lib/shifts/create";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { amsterdamDayKey } from "@/lib/time/amsterdam";

// Het bedrijf past het tegenbod van een werker aan of trekt het in. Het bedrijf mag een klus alleen bewerken als die bij
// zijn eigen bedrijf hoort (getEmployerShift). De werker krijgt een melding in zijn eigen taal.

function bedrag(cents: number): string {
  return `€${(cents / 100).toFixed(2).replace(".", ",")}`;
}

export async function wijzigTegenbodAction(
  shiftId: string,
  offerId: string,
  userId: string,
  nieuwTariefCents: number,
): Promise<{ ok: boolean; message: string }> {
  const principal = await requirePrincipal();
  requireRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");
  const s = await getEmployerShift(principal, shiftId);
  if (!s) return { ok: false, message: "Deze klus vind je niet in je bedrijf." };
  const minCents = tegenbodMinimumCents({ basisCents: MIN_SHIFT_RATE_CENTS, viaUitzendbureau: s.viaUitzendbureau, dag: amsterdamDayKey(s.startsAt) });
  if (!tegenbodTariefGeldig(nieuwTariefCents, minCents)) {
    return { ok: false, message: `Het tarief moet tussen ${bedrag(minCents)} en €200,00 per uur liggen.` };
  }
  const rec = await wijzigTegenbodTarief(offerId, nieuwTariefCents);
  if (!rec || rec.shiftId !== shiftId || rec.userId !== userId) return { ok: false, message: "Dit tegenbod staat niet meer open." };

  void sendLocalizedPush([userId], (t, locale) => ({
    title: s.title,
    body: t.tegenbodBedrijfBody(bedrag(nieuwTariefCents)),
    data: { type: "SHIFT", url: `/dashboard/klussen/${shiftId}`, tag: `tegenbod-${offerId}` },
    ttlSeconds: 86_400,
  })).catch(() => undefined);

  revalidatePath(`/werkgever/diensten/${shiftId}`);
  return { ok: true, message: "Het tegenbod is aangepast. De werker krijgt een melding." };
}

export async function intrekTegenbodAction(
  shiftId: string,
  offerId: string,
  userId: string,
): Promise<{ ok: boolean; message: string }> {
  const principal = await requirePrincipal();
  requireRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");
  const s = await getEmployerShift(principal, shiftId);
  if (!s) return { ok: false, message: "Deze klus vind je niet in je bedrijf." };
  const rec = await setOfferStatus(offerId, "withdrawn");
  if (!rec || rec.shiftId !== shiftId || rec.userId !== userId) return { ok: false, message: "Dit tegenbod staat niet meer open." };

  void sendLocalizedPush([userId], (t) => ({
    title: s.title,
    body: t.tegenbodIngetrokkenBody(),
    data: { type: "SHIFT", url: `/dashboard/klussen/${shiftId}`, tag: `tegenbod-${offerId}` },
    ttlSeconds: 86_400,
  })).catch(() => undefined);

  revalidatePath(`/werkgever/diensten/${shiftId}`);
  return { ok: true, message: "Het tegenbod is ingetrokken. De werker krijgt een melding." };
}
