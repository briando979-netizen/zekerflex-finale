import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { sendMail } from "@/lib/mail";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { mailTaalVoorWerker } from "@/lib/mail/taal";
import { idHerstelEmail } from "@/lib/mail/werker/id-herstel";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { isEigenTestAccount } from "@/lib/admin/eigen-test-kern";

// ---------------------------------------------------------------------------
// Eenmalig (16 dec 2026, eigenaar: "stuur email naar iedereen en specifiek naar hun"): na het herstel van het lege scherm na
// "Indienen" in de ID-scan krijgen werkers één mail in hun app-taal:
//  - persoonlijk (met excuses): de werkers die vastliepen; hun id's geeft de aanroeper mee (gemeten in de analytics);
//  - algemeen: elke andere werker bij wie de ID-controle nog niet af is (nooit gedaan of verlopen).
// Nooit naar: een ingediende (PENDING), goedgekeurde of (bij de algemene mail) afgewezen controle, een testadres, een geblokkeerd
// account, een onbevestigd adres, beheerders/sales/bedrijven, of de privé-accounts van de eigenaar. Per werker één keer
// (KV "id-herstel-melding:<userId>", in ERASABLE_KV_PREFIXES), pas gemarkeerd als de mail echt weg is. Droog: alleen aantallen.
// ---------------------------------------------------------------------------

export const ID_HERSTEL_PREFIX = "id-herstel-melding:";
export const MAX_PER_RUN = 40;
/** De algemene mail: de ID-controle is nooit gedaan of verlopen. */
export const ZONDER_ID: readonly string[] = ["NOT_STARTED", "EXPIRED"];

export interface IdHerstelTelling {
  werkers: number;
  overgeslagen: number;
  alGemeld: number;
  teMelden: number;
  persoonlijk: number;
  algemeen: number;
  verstuurd: number;
  nietBereikt: number;
  overgebleven: number;
}

/** Puur: krijgt dit account de mail? `persoonlijk`: hij liep vast (dan ook bij een eerder afgewezen controle). */
export function inDoelgroep(
  u: { email: string; disabledAt: Date | null; emailVerifiedAt: Date | null; kycStatus: string; rollen: readonly string[] },
  persoonlijk: boolean,
): boolean {
  if (u.disabledAt || !u.emailVerifiedAt || isReservedTestAddress(u.email)) return false;
  if (u.rollen.length === 0 || !u.rollen.every((r) => r === "FREELANCER")) return false;
  if (u.kycStatus === "VERIFIED" || u.kycStatus === "PENDING") return false;
  return persoonlijk || ZONDER_ID.includes(u.kycStatus);
}

export async function meldIdHerstel(opts: { verstuur: boolean; persoonlijk: readonly string[]; nu?: number }): Promise<IdHerstelTelling> {
  const nu = opts.nu ?? Date.now();
  const vastgelopen = new Set(opts.persoonlijk);
  const uit: IdHerstelTelling = { werkers: 0, overgeslagen: 0, alGemeld: 0, teMelden: 0, persoonlijk: 0, algemeen: 0, verstuurd: 0, nietBereikt: 0, overgebleven: 0 };
  const rijen = await prisma.user.findMany({
    where: { memberships: { some: { role: "FREELANCER" } } },
    select: { id: true, email: true, fullName: true, emailVerifiedAt: true, disabledAt: true, kycStatus: true, memberships: { select: { role: true, tenantId: true } } },
  });
  uit.werkers = rijen.length;
  const eigenTest = await leesEigenTest();

  const teDoen: { id: string; email: string; fullName: string; persoonlijk: boolean }[] = [];
  for (const u of rijen) {
    const persoonlijk = vastgelopen.has(u.id);
    const rollen = u.memberships.map((m) => m.role as string);
    if (!inDoelgroep({ ...u, kycStatus: String(u.kycStatus), rollen }, persoonlijk) || isEigenTestAccount(eigenTest, { userId: u.id, tenantIds: u.memberships.map((m) => m.tenantId) })) {
      uit.overgeslagen += 1;
      continue;
    }
    if (await kvGet(`${ID_HERSTEL_PREFIX}${u.id}`)) {
      uit.alGemeld += 1;
      continue;
    }
    teDoen.push({ id: u.id, email: u.email, fullName: u.fullName, persoonlijk });
  }
  // eerst wie vastliep
  teDoen.sort((a, b) => Number(b.persoonlijk) - Number(a.persoonlijk));
  uit.teMelden = teDoen.length;
  uit.persoonlijk = teDoen.filter((k) => k.persoonlijk).length;
  uit.algemeen = uit.teMelden - uit.persoonlijk;
  if (!opts.verstuur) return uit;

  const dezeRun = teDoen.slice(0, MAX_PER_RUN);
  uit.overgebleven = teDoen.length - dezeRun.length;
  for (const k of dezeRun) {
    try {
      const taal = await mailTaalVoorWerker(k.id);
      const soort = k.persoonlijk ? "persoonlijk" : "algemeen";
      const res = await sendMail({ ...idHerstelEmail(k.fullName, env.APP_BASE_URL, taal, soort), to: k.email });
      if (res.delivered) {
        await kvSet(`${ID_HERSTEL_PREFIX}${k.id}`, { at: new Date(nu).toISOString(), soort });
        uit.verstuurd += 1;
      } else {
        uit.nietBereikt += 1;
      }
    } catch (err) {
      logger.warn("id-herstel-melding mail mislukt", { error: (err as Error).message });
      uit.nietBereikt += 1;
    }
  }
  return uit;
}
