import { prisma } from "@/lib/prisma";
import type { KlantRef } from "@/lib/klantenservice/inbox-server";

// ---------------------------------------------------------------------------
// Het klantpaneel rechts in de inbox en de zoekbalk bovenin: wie is deze klant op ZekerFlex (werker of bedrijf), wat heeft hij
// gedaan (diensten, uren, laatste dienst) en hoe bereik je hem. Alleen wat een medewerker nodig heeft om te helpen: geen
// wachtwoordgegevens, geen BSN, geen bankrekening, geen documenten.
// ---------------------------------------------------------------------------

export interface KlantKaart {
  userId: string;
  naam: string;
  email: string;
  telefoon: string | null;
  rol: "werker" | "bedrijf" | "beheer" | "onbekend";
  bedrijven: { id: string; naam: string; rol: string }[];
  emailBevestigd: boolean;
  kyc: string;
  aangemeldOp: string;
  laatsteLogin: string | null;
  geblokkeerd: boolean;
  /** werker: diensten die hij aannam; bedrijf: diensten die het plaatste */
  diensten: number;
  /** werker: goedgekeurde of betaalde urenstaten; bedrijf: urenstaten bij zijn vestigingen */
  urenstaten: number;
  laatsteDienst: { titel: string; op: string; bedrijf: string } | null;
}

const KYC_TEKST: Record<string, string> = { NOT_STARTED: "Niet gestart", PENDING: "Bezig", VERIFIED: "Geverifieerd", REJECTED: "Afgewezen", EXPIRED: "Verlopen" };

const normaliseerTelefoon = (t: string): string => t.replace(/[^\d+]/g, "").replace(/^00/, "+").replace(/^0/, "+31");

/** Zoekt het account bij een gesprek: op userId, e-mailadres of telefoonnummer. Null als er geen account is. */
export async function klantKaart(ref: KlantRef): Promise<KlantKaart | null> {
  const where = ref.userId
    ? { id: ref.userId }
    : ref.email
      ? { email: ref.email.trim().toLowerCase() }
      : ref.telefoon
        ? { phone: { in: [ref.telefoon, normaliseerTelefoon(ref.telefoon), normaliseerTelefoon(ref.telefoon).replace(/^\+31/, "0")] } }
        : null;
  if (!where) return null;
  const u = await prisma.user.findFirst({
    where,
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      kycStatus: true,
      disabledAt: true,
      lastLoginAt: true,
      emailVerifiedAt: true,
      createdAt: true,
      memberships: { select: { role: true, tenant: { select: { id: true, name: true, type: true } } } },
      freelancerProfile: { select: { id: true } },
    },
  });
  if (!u) return null;
  const beheer = u.memberships.some((m) => m.role === "PLATFORM_ADMIN");
  const bedrijven = u.memberships.filter((m) => m.tenant.type !== "PLATFORM").map((m) => ({ id: m.tenant.id, naam: m.tenant.name, rol: m.role }));
  const werker = !!u.freelancerProfile || u.memberships.some((m) => m.role === "FREELANCER");
  const rol: KlantKaart["rol"] = beheer ? "beheer" : werker ? "werker" : bedrijven.length > 0 ? "bedrijf" : "onbekend";

  let diensten = 0;
  let urenstaten = 0;
  let laatsteDienst: KlantKaart["laatsteDienst"] = null;
  if (werker && u.freelancerProfile) {
    const fid = u.freelancerProfile.id;
    const [d, t, laatste] = await Promise.all([
      prisma.shiftAssignment.count({ where: { freelancerId: fid } }),
      prisma.timesheet.count({ where: { freelancerId: fid, status: { in: ["APPROVED", "PAID"] } } }),
      prisma.shiftAssignment.findFirst({ where: { freelancerId: fid }, orderBy: { acceptedAt: "desc" }, select: { shift: { select: { title: true, startsAt: true, branch: { select: { tenant: { select: { name: true } } } } } } } }),
    ]);
    diensten = d;
    urenstaten = t;
    laatsteDienst = laatste ? { titel: laatste.shift.title, op: laatste.shift.startsAt.toISOString(), bedrijf: laatste.shift.branch.tenant.name } : null;
  } else if (bedrijven.length > 0) {
    const tenantIds = bedrijven.map((b) => b.id);
    const [d, t, laatste] = await Promise.all([
      prisma.shift.count({ where: { branch: { tenantId: { in: tenantIds } } } }),
      prisma.timesheet.count({ where: { branch: { tenantId: { in: tenantIds } } } }),
      prisma.shift.findFirst({ where: { branch: { tenantId: { in: tenantIds } } }, orderBy: { startsAt: "desc" }, select: { title: true, startsAt: true, branch: { select: { tenant: { select: { name: true } } } } } }),
    ]);
    diensten = d;
    urenstaten = t;
    laatsteDienst = laatste ? { titel: laatste.title, op: laatste.startsAt.toISOString(), bedrijf: laatste.branch.tenant.name } : null;
  }

  return {
    userId: u.id,
    naam: u.fullName,
    email: u.email,
    telefoon: u.phone,
    rol,
    bedrijven,
    emailBevestigd: !!u.emailVerifiedAt,
    kyc: KYC_TEKST[u.kycStatus] ?? u.kycStatus,
    aangemeldOp: u.createdAt.toISOString(),
    laatsteLogin: u.lastLoginAt?.toISOString() ?? null,
    geblokkeerd: !!u.disabledAt,
    diensten,
    urenstaten,
    laatsteDienst,
  };
}

export interface ZoekTreffer {
  soort: "gebruiker" | "bedrijf";
  id: string;
  naam: string;
  sub: string;
  userId?: string | undefined;
}

/** De zoekbalk bovenin: gebruikers op naam of e-mailadres, bedrijven op naam of KvK-nummer. Hooguit 8 + 8 treffers. */
export async function zoekAccounts(raw: string): Promise<ZoekTreffer[]> {
  const q = raw.trim().slice(0, 80);
  if (q.length < 2) return [];
  const [users, tenants] = await Promise.all([
    prisma.user.findMany({
      where: { OR: [{ email: { contains: q, mode: "insensitive" } }, { fullName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] },
      select: { id: true, fullName: true, email: true },
      orderBy: { lastLoginAt: "desc" },
      take: 8,
    }),
    prisma.tenant.findMany({
      where: { type: { not: "PLATFORM" }, OR: [{ name: { contains: q, mode: "insensitive" } }, { kvkNumber: { contains: q } }] },
      select: { id: true, name: true, kvkNumber: true, memberships: { select: { userId: true }, take: 1, orderBy: { user: { lastLoginAt: "desc" } } } },
      take: 8,
    }),
  ]);
  return [
    ...users.map((u) => ({ soort: "gebruiker" as const, id: u.id, naam: u.fullName, sub: u.email, userId: u.id })),
    ...tenants.map((t) => ({ soort: "bedrijf" as const, id: t.id, naam: t.name, sub: t.kvkNumber ? `KvK ${t.kvkNumber}` : "Bedrijf", userId: t.memberships[0]?.userId })),
  ];
}
