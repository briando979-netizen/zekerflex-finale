import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { fixedWindow } from "@/lib/rate-limit";
import { registerFreelancerCompany } from "@/lib/company/registration";
import { kvkLimietVan } from "@/lib/kvk/tegoed";
import { kvkOpgegevenVan, kvkWachtVan, wisKvkWacht, zetKvkWacht } from "@/lib/kvk/tegoed-opslag";
import { kvkVerzoekVan, wisKvkVerzoek } from "@/lib/kvk/verzoek-server";
import { redenVanMislukt, standVanWerkerKvk, type KvkStandWerker } from "@/lib/kvk/verzoek";

// ---------------------------------------------------------------------------
// Het KVK-nummer op Belasting & werkvorm (/dashboard/fiscaal, 4 dec 2026). Tot nu toe bewaarde die pagina het nummer alleen
// in de fiscale gegevens: niemand controleerde het, het kwam niet op het profiel (dat de matching en Beheer → KVK-controle
// lezen) en de werker kon het niet met de hand laten controleren. Nu gaat een nieuw nummer net als in stap 3 van de aanmelding
// (lib/onboarding/verify.ts) meteen op het profiel en naar de KVK-dienst; lukt dat niet, dan toont het scherm dezelfde keuze
// "met de hand" (lib/kvk/verzoek-server.ts). Alleen een nummer dat nog niet op het profiel staat kost een KVK-token.
// ---------------------------------------------------------------------------

const isKvk = (v: string): boolean => /^\d{8}$/.test(v);

/** Hooguit zoveel nieuwe nummers per werker per uur naar de KVK-dienst (het tegoed is klein: 50 per maand). */
const CONTROLES_PER_UUR = 5;

async function opAnderProfiel(userId: string, nummer: string): Promise<boolean> {
  return Boolean(await prisma.freelancerProfile.findFirst({ where: { kvkNumber: nummer, userId: { not: userId } }, select: { id: true } }));
}

/** De stand zoals hij nu is, zonder de KVK-dienst te vragen (de pagina). Een storing geeft null: dan toont het scherm niets extra's. */
export async function kvkStandVanWerker(userId: string, kvkNumber: string | null | undefined): Promise<KvkStandWerker | null> {
  const nummer = (kvkNumber ?? "").replace(/\D/g, "");
  if (!isKvk(nummer)) return null;
  try {
    const [p, verzoek, wacht, opgegeven] = await Promise.all([
      prisma.freelancerProfile.findUnique({ where: { userId }, select: { kvkNumber: true, kvkValid: true, companyRegistrationId: true } }),
      kvkVerzoekVan(userId),
      kvkWachtVan("werker", userId),
      kvkOpgegevenVan("werker", userId),
    ]);
    if (!p) return null;
    return standVanWerkerKvk({
      nummer,
      profielNummer: p.kvkNumber,
      profielGeldig: p.kvkValid,
      heeftInschrijving: Boolean(p.companyRegistrationId),
      opAnderProfiel: p.kvkNumber !== nummer && (await opAnderProfiel(userId, nummer)),
      verzoek,
      inWacht: wacht?.kvkNumber === nummer,
      opgegeven: opgegeven?.kvkNumber ?? null,
    });
  } catch (err) {
    logger.warn("kvk-stand werker lezen mislukt", { error: (err as Error).message });
    return null;
  }
}

/**
 * Na het opslaan op Belasting & werkvorm. Staat het nummer al op het profiel, dan alleen de stand (geen nieuwe controle: de
 * herkansing doet de rest). Een nieuw nummer komt eerst ongecontroleerd op het profiel (de geldigheid hoorde bij het oude), dan
 * naar de KVK-dienst. Hoort het bij een ander account, dan blijft het profiel zoals het was ("dubbel": het nummer is uniek).
 */
export async function controleerKvkVanWerker(userId: string, kvkNumber: string): Promise<KvkStandWerker | null> {
  const nummer = kvkNumber.replace(/\D/g, "");
  if (!isKvk(nummer)) return null;
  const p = await prisma.freelancerProfile.findUnique({ where: { userId }, select: { id: true, kvkNumber: true } });
  if (!p) return null;
  if (p.kvkNumber === nummer) return kvkStandVanWerker(userId, nummer);
  if (await opAnderProfiel(userId, nummer)) return { stand: "mislukt", reden: "dubbel", nummer };

  try {
    await prisma.freelancerProfile.update({
      where: { id: p.id },
      data: { kvkNumber: nummer, kvkValid: false, kvkVerifiedAt: null, companyRegistrationId: null },
    });
  } catch (err) {
    // net door een ander account opgeslagen (unieke kolom)
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return { stand: "mislukt", reden: "dubbel", nummer };
    throw err;
  }
  // een verzoek of wacht voor het vorige nummer is niet meer van toepassing
  const oudVerzoek = await kvkVerzoekVan(userId);
  if (oudVerzoek && oudVerzoek.kvkNumber !== nummer) await wisKvkVerzoek(userId);

  const poort = await fixedWindow(`rl:kvk-fiscaal:${userId}`, CONTROLES_PER_UUR, 3600);
  if (!poort.ok) return { stand: "mislukt", reden: "storing", nummer };
  try {
    const reg = await registerFreelancerCompany({ freelancerProfileId: p.id, kvkNumber: nummer, allowInactive: true });
    await wisKvkWacht("werker", userId);
    if (reg.kvkValid) {
      await wisKvkVerzoek(userId);
      return { stand: "geldig" };
    }
    return { stand: "mislukt", reden: "niet-gevonden", nummer };
  } catch (err) {
    // tegoed op of te veel vragen: in de wacht voor de herkansing (lib/kvk/herkansing.ts), zoals de aanmelding
    const limiet = kvkLimietVan(err);
    if (limiet) await zetKvkWacht("werker", userId, nummer, limiet);
    else logger.warn("kvk-controle fiscaal mislukt", { error: (err as Error).message });
    return { stand: "mislukt", reden: redenVanMislukt({ limiet: limiet?.soort ?? null, code: err instanceof AppError ? err.code : null, fout: true }), nummer };
  }
}
