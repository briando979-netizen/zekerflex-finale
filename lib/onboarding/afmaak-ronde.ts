import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { heeftHardeBounce } from "@/lib/mail/bounce-opslag";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { isEigenTestAccount } from "@/lib/admin/eigen-test-kern";
import { isTestklus } from "@/lib/shifts/testklus";
import { herinneringVoorbereiden, type HerinneringSoort } from "@/lib/onboarding/reminders";

// ---------------------------------------------------------------------------
// Eenmalig (27 dec 2026, eigenaar: "stuur naar iedereen die nog geen account af heeft, behalve op een klus reageren maakt niet
// uit, een herinnering"). Eén herinnering aan elk account dat nog niet af is, hoe oud ook: dezelfde mail (en push) als de
// dagelijkse herinnering en de knop in Admin → Onboarding (lib/onboarding/reminders.ts). Die noemt per werker precies wat er
// mist, in zijn app-taal; reageren op een klus hoort daar niet bij. Een onbevestigd adres krijgt een nieuwe code, een bedrijf
// het adres of de eerste klus.
// Nooit naar: een geblokkeerd account, beheerders/sales, een testadres of een adres van ZekerFlex zelf, de privé-accounts van
// de eigenaar, een testbedrijf ("Test …"), een adres met een harde bounce, of iemand die de laatste 2 dagen al een herinnering
// kreeg (dan dubbel). Per account één keer in deze ronde (KV "afmaak-ronde:<userId>", in ERASABLE_KV_PREFIXES), pas
// gemarkeerd als de mail echt weg is. Hoogstens 40 per aanroep (onder de mailgrens van TransIP en binnen één verzoek); droog =
// alleen aantallen.
// Een volgende ronde (29 dec 2026, eigenaar: "overal een herinnering sturen om hun profiel af te maken") heeft een eigen naam
// (`ronde`, bv. "r2"): eigen KV-sleutel "afmaak-ronde:<userId>:<ronde>" (wordt met het account gewist), en het onderwerp zegt
// niet nog eens "Laatste herinnering".
// ---------------------------------------------------------------------------

export const AFMAAK_PREFIX = "afmaak-ronde:";
export const MAX_PER_RUN = 40;
const DAG = 24 * 60 * 60 * 1000;
/** Wie de laatste 2 dagen al een herinnering kreeg (dagelijkse taak of de knop), slaan we over. */
export const RECENT_MS = 2 * DAG;

const EIGEN_DOMEINEN = ["zekerflex.com", "zekerflex.nl"];

/** De naam van een volgende ronde: kort, alleen letters, cijfers en een streepje. */
export const RONDE_NAAM = /^[a-z0-9-]{1,20}$/;

/** Puur: de KV-sleutel die onthoudt dat dit account in deze ronde een herinnering kreeg (zonder ronde: die van 27 dec). */
export function afmaakSleutel(userId: string, ronde?: string): string {
  return ronde ? `${AFMAAK_PREFIX}${userId}:${ronde}` : `${AFMAAK_PREFIX}${userId}`;
}

export interface AfmaakTelling {
  accounts: number;
  overgeslagen: number;
  recentGehad: number;
  alGestuurd: number;
  klaar: number;
  teSturen: number;
  werker: number;
  bedrijf: number;
  email: number;
  verstuurd: number;
  nietBereikt: number;
  overgebleven: number;
}

/** Puur: valt dit account buiten de ronde? (de vaste uitzonderingen, vóór we kijken wat er mist) */
export function buitenRonde(u: {
  email: string;
  disabledAt: Date | null;
  rollen: readonly string[];
  /** de bedrijven van het account, met of de eigenaar het in het beheer als eigen test markeerde */
  bedrijven: readonly { naam: string; eigenTest: boolean }[];
}): boolean {
  if (u.disabledAt || isReservedTestAddress(u.email)) return true;
  const domein = u.email.split("@")[1]?.toLowerCase() ?? "";
  if (EIGEN_DOMEINEN.includes(domein)) return true;
  if (u.rollen.length === 0) return true;
  if (u.rollen.some((r) => r === "PLATFORM_ADMIN" || r === "SALES")) return true;
  return u.bedrijven.some((b) => isTestklus({ title: "", bedrijf: b.naam, eigenTest: b.eigenTest }));
}

/** Puur: kreeg dit account kortgeleden al een herinnering? */
export function recentGehad(laatsteAt: string | null, nu: number): boolean {
  if (!laatsteAt) return false;
  const t = Date.parse(laatsteAt);
  return Number.isFinite(t) && nu - t < RECENT_MS;
}

export async function afmaakRonde(opts: { verstuur: boolean; nu?: number; ronde?: string }): Promise<AfmaakTelling> {
  const nu = opts.nu ?? Date.now();
  const ronde = opts.ronde && RONDE_NAAM.test(opts.ronde) ? opts.ronde : undefined;
  const uit: AfmaakTelling = { accounts: 0, overgeslagen: 0, recentGehad: 0, alGestuurd: 0, klaar: 0, teSturen: 0, werker: 0, bedrijf: 0, email: 0, verstuurd: 0, nietBereikt: 0, overgebleven: 0 };
  const rijen = await prisma.user.findMany({
    where: { disabledAt: null },
    select: {
      id: true,
      email: true,
      fullName: true,
      disabledAt: true,
      emailVerifiedAt: true,
      kycStatus: true,
      createdAt: true,
      freelancerProfile: { select: { id: true } },
      memberships: { select: { role: true, tenantId: true, tenant: { select: { name: true } } } },
    },
    orderBy: { createdAt: "asc" },
  });
  uit.accounts = rijen.length;
  const eigenTest = await leesEigenTest();

  const teDoen: { soort: HerinneringSoort; userId: string; stuur: () => Promise<boolean> }[] = [];
  for (const u of rijen) {
    try {
      const rollen = u.memberships.map((m) => m.role as string);
      const bedrijven = u.memberships
        .filter((m) => m.role !== "FREELANCER")
        .map((m) => ({ naam: m.tenant.name, eigenTest: isEigenTestAccount(eigenTest, { tenantIds: [m.tenantId] }) }));
      if (
        buitenRonde({ email: u.email, disabledAt: u.disabledAt, rollen, bedrijven }) ||
        isEigenTestAccount(eigenTest, { userId: u.id, tenantIds: u.memberships.map((m) => m.tenantId) }) ||
        (await heeftHardeBounce(u.email).catch(() => false))
      ) {
        uit.overgeslagen += 1;
        continue;
      }
      if (await kvGet(afmaakSleutel(u.id, ronde))) {
        uit.alGestuurd += 1;
        continue;
      }
      const herinnering = await herinneringVoorbereiden(
        { id: u.id, email: u.email, fullName: u.fullName, emailVerifiedAt: u.emailVerifiedAt, kycStatus: String(u.kycStatus), freelancerProfile: u.freelancerProfile, memberships: u.memberships.map((m) => ({ role: m.role as string, tenantId: m.tenantId })) },
        new Date(nu),
        ronde ? { nietLaatste: true } : {},
      );
      if (!herinnering) {
        uit.klaar += 1;
        continue;
      }
      if (recentGehad(herinnering.laatsteAt, nu)) {
        uit.recentGehad += 1;
        continue;
      }
      teDoen.push({ soort: herinnering.soort, userId: u.id, stuur: herinnering.stuur });
    } catch (err) {
      // één account dat niet op te zoeken is, houdt de ronde niet tegen (geen id of adres in het log)
      logger.warn("afmaak-ronde: account overgeslagen", { error: (err as Error).message });
      uit.overgeslagen += 1;
    }
  }
  uit.teSturen = teDoen.length;
  uit.werker = teDoen.filter((k) => k.soort === "werker").length;
  uit.bedrijf = teDoen.filter((k) => k.soort === "bedrijf").length;
  uit.email = teDoen.filter((k) => k.soort === "email").length;
  if (!opts.verstuur) return uit;

  const dezeRun = teDoen.slice(0, MAX_PER_RUN);
  uit.overgebleven = teDoen.length - dezeRun.length;
  for (const k of dezeRun) {
    try {
      if (await k.stuur()) {
        await kvSet(afmaakSleutel(k.userId, ronde), { at: new Date(nu).toISOString(), soort: k.soort });
        uit.verstuurd += 1;
      } else {
        uit.nietBereikt += 1;
      }
    } catch (err) {
      logger.warn("afmaak-ronde: mail mislukt", { error: (err as Error).message });
      uit.nietBereikt += 1;
    }
  }
  return uit;
}
