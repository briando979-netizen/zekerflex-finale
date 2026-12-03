import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { runAfter } from "@/lib/run-after";
import { kvDelete, kvGet, kvListEntries, kvSet } from "@/lib/storage/kv";
import { platformAdminIds } from "@/lib/messaging/contacts";
import { sendUserPush } from "@/lib/notifications/push";
import { normaliseerKvkNummer } from "@/lib/kvk/handmatig";
import { KVK_VERZOEK_PREFIX, VERZOEK_LABEL, isNieuwVerzoek, verzoekReden, type KvkVerzoek } from "@/lib/kvk/verzoek";

// ---------------------------------------------------------------------------
// Het verzoek van een werker om zijn KVK-nummer met de hand te controleren: opslaan, de beheerders een push sturen en het weer
// wissen zodra de controle geslaagd is (automatisch of met de hand). De regels staan puur in lib/kvk/verzoek.ts.
// Een storing hier houdt de aanmelding nooit tegen: lezen en wissen vangen hun fouten zelf af.
// ---------------------------------------------------------------------------

const sleutel = (userId: string) => `${KVK_VERZOEK_PREFIX}${userId}`;

export async function kvkVerzoekVan(userId: string): Promise<KvkVerzoek | null> {
  try {
    return await kvGet<KvkVerzoek>(sleutel(userId));
  } catch {
    return null;
  }
}

export async function wisKvkVerzoek(userId: string): Promise<void> {
  try {
    await kvDelete(sleutel(userId));
  } catch {
    // het verzoek is een extra; de controle zelf is al afgehandeld
  }
}

/** Alle open verzoeken (userId uit de sleutel). */
export async function alleKvkVerzoeken(limiet = 500): Promise<{ userId: string; verzoek: KvkVerzoek }[]> {
  let rijen: { key: string; value: KvkVerzoek }[] = [];
  try {
    rijen = await kvListEntries<KvkVerzoek>(KVK_VERZOEK_PREFIX, limiet);
  } catch {
    return [];
  }
  return rijen.flatMap((r) => {
    const userId = r.key.slice(KVK_VERZOEK_PREFIX.length);
    return userId && r.value?.kvkNumber ? [{ userId, verzoek: r.value }] : [];
  });
}

/** Push aan alle beheerders, in het Nederlands, zonder het nummer: alleen wie en waarom. */
async function meldBeheerders(userId: string, v: KvkVerzoek): Promise<void> {
  try {
    const [admins, user] = await Promise.all([platformAdminIds(), prisma.user.findUnique({ where: { id: userId }, select: { fullName: true } })]);
    const ontvangers = admins.filter((id) => id !== userId);
    if (ontvangers.length === 0) return;
    await sendUserPush(ontvangers, {
      title: "KVK met de hand controleren",
      body: `${user?.fullName?.trim() || "Een werker"}: ${VERZOEK_LABEL[v.reden].toLowerCase()}.`,
      data: { type: "ADMIN", url: "/admin/kvk-controle", tag: `kvk-verzoek-${userId}` },
      ttlSeconds: 24 * 3600,
    });
  } catch (err) {
    logger.warn("kvk-verzoek push failed", { userId, error: (err as Error).message });
  }
}

/**
 * De werker vraagt om een controle met de hand. Het nummer moet het nummer zijn dat hij net opsloeg (op zijn profiel), of een
 * nummer dat al op een ander profiel staat ("dubbel": dat kon niet op zijn profiel). Staat zijn KVK al goed, dan is er niets te doen.
 */
export async function vraagKvkHandmatig(i: { userId: string; kvkNumber: unknown; reden: unknown; nu?: Date }): Promise<{ verzoek: KvkVerzoek | null; alGeldig: boolean }> {
  const nu = i.nu ?? new Date();
  const kvkNumber = normaliseerKvkNummer(i.kvkNumber);
  if (!kvkNumber) throw AppError.validation("Vul een KVK-nummer van 8 cijfers in.");
  const fp = await prisma.freelancerProfile.findUnique({ where: { userId: i.userId }, select: { kvkNumber: true, kvkValid: true } });
  if (!fp) throw AppError.validation("Sla eerst je gegevens op met de knop Verder.");
  if (fp.kvkValid && fp.kvkNumber === kvkNumber) return { verzoek: null, alGeldig: true };

  const opEigenProfiel = fp.kvkNumber === kvkNumber;
  const ander = opEigenProfiel
    ? null
    : await prisma.freelancerProfile.findFirst({ where: { kvkNumber, userId: { not: i.userId } }, select: { id: true } });
  const reden = verzoekReden({ opEigenProfiel, opAnderProfiel: Boolean(ander), gevraagd: i.reden });
  if (!reden) throw AppError.validation("Sla dit KVK-nummer eerst op met de knop Verder.");

  const oud = await kvkVerzoekVan(i.userId);
  const verzoek: KvkVerzoek = { kvkNumber, reden, op: oud?.kvkNumber === kvkNumber ? oud.op : nu.toISOString() };
  await kvSet(sleutel(i.userId), verzoek);
  logger.info("kvk-verzoek opgeslagen", { userId: i.userId, reden });
  if (isNieuwVerzoek(oud, kvkNumber)) runAfter(() => meldBeheerders(i.userId, verzoek));
  return { verzoek, alGeldig: false };
}
