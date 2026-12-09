import { prisma } from "@/lib/prisma";
import type { Principal } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { getEmployerRelations } from "@/lib/employer/relations";
import { isInvitedToPoolOnlyShift } from "@/lib/pools/store";
import { myOfferForShift } from "@/lib/offers/store";
import { klusToegang } from "@/lib/admin/eigen-test-zicht";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { pushWhen } from "@/lib/i18n/worker-push";
import { runAfter } from "@/lib/run-after";
import {
  OPEN_KLUS_STATUSSEN,
  UITNODIGINGEN_URL,
  kiezerStand,
  klusBeschikbaar,
  type KiezerKlus,
  type Uitnodiging,
} from "@/lib/uitnodigingen/kern";
import { maakUitnodiging, trekUitnodigingIn, uitnodigingenBijKlus, uitnodigingenVanWerkerBij } from "@/lib/uitnodigingen/store";

// ---------------------------------------------------------------------------
// De kant van het bedrijf bij een persoonlijke uitnodiging (9 dec 2026, app/api/werkgever/uitnodigingen). Wie mag wie
// uitnodigen:
//   - de klus hoort bij een bedrijf (en vestiging) van de ingelogde gebruiker: dezelfde controle als de spoedoproep
//     (app/api/werkgever/spoed): resolveEmployerScope + een klus binnen die tenants en vestigingen; anders 404, nooit 403;
//   - de werker is bij dat bedrijf bekend: een favoriet (lib/employer/relations.ts, de lijst "Mijn werkers" op
//     /werkgever/favorieten), "bewaard voor later" (/werkgever/bewaard, 9 dec 2026) of lid van een van zijn groepen
//     (lib/pools/store.ts), en niet geblokkeerd; anders 422;
//   - de klus is open, nog niet begonnen en heeft een vrije plek; een klus alleen voor een groep alleen voor de leden ervan.
// Het bedrijf krijgt niets over de werker terug dat het in zijn lijst niet al ziet: alleen de status van de uitnodiging.
// ---------------------------------------------------------------------------

const KLUS_SELECT = {
  id: true,
  title: true,
  status: true,
  startsAt: true,
  endsAt: true,
  positions: true,
  visibility: true,
  branch: { select: { tenantId: true, tenant: { select: { name: true } } } },
  _count: { select: { assignments: { where: { cancelledAt: null } } } },
} as const;

export interface BedrijfsKlus {
  id: string;
  titel: string;
  status: string;
  startsAt: Date;
  endsAt: Date;
  positions: number;
  bezet: number;
  /** POOL_ONLY: alleen de leden van de uitgenodigde groep(en) kunnen erop reageren (lib/matching/apply.ts) */
  alleenGroep: boolean;
  tenantId: string;
  bedrijf: string;
}

type KlusRij = {
  id: string;
  title: string;
  status: string;
  startsAt: Date;
  endsAt: Date;
  positions: number;
  visibility: string;
  branch: { tenantId: string; tenant: { name: string } };
  _count: { assignments: number };
};

function naarKlus(s: KlusRij): BedrijfsKlus {
  return {
    id: s.id,
    titel: s.title,
    status: s.status,
    startsAt: s.startsAt,
    endsAt: s.endsAt,
    positions: s.positions,
    bezet: s._count.assignments,
    alleenGroep: s.visibility === "POOL_ONLY",
    tenantId: s.branch.tenantId,
    bedrijf: s.branch.tenant.name,
  };
}

/** Een fout met een vaste code in details.fout (422), zodat het scherm van het bedrijf hem in zijn eigen taal toont. */
function weiger(fout: string, tekst: string): AppError {
  return AppError.validation(tekst, { fout });
}

/** De klus, alleen als hij bij een bedrijf en vestiging van deze gebruiker hoort; anders 404 (geen 403: CrowdSec). */
export async function klusVanBedrijf(p: Principal, shiftId: string): Promise<BedrijfsKlus> {
  const scope = await resolveEmployerScope(p);
  if (!scope.tenantIds.length) throw AppError.notFound("Deze klus bestaat niet.");
  const s = await prisma.shift.findFirst({
    where: { id: shiftId, branch: { tenantId: { in: scope.tenantIds }, ...(scope.branchIds ? { id: { in: scope.branchIds } } : {}) } },
    select: KLUS_SELECT,
  });
  if (!s) throw AppError.notFound("Deze klus bestaat niet.");
  return naarKlus(s);
}

/** De werker hoort bij de werkers die dit bedrijf al kent (favoriet, bewaard of lid van een groep) en is niet geblokkeerd; anders 422. */
async function eisBekendeWerker(tenantId: string, werkerUserId: string): Promise<{ profielId: string }> {
  const [rel, inGroep, profiel] = await Promise.all([
    getEmployerRelations(tenantId),
    prisma.favoritePoolMember.findFirst({ where: { freelancerUserId: werkerUserId, pool: { tenantId } }, select: { id: true } }),
    prisma.freelancerProfile.findUnique({ where: { userId: werkerUserId }, select: { id: true } }),
  ]);
  const bekend = rel.favorites.some((f) => f.userId === werkerUserId) || rel.bewaard.some((b) => b.userId === werkerUserId) || Boolean(inGroep);
  if (!profiel || !bekend) {
    throw weiger("onbekend", "Je kunt alleen werkers uitnodigen die je al kent: je favorieten, je bewaarde werkers en de leden van je groepen.");
  }
  if (rel.blocked.some((b) => b.userId === werkerUserId)) throw weiger("geblokkeerd", "Deze werker heb je geblokkeerd.");
  return { profielId: profiel.id };
}

/** Alles wat moet kloppen vóór een uitnodiging (naast het dagplafond en de dubbele uitnodiging, lib/uitnodigingen/store.ts). */
async function eisUitnodigbaar(klus: BedrijfsKlus, werkerUserId: string, nu: Date): Promise<void> {
  const { profielId } = await eisBekendeWerker(klus.tenantId, werkerUserId);
  if (!klusBeschikbaar(klus, nu)) throw weiger("klus", "Deze klus is niet meer open voor een uitnodiging: hij is vol, al begonnen of gesloten.");
  // privé-accounts van de eigenaar (lib/admin/eigen-test-regel.ts): een werker die de klus niet mag zien, krijgt er ook geen uitnodiging voor
  if (!(await klusToegang(werkerUserId, klus.tenantId)).zien) throw weiger("klus", "Deze klus is niet open voor deze werker.");
  if (klus.alleenGroep && !(await isInvitedToPoolOnlyShift(klus.id, werkerUserId))) {
    throw weiger("groep", "Deze klus staat alleen open voor je groep, en deze werker zit daar niet in.");
  }
  const [ingepland, reactie] = await Promise.all([
    prisma.shiftAssignment.findFirst({ where: { shiftId: klus.id, freelancerId: profielId, cancelledAt: null }, select: { id: true } }),
    myOfferForShift(werkerUserId, klus.id),
  ]);
  if (ingepland || (reactie && (reactie.status === "pending" || reactie.status === "accepted"))) {
    throw weiger("al-gereageerd", "Deze werker heeft al gereageerd of staat al ingepland.");
  }
}

/** De push aan de werker, in zijn app-taal (lib/i18n/worker-push.ts); hij opent Mijn klussen op het tabblad Uitnodigingen. */
async function stuurUitnodigingPush(klus: BedrijfsKlus, werkerUserId: string): Promise<void> {
  await sendLocalizedPush([werkerUserId], (t, locale) => ({
    title: t.uitnodigingTitle(klus.bedrijf),
    body: t.uitnodigingBody(klus.titel, pushWhen(locale, { startsAt: klus.startsAt, endsAt: klus.endsAt })),
    data: { type: "SHIFT", url: UITNODIGINGEN_URL, tag: `uitnodiging-${klus.id}` },
    ttlSeconds: 86_400,
  }));
}

/** Een werker persoonlijk uitnodigen voor een klus van het eigen bedrijf; de push gaat na het antwoord. */
export async function nodigWerkerUit(p: Principal, shiftId: string, werkerUserId: string, nu = new Date()): Promise<Uitnodiging> {
  const klus = await klusVanBedrijf(p, shiftId);
  await eisUitnodigbaar(klus, werkerUserId, nu);
  const rec = await maakUitnodiging({ shiftId: klus.id, tenantId: klus.tenantId, werkerUserId, doorUserId: p.userId }, nu);
  runAfter(() => stuurUitnodigingPush(klus, werkerUserId));
  return rec;
}

/** Het bedrijf trekt de open uitnodiging van deze werker bij een eigen klus in; null als er geen open uitnodiging is. */
export async function trekUitnodigingVanBedrijfIn(p: Principal, shiftId: string, werkerUserId: string): Promise<Uitnodiging | null> {
  const klus = await klusVanBedrijf(p, shiftId);
  return trekUitnodigingIn(klus.id, werkerUserId);
}

/** De stand bij één eigen klus: per werker alleen de status en het moment (de werker kent het bedrijf al bij id). */
export async function standBijKlus(p: Principal, shiftId: string): Promise<{ werkerUserId: string; status: Uitnodiging["status"]; op: string }[]> {
  const klus = await klusVanBedrijf(p, shiftId);
  return (await uitnodigingenBijKlus(klus.id)).map((u) => ({ werkerUserId: u.werkerUserId, status: u.status, op: u.op }));
}

/**
 * De kiezer "Uitnodigen voor klus" bij een werker in de lijst: de open, nog niet begonnen klussen met een vrije plek van
 * hetzelfde bedrijf als die lijst (tenantIds[0], zoals /werkgever/favorieten) en binnen de eigen vestigingen, met per klus de
 * stand voor deze werker. Een werker die het bedrijf niet kent krijgt een lege lijst (de POST weigert hem toch).
 */
export async function klussenOmUitTeNodigen(p: Principal, werkerUserId: string, nu = new Date()): Promise<KiezerKlus[]> {
  const scope = await resolveEmployerScope(p);
  const tenantId = scope.tenantIds[0];
  if (!tenantId) return [];
  const rijen = await prisma.shift.findMany({
    where: {
      branch: { tenantId, ...(scope.branchIds ? { id: { in: scope.branchIds } } : {}) },
      status: { in: [...OPEN_KLUS_STATUSSEN] },
      startsAt: { gt: nu },
    },
    select: KLUS_SELECT,
    orderBy: { startsAt: "asc" },
    take: 60,
  });
  const klussen = rijen
    .map(naarKlus)
    .filter((k) => klusBeschikbaar(k, nu))
    .slice(0, 30);
  if (!klussen.length) return [];
  const ids = klussen.map((k) => k.id);
  const [uitnodigingen, profiel, groepKlussen] = await Promise.all([
    uitnodigingenVanWerkerBij(ids, werkerUserId),
    prisma.freelancerProfile.findUnique({ where: { userId: werkerUserId }, select: { id: true } }),
    prisma.shiftPoolInvite.findMany({
      where: { shiftId: { in: ids }, pool: { members: { some: { freelancerUserId: werkerUserId } } } },
      select: { shiftId: true },
    }),
  ]);
  const ingepland = profiel
    ? new Set(
        (
          await prisma.shiftAssignment.findMany({
            where: { shiftId: { in: ids }, freelancerId: profiel.id, cancelledAt: null },
            select: { shiftId: true },
          })
        ).map((a) => a.shiftId),
      )
    : new Set<string>();
  const inGroep = new Set(groepKlussen.map((g) => g.shiftId));
  return klussen.map((k) => ({
    id: k.id,
    titel: k.titel,
    startsAt: k.startsAt.toISOString(),
    endsAt: k.endsAt.toISOString(),
    stand: kiezerStand({
      ingepland: ingepland.has(k.id),
      alleenGroepZonderWerker: k.alleenGroep && !inGroep.has(k.id),
      uitnodiging: uitnodigingen.get(k.id)?.status ?? null,
    }),
  }));
}
