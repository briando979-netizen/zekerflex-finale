import { prisma } from "@/lib/prisma";
import type { Principal } from "@/lib/auth";
import { kvGetMany } from "@/lib/storage/kv";
import { verborgenBedrijvenVoor } from "@/lib/admin/eigen-test-zicht";
import { onboardingKlaarVoorReageren } from "@/lib/onboarding/werker-poort-server";
import { lijstVoorBedrijf, mijnReacties, openVacatures, reactiesVan } from "@/lib/vacatures/opslag";
import {
  bedrijfReactie,
  magReageren,
  teFactureren,
  type BedrijfVacature,
  type ReageerFeiten,
  type Vacature,
  type WerkerReactie,
  type WerkerVacature,
} from "@/lib/vacatures/regels";

// ---------------------------------------------------------------------------
// Wat de schermen en de API van vacatures krijgen (lib/vacatures/regels.ts heeft de regels, opslag.ts de gegevens): het
// overzicht voor een bedrijf met zijn reacties en wat er te factureren is, en het overzicht voor een werker met per vacature of
// hij mag reageren, en zo niet waarom.
// ---------------------------------------------------------------------------

/** Een bedrijf met meer vacatures ziet de nieuwste zoveel: elke vacature leest zijn reacties apart. */
const MAX_VACATURES_BEDRIJF = 50;
/** Zoveel eerdere reacties laat een werker zien. */
const MAX_EIGEN_REACTIES = 30;

/** De rollen waarmee iemand een bedrijf beheert (dezelfde als in lib/dashboard/employer.ts). */
const BEHEER_ROLLEN = ["HQ_ADMIN", "LOCAL_MANAGER", "DISPUTE_MANAGER"];

/** De vacatures van dit bedrijf met hun reacties, de nieuwste eerst, en wat er per vacature te factureren is. */
export async function bedrijfOverzicht(tenantId: string): Promise<BedrijfVacature[]> {
  const lijst = (await lijstVoorBedrijf(tenantId)).slice(0, MAX_VACATURES_BEDRIJF);
  return Promise.all(
    lijst.map(async (vacature) => {
      const reacties = await reactiesVan(vacature.id);
      return { vacature, reacties: reacties.map(bedrijfReactie), teFactureren: teFactureren(reacties) };
    }),
  );
}

/**
 * De feiten over een werker voor de regels. Dezelfde bronnen als bij reageren op een klus (lib/matching/apply.ts):
 *  - compleet profiel: de onboarding van de werker is af, onboardingKlaarVoorReageren (lib/onboarding/werker-poort-server.ts),
 *    dezelfde poort als eisOnboardingVoorReageren in applyToShift;
 *  - ID goedgekeurd: User.kycStatus === "VERIFIED" (apply.ts, "Je kunt pas diensten aannemen als je identiteit is geverifieerd");
 *  - geblokkeerd: FreelancerProfile.isBlacklisted (apply.ts).
 * Niet gebruikt: isMatchEligibleWorker (KVK of btw, of een uitzendcontract): dat gaat over het mogen aannemen van een klus en zou
 * precies de mensen buitensluiten die een vaste baan zoeken.
 */
export async function werkerFeiten(p: Pick<Principal, "userId" | "grants">): Promise<Omit<ReageerFeiten, "alGereageerd">> {
  const profiel = await prisma.freelancerProfile.findUnique({
    where: { userId: p.userId },
    select: { isBlacklisted: true, user: { select: { kycStatus: true } } },
  });
  return {
    userId: p.userId,
    eigenTenantIds: p.grants.filter((g) => BEHEER_ROLLEN.includes(g.role)).map((g) => g.organizationId),
    profielCompleet: profiel !== null && (await onboardingKlaarVoorReageren(p.userId)),
    idGoedgekeurd: profiel?.user.kycStatus === "VERIFIED",
    geblokkeerd: profiel?.isBlacklisted ?? false,
  };
}

async function bedrijfsnamen(tenantIds: string[]): Promise<Map<string, string>> {
  if (tenantIds.length === 0) return new Map();
  const rijen = await prisma.tenant.findMany({ where: { id: { in: tenantIds } }, select: { id: true, name: true } });
  return new Map(rijen.map((r) => [r.id, r.name]));
}

/** Een open vacature voor deze werker, met of hij mag reageren en zo niet waarom. */
export function werkerVacature(v: Vacature, bedrijf: string, feiten: Omit<ReageerFeiten, "alGereageerd">, gereageerd: boolean): WerkerVacature {
  const besluit = magReageren(v, { ...feiten, alGereageerd: gereageerd });
  return {
    id: v.id,
    titel: v.titel,
    omschrijving: v.omschrijving,
    bedrijf,
    plaats: v.plaats,
    soort: v.soort,
    ...(v.urenPerWeek !== undefined ? { urenPerWeek: v.urenPerWeek } : {}),
    ...(v.loonTekst !== undefined ? { loonTekst: v.loonTekst } : {}),
    at: v.at,
    gereageerd,
    reden: besluit.ok ? null : besluit.reden,
  };
}

/**
 * Wat een werker ziet: de open vacatures (niet die van een eigen-testbedrijf als hij geen eigen test is, lib/admin/eigen-test-regel.ts)
 * en zijn eerdere reacties, ook op vacatures die inmiddels dicht zijn.
 */
export async function werkerOverzicht(p: Pick<Principal, "userId" | "grants">): Promise<{ vacatures: WerkerVacature[]; reacties: WerkerReactie[] }> {
  const [open, feiten, verborgen, mijn] = await Promise.all([
    openVacatures(),
    werkerFeiten(p),
    verborgenBedrijvenVoor(p.userId).catch(() => [] as string[]),
    mijnReacties(p.userId),
  ]);
  const gereageerd = new Set(mijn.map((r) => r.vacatureId));
  const zichtbaar = open.filter((v) => !verborgen.includes(v.tenantId));
  const eigen = mijn.slice(0, MAX_EIGEN_REACTIES);
  const eigenVacatures = await kvGetMany<Vacature>(eigen.map((r) => `vacature:${r.vacatureId}`));
  const namen = await bedrijfsnamen([...new Set([...zichtbaar.map((v) => v.tenantId), ...[...eigenVacatures.values()].map((v) => v.tenantId)])]);
  const bedrijfVan = (tenantId: string) => namen.get(tenantId) ?? "";
  return {
    vacatures: zichtbaar.map((v) => werkerVacature(v, bedrijfVan(v.tenantId), feiten, gereageerd.has(v.id))),
    reacties: eigen.flatMap((r): WerkerReactie[] => {
      const v = eigenVacatures.get(`vacature:${r.vacatureId}`);
      return v ? [{ vacatureId: v.id, titel: v.titel, bedrijf: bedrijfVan(v.tenantId), at: r.at, open: v.status === "open" }] : [];
    }),
  };
}
