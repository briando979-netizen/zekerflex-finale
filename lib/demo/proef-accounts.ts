import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setComp } from "@/lib/billing/comp";
import { setTenantApproval } from "@/lib/company/verified";
import { zetEigenTest } from "@/lib/admin/eigen-test";
import { setFiscal } from "@/lib/fiscal/store";
import { trekSessiesIn } from "@/lib/auth/sessie-intrekken";
import { voegDashboardToe } from "@/lib/werkgever/werkruimte-server";
import { recordAudit } from "@/lib/audit";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { PROEF_SOORTEN, proefEmail, type ProefSoort } from "@/lib/demo/proef-soorten";

// ---------------------------------------------------------------------------
// Proefaccounts voor de eigenaar zelf (29 nov 2026: "een inlog van elke dashboardtype waarmee ik alles kan doen, volledig
// geverifieerd"). Eén werker en één bedrijf per dashboard (personeel, rijschool, horeca, website, webshop), los van het
// demo-voorbeeldaccount dat prospects zien (lib/demo/seed-account.ts), zodat wat de eigenaar uitprobeert nooit bij een
// prospect verschijnt.
// - Volledig geverifieerd: e-mail bevestigd, ID gecontroleerd (kycStatus VERIFIED), elk bedrijf goedgekeurd (tenant-approved).
// - Eigen test (lib/admin/eigen-test-kern.ts): klussen van deze bedrijven bereiken geen echte werkers en de proefwerker krijgt
//   geen klussen van echte bedrijven; ze tellen nergens mee (ook .test: isTestAccount).
// - Kosteloos (lib/billing/comp.ts): er wordt nooit iets gefactureerd.
// - Bewust niet via registerAccount: die telt een aanmelding in de trechter, en zes nep-aanmeldingen zouden de cijfers van de
//   eigenaar vertekenen.
// Het wachtwoord staat nooit in de broncode (de repo is openbaar): willekeurig, alleen in KV, alleen het beheer ziet het.
// Idempotent: opnieuw klaarzetten maakt niets dubbel.
// ---------------------------------------------------------------------------

const WACHTWOORD_SLEUTEL = "proef:wachtwoord";
const PLATFORM_TENANT_ID = "org_platform";
const VOORBEELD_IBAN = "NL91ABNA0417164300";

const BEDRIJFSNAAM: Record<Exclude<ProefSoort, "werker">, string> = {
  personeel: "Proef Personeel (eigen test)",
  rijschool: "Proef Rijschool (eigen test)",
  horeca: "Proef Horeca (eigen test)",
  website: "Proef Website (eigen test)",
  webshop: "Proef Webshop (eigen test)",
};

// een vestiging om klussen op te plaatsen; website en webshop hebben er geen nodig
const MET_VESTIGING = new Set<ProefSoort>(["personeel", "rijschool", "horeca"]);

function nieuwWachtwoord(): string {
  const tekens = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // zonder I/O/0/1 tegen verwarring
  const b = randomBytes(10);
  let s = "";
  for (let i = 0; i < 10; i++) s += tekens[(b[i] ?? 0) % tekens.length];
  return `Proef-${s.slice(0, 5)}-${s.slice(5)}`;
}

/** Het proefwachtwoord uit KV, of null als de proefaccounts nog niet klaarstaan. Alleen voor het beheerscherm. */
export async function proefWachtwoordTonen(): Promise<string | null> {
  const v = await kvGet<string>(WACHTWOORD_SLEUTEL);
  return typeof v === "string" && v.length > 0 ? v : null;
}

/** Welke proefaccounts er al zijn (op e-mailadres). */
export async function proefAccountStatus(): Promise<Record<ProefSoort, boolean>> {
  const gevonden = await prisma.user.findMany({ where: { email: { in: PROEF_SOORTEN.map(proefEmail) } }, select: { email: true } });
  const set = new Set(gevonden.map((u) => u.email));
  return Object.fromEntries(PROEF_SOORTEN.map((s) => [s, set.has(proefEmail(s))])) as Record<ProefSoort, boolean>;
}

/** De gebruiker op dit adres, of maak hem aan (bedrijf: met eigen tenant en HQ_ADMIN). Geeft userId en tenantId. */
async function zorgVoorAccount(soort: ProefSoort, hash: string): Promise<{ userId: string; tenantId: string | null }> {
  const email = proefEmail(soort);
  const bestaand = await prisma.user.findUnique({ where: { email }, select: { id: true, memberships: { select: { tenantId: true, role: true } } } });
  if (bestaand) {
    const tenantId = soort === "werker" ? null : (bestaand.memberships.find((m) => m.role === "HQ_ADMIN")?.tenantId ?? null);
    return { userId: bestaand.id, tenantId };
  }
  if (soort === "werker") {
    const u = await prisma.user.create({
      data: { email, fullName: "Proef Werker", passwordHash: hash, memberships: { create: { tenantId: PLATFORM_TENANT_ID, role: "FREELANCER" } } },
      select: { id: true },
    });
    return { userId: u.id, tenantId: null };
  }
  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({ data: { name: BEDRIJFSNAAM[soort], type: "ENTERPRISE_HQ", country: "NL" }, select: { id: true } });
    const u = await tx.user.create({
      data: { email, fullName: "Proef Beheerder", passwordHash: hash, memberships: { create: { tenantId: tenant.id, role: "HQ_ADMIN" } } },
      select: { id: true },
    });
    return { userId: u.id, tenantId: tenant.id };
  });
}

/** Zet alle zes proefaccounts klaar (of werkt ze bij). Geeft het wachtwoord terug. */
export async function zetProefAccountsKlaar(door: { userId: string; name: string }): Promise<string> {
  const bestaand = await proefWachtwoordTonen();
  const wachtwoord = bestaand ?? nieuwWachtwoord();
  if (!bestaand) await kvSet(WACHTWOORD_SLEUTEL, wachtwoord);
  const hash = await bcrypt.hash(wachtwoord, 10);
  const nu = new Date();

  for (const soort of PROEF_SOORTEN) {
    const { userId, tenantId } = await zorgVoorAccount(soort, hash);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hash, emailVerifiedAt: nu, kycStatus: "VERIFIED", disabledAt: null },
    });
    await zetEigenTest("user", userId, true, { userId: door.userId });

    if (soort === "werker") {
      await prisma.freelancerProfile.upsert({
        where: { userId },
        create: {
          id: "proef_fp_werker",
          userId,
          kvkNumber: "99000101",
          kvkValid: true,
          kvkVerifiedAt: nu,
          homeLatitude: 52.0907,
          homeLongitude: 5.1214,
          homePostalCode: "3511 AB",
          payoutIban: VOORBEELD_IBAN,
        },
        update: { kvkValid: true, isBlacklisted: false },
      });
      await setFiscal(userId, { workerKind: "zzp" }).catch(() => undefined);
      continue;
    }

    if (!tenantId) throw new Error(`Proefaccount ${soort} heeft geen bedrijf.`);
    await voegDashboardToe(tenantId, soort);
    await setTenantApproval(tenantId, true, door.userId);
    await zetEigenTest("tenant", tenantId, true, { userId: door.userId });
    await setComp({ userId, email: proefEmail(soort), tenantIds: [tenantId], on: true, reason: "proefaccount eigenaar", by: door });
    if (MET_VESTIGING.has(soort)) {
      await prisma.branch.upsert({
        where: { id: `proef_loc_${soort}` },
        create: {
          id: `proef_loc_${soort}`,
          tenantId,
          name: "Utrecht Centrum",
          addressLine: "Oudegracht 1",
          postalCode: "3511 AB",
          city: "Utrecht",
          latitude: 52.0907,
          longitude: 5.1214,
          geofenceRadiusMeters: 150,
        },
        update: {},
      });
    }
  }

  await recordAudit({
    category: "ADMIN",
    action: "proef-accounts.klaar",
    actorUserId: door.userId,
    actorLabel: "user",
    summary: "Proefaccounts per dashboard klaargezet (eigen test, kosteloos)",
    targetType: "user",
    targetId: door.userId,
  });
  return wachtwoord;
}

/** Een nieuw wachtwoord voor alle proefaccounts (als het oude is rondgegaan); open sessies vervallen. Null als er geen zijn. */
export async function proefWachtwoordVernieuwen(): Promise<string | null> {
  const users = await prisma.user.findMany({ where: { email: { in: PROEF_SOORTEN.map(proefEmail) } }, select: { id: true } });
  if (users.length === 0) return null;
  const w = nieuwWachtwoord();
  await kvSet(WACHTWOORD_SLEUTEL, w);
  await prisma.user.updateMany({ where: { id: { in: users.map((u) => u.id) } }, data: { passwordHash: await bcrypt.hash(w, 10) } });
  await Promise.all(users.map((u) => trekSessiesIn(u.id).catch(() => undefined)));
  return w;
}
