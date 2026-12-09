import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { recordAudit } from "@/lib/audit";
import { env } from "@/lib/env";
import { featureEnabled } from "@/lib/flags";
import { kvFindByField, kvGet, kvListEntries, kvSetIfAbsent, kvVervangAlsVeld } from "@/lib/storage/kv";
import { codeFor, userForCode } from "@/lib/rewards/referral";
import { leesKoppeling } from "@/lib/introducties/kv";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { isEigenTestBedrijf } from "@/lib/admin/eigen-test-regel";
import { isEigenTestKlus } from "@/lib/admin/eigen-test-kern";
import { isTestklus } from "@/lib/shifts/testklus";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import {
  AANBRENG_PAGINA,
  AANBRENGBONUS_CENTEN,
  AANBRENGBONUS_VLAG,
  NIEUW_BINNEN_MS,
  TIP_PAD,
  UITBETAAL_DAGEN,
  bedragTekst,
  besluit,
  beoordeelAanbreng,
  normaliseerCode,
  telUren,
  voornaam,
  werkerWeergave,
  type AanbrengFeiten,
  type AanbrengPersoon,
  type AanbrengReden,
  type AanbrengStatus,
  type Beoordeling,
  type UrenRegel,
  type UrenTelling,
  type WerkerWeergave,
} from "@/lib/rewards/aanbrengbonus";

// ---------------------------------------------------------------------------
// De aanbrengbonus op de server (de regels staan puur in lib/rewards/aanbrengbonus.ts). Alles in de KV, geen migratie:
//   aanbreng-bedrijf:<tenantId>        → AanbrengClaim: welke werker het bedrijf aanbracht. kvSetIfAbsent: de eerste werker
//                                         telt en daarna verandert het niet meer.
//   aanbreng:<userId>:<tenantId>       → AanbrengRecord: het verloop per bedrijf (aangemeld → verdiend → uitbetaald, of
//                                         beoordelen / afgewezen). Hoort bij de werker: in de inzage en weg bij wissen
//                                         (lib/privacy/user-kv.ts). Elke wijziging is een compare-and-swap op `status`
//                                         (kvVervangAlsVeld): twee goedkeuringen tegelijk verdienen de bonus maar één keer.
// ZekerFlex verplaatst hier geen geld: "uitbetaald" zet de beheerder met de hand (Beheer → Aanbrengbonus) nadat hij het
// bedrag zelf heeft overgemaakt. Rekeningnummers worden alleen vergeleken, nooit gelogd of bewaard.
// ---------------------------------------------------------------------------

export interface AanbrengClaim {
  userId: string;
  code: string;
  at: string;
}

export interface AanbrengRecord {
  /** de werker die het bedrijf aanbracht */
  userId: string;
  tenantId: string;
  /** de naam van het bedrijf bij het aanmelden */
  bedrijf: string;
  code: string;
  aangemeldOp: string;
  status: AanbrengStatus;
  /** waarom het niet vanzelf telt (Beheer); leeg als alles klopt */
  redenen: AanbrengReden[];
  /** de laatste telling van de goedgekeurde uren die meetellen */
  minuten: number;
  getelOp?: string | undefined;
  verdiendOp?: string | undefined;
  /** het bedrag op het moment van verdienen (de regeling kan later veranderen) */
  centen?: number | undefined;
  beoordeeldOp?: string | undefined;
  beoordeeldDoor?: string | undefined;
  uitbetaaldOp?: string | undefined;
  uitbetaaldDoor?: string | undefined;
  uitbetaaldDoorNaam?: string | undefined;
}

export const claimSleutel = (tenantId: string): string => `aanbreng-bedrijf:${tenantId}`;
export const recordSleutel = (userId: string, tenantId: string): string => `aanbreng:${userId}:${tenantId}`;

const vlagAan = () => featureEnabled(AANBRENGBONUS_VLAG);

/** De persoonlijke link van een werker (hergebruikt de code van het oude doorverwijzen, lib/rewards/referral.ts). */
export async function aanbrengLink(userId: string): Promise<string | null> {
  try {
    const code = await codeFor(userId);
    return `${env.APP_BASE_URL.replace(/\/$/, "")}${TIP_PAD}${code}`;
  } catch (err) {
    logger.warn("aanbrengbonus: link niet gemaakt", { error: (err as Error).message });
    return null;
  }
}

/** De werker achter een code: alleen een bestaand, actief werkersaccount. Met de voornaam (meer ziet een bedrijf niet). */
export async function werkerVoorCode(code: string | null | undefined): Promise<{ userId: string; voornaam: string | null; code: string } | null> {
  const c = normaliseerCode(code);
  if (!c) return null;
  try {
    const userId = await userForCode(c);
    if (!userId) return null;
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { fullName: true, disabledAt: true, freelancerProfile: { select: { id: true } } } });
    if (!u || u.disabledAt || !u.freelancerProfile) return null;
    return { userId, voornaam: voornaam(u.fullName), code: c };
  } catch {
    return null;
  }
}

/** Een persoon zoals de regels hem willen (het rekeningnummer blijft in het geheugen, alleen om te vergelijken). */
function persoon(u: { id: string; email: string; phone: string | null; fullName: string; freelancerProfile: { payoutIban: string | null } | null }): AanbrengPersoon {
  return { userId: u.id, email: u.email, telefoon: u.phone, naam: u.fullName, iban: u.freelancerProfile?.payoutIban ?? null };
}

const PERSOON_SELECT = { id: true, email: true, phone: true, fullName: true, freelancerProfile: { select: { payoutIban: true } } } as const;

/** Haalt alles op wat de misbruikregels nodig hebben. Een opzoeking die faalt maakt het een geval voor een mens. */
async function verzamelFeiten(werkerId: string, tenantId: string, nieuw: boolean): Promise<{ feiten: AanbrengFeiten; bedrijf: string } | null> {
  const [werker, leden, tenant] = await Promise.all([
    prisma.user.findUnique({ where: { id: werkerId }, select: { ...PERSOON_SELECT, disabledAt: true, memberships: { select: { role: true } } } }),
    prisma.membership.findMany({ where: { tenantId }, select: { user: { select: PERSOON_SELECT } }, take: 200 }),
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true, createdAt: true } }),
  ]);
  if (!werker || !tenant) return null;
  let controleMislukt = false;
  const eigenTest = await leesEigenTest().catch(() => {
    controleMislukt = true;
    return null;
  });
  const koppeling = await leesKoppeling(tenantId).catch(() => {
    controleMislukt = true;
    return null;
  });
  const ledenIds = leden.map((l) => l.user.id);
  // hetzelfde bedrijf met een nieuw account? Een ouder bedrijf met precies dezelfde naam laat een mens kijken
  let naamBestaatAl = false;
  try {
    naamBestaatAl =
      (await prisma.tenant.count({ where: { id: { not: tenantId }, name: { equals: tenant.name.trim(), mode: "insensitive" }, createdAt: { lt: tenant.createdAt } } })) > 0;
  } catch {
    controleMislukt = true;
  }
  let zelfdeToestel = false;
  try {
    const toestellen = await prisma.deviceFingerprint.findMany({ where: { userId: { in: [werkerId, ...ledenIds] } }, select: { userId: true, hardwareHash: true }, take: 500 });
    const vanWerker = new Set(toestellen.filter((t) => t.userId === werkerId).map((t) => t.hardwareHash));
    zelfdeToestel = toestellen.some((t) => t.userId !== werkerId && vanWerker.has(t.hardwareHash));
  } catch {
    controleMislukt = true;
  }
  const feiten: AanbrengFeiten = {
    werker: {
      ...persoon(werker),
      intern: werker.memberships.some((m) => m.role === "PLATFORM_ADMIN" || m.role === "SALES" || m.role === "DISPUTE_MANAGER"),
      uitgeschakeld: Boolean(werker.disabledAt),
    },
    bedrijf: {
      tenantId,
      naam: tenant.name,
      leden: leden.map((l) => persoon(l.user)),
      // een testbedrijf ("Test …") of een bedrijf dat beheer als eigen test markeerde (dan voor al zijn uren)
      test: isTestklus({ title: "", bedrijf: tenant.name, eigenTest: isEigenTestBedrijf(eigenTest, tenantId) }),
      nieuw,
      naamBestaatAl,
    },
    zelfdeToestel,
    ookIntroductie: Boolean(koppeling),
    controleMislukt,
  };
  return { feiten, bedrijf: tenant.name };
}

/**
 * Bij het aanmelden van een bedrijf: leg vast welke werker het aanbracht. Alleen een NIEUW bedrijf (net aangemaakt door
 * deze registratie), alleen de eerste werker (kvSetIfAbsent), alleen met de vlag aan. Gooit nooit: een aanmelding mag hier
 * niet op vastlopen. Geeft de status terug, of null als er niets is vastgelegd.
 */
export async function legAanbrengVast(input: { code: string | null | undefined; nieuweUserId: string; nu?: Date }): Promise<AanbrengStatus | null> {
  const nu = input.nu ?? new Date();
  try {
    if (!normaliseerCode(input.code) || !(await vlagAan())) return null;
    const werker = await werkerVoorCode(input.code);
    if (!werker || werker.userId === input.nieuweUserId) return null;
    // het bedrijf van dit nieuwe account: de registratie maakt één bedrijf met de nieuwe gebruiker als beheerder
    const lid = await prisma.membership.findFirst({
      where: { userId: input.nieuweUserId, role: "HQ_ADMIN" },
      select: { tenant: { select: { id: true, createdAt: true } } },
      orderBy: { createdAt: "desc" },
    });
    if (!lid) return null;
    const tenantId = lid.tenant.id;
    const nieuw = nu.getTime() - lid.tenant.createdAt.getTime() <= NIEUW_BINNEN_MS;
    if (!(await kvSetIfAbsent(claimSleutel(tenantId), { userId: werker.userId, code: werker.code, at: nu.toISOString() } satisfies AanbrengClaim))) return null;
    const verzameld = await verzamelFeiten(werker.userId, tenantId, nieuw);
    const b: Beoordeling = verzameld ? beoordeelAanbreng(verzameld.feiten) : { uitkomst: "handmatig", redenen: ["controle-mislukt"] };
    const status: AanbrengStatus = b.uitkomst === "afgewezen" ? "afgewezen" : "aangemeld";
    const record: AanbrengRecord = {
      userId: werker.userId,
      tenantId,
      bedrijf: verzameld?.bedrijf ?? "",
      code: werker.code,
      aangemeldOp: nu.toISOString(),
      status,
      redenen: b.redenen,
      minuten: 0,
    };
    await kvSetIfAbsent(recordSleutel(werker.userId, tenantId), record);
    await recordAudit({
      category: "SALES",
      action: "sales.aanbrengbonus.aangemeld",
      actorLabel: "system:aanbrengbonus",
      summary: `Aanbrengbonus: ${record.bedrijf || tenantId} aangemeld via de link van een werker${status === "afgewezen" ? " (telt niet)" : ""}`,
      targetType: "tenant",
      targetId: tenantId,
      metadata: { werkerId: werker.userId, status, redenen: b.redenen },
    });
    return status;
  } catch (err) {
    logger.warn("aanbrengbonus: vastleggen bij aanmelden mislukt", { error: (err as Error).message });
    return null;
  }
}

/** De goedgekeurde uren bij het bedrijf, per blok, met testklussen gemarkeerd. */
async function urenRegels(tenantId: string, bedrijf: string): Promise<UrenRegel[]> {
  const [rijen, eigenTest] = await Promise.all([
    prisma.timesheet.findMany({
      where: { branch: { tenantId }, status: { in: ["APPROVED", "PAID"] } },
      select: {
        billableMinutes: true,
        freelancer: { select: { userId: true, payoutIban: true } },
        assignment: { select: { shift: { select: { title: true, createdAt: true } } } },
      },
      take: 2000,
    }),
    leesEigenTest(),
  ]);
  return rijen.map((r) => ({
    userId: r.freelancer.userId,
    iban: r.freelancer.payoutIban,
    minuten: r.billableMinutes,
    testklus: isTestklus({
      title: r.assignment.shift.title,
      bedrijf,
      eigenTest: isEigenTestKlus(eigenTest, { tenantId, createdAt: r.assignment.shift.createdAt }),
    }),
  }));
}

/** Schrijf een nieuwe stand, maar alleen als de status nog `van` is (anders was iemand anders eerder). */
function vervang(record: AanbrengRecord, nieuw: AanbrengRecord): Promise<boolean> {
  return kvVervangAlsVeld(recordSleutel(record.userId, record.tenantId), "status", record.status, nieuw);
}

/** De push en het auditlog na het verdienen (de bel leest het record zelf). */
async function meldVerdiend(r: AanbrengRecord, t: UrenTelling): Promise<void> {
  await recordAudit({
    category: "SALES",
    action: "sales.aanbrengbonus.verdiend",
    actorLabel: "system:aanbrengbonus",
    summary: `Aanbrengbonus verdiend: ${r.bedrijf} heeft ${Math.floor(t.minuten / 60)} goedgekeurde uren; ${bedragTekst(r.centen)} verschuldigd aan de werker`,
    targetType: "tenant",
    targetId: r.tenantId,
    metadata: { werkerId: r.userId, centen: r.centen, minuten: t.minuten },
  });
  await sendLocalizedPush([r.userId], (p) => ({
    title: p.aanbrengVerdiendTitle(bedragTekst(r.centen)),
    body: p.aanbrengVerdiendBody(r.bedrijf, String(UITBETAAL_DAGEN)),
    data: { type: "REWARD", url: AANBRENG_PAGINA, tag: `aanbrengbonus-${r.tenantId}` },
    ttlSeconds: 3 * 24 * 60 * 60,
  })).catch(() => 0);
}

export type ControleUitslag = "geen" | "niets" | "wachten" | "afgewezen" | "beoordelen" | "verdiend";

/**
 * Tel de goedgekeurde uren van een aangebracht bedrijf en beslis (lib/rewards/aanbrengbonus.ts besluit). Na elke goedkeuring
 * en in de dagronde. Idempotent: eenmaal verdiend gebeurt er niets meer, en de wissel naar verdiend is een compare-and-swap,
 * dus de push gaat precies één keer. Gooit nooit.
 */
export async function controleerBedrijf(tenantId: string, nu: Date = new Date()): Promise<ControleUitslag> {
  try {
    const claim = await kvGet<AanbrengClaim>(claimSleutel(tenantId));
    if (!claim) return "geen";
    const record = await kvGet<AanbrengRecord>(recordSleutel(claim.userId, tenantId));
    if (!record) return "geen";
    if (record.status === "verdiend" || record.status === "uitbetaald" || record.status === "afgewezen") return "niets";
    if (!(await vlagAan())) return "niets";
    const verzameld = await verzamelFeiten(record.userId, tenantId, true);
    const b: Beoordeling = verzameld ? beoordeelAanbreng(verzameld.feiten) : { uitkomst: "handmatig", redenen: ["controle-mislukt"] };
    const werkerIban = verzameld?.feiten.werker.iban ?? null;
    const t = telUren(await urenRegels(tenantId, verzameld?.bedrijf ?? record.bedrijf), record.userId, werkerIban);
    const stap = besluit(record.status, b, t);
    const basis = { ...record, minuten: t.minuten, getelOp: nu.toISOString() };
    if (stap === "niets") return "niets";
    if (stap === "wachten") {
      if (t.minuten !== record.minuten) await vervang(record, basis);
      return "wachten";
    }
    if (stap === "afwijzen") {
      if (await vervang(record, { ...basis, status: "afgewezen", redenen: b.redenen })) {
        await recordAudit({
          category: "SALES",
          action: "sales.aanbrengbonus.afgewezen",
          actorLabel: "system:aanbrengbonus",
          summary: `Aanbrengbonus voor ${record.bedrijf} telt niet: ${b.redenen.join(", ")}`,
          targetType: "tenant",
          targetId: tenantId,
          metadata: { werkerId: record.userId, redenen: b.redenen },
        });
      }
      return "afgewezen";
    }
    if (stap === "beoordelen") {
      const redenen: AanbrengReden[] = [...new Set<AanbrengReden>([...b.redenen, ...(t.verdachteMinuten > 0 ? (["uren-zelfde-iban"] as const) : [])])];
      if (await vervang(record, { ...basis, status: "beoordelen", redenen })) {
        await recordAudit({
          category: "SALES",
          action: "sales.aanbrengbonus.beoordelen",
          actorLabel: "system:aanbrengbonus",
          summary: `Aanbrengbonus voor ${record.bedrijf}: 8 uur gehaald, maar een mens moet kijken (${redenen.join(", ")})`,
          targetType: "tenant",
          targetId: tenantId,
          metadata: { werkerId: record.userId, redenen },
        });
      }
      return "beoordelen";
    }
    const verdiend: AanbrengRecord = { ...basis, status: "verdiend", redenen: [], verdiendOp: nu.toISOString(), centen: AANBRENGBONUS_CENTEN };
    if (!(await vervang(record, verdiend))) return "niets";
    await meldVerdiend(verdiend, t);
    return "verdiend";
  } catch (err) {
    logger.warn("aanbrengbonus: controle mislukt", { tenantId, error: (err as Error).message });
    return "niets";
  }
}

/** Na een goedkeuring van uren (lib/timesheets/approve.ts, via runAfter): het bedrijf van dit urenbriefje. Gooit nooit. */
export async function controleerNaGoedkeuring(timesheetId: string): Promise<ControleUitslag> {
  try {
    const ts = await prisma.timesheet.findUnique({ where: { id: timesheetId }, select: { branch: { select: { tenantId: true } } } });
    if (!ts) return "geen";
    // snel: zonder koppeling is er niets te doen, en dan ook geen vlag of telling
    if (!(await kvGet<AanbrengClaim>(claimSleutel(ts.branch.tenantId)))) return "geen";
    return await controleerBedrijf(ts.branch.tenantId);
  } catch (err) {
    logger.warn("aanbrengbonus: controle na goedkeuring mislukt", { timesheetId, error: (err as Error).message });
    return "geen";
  }
}

/** Het vangnet in de dagronde (app/api/internal/worker/milestones): elk aangebracht bedrijf dat nog loopt. */
export async function aanbrengRonde(nu: Date = new Date()): Promise<{ bekeken: number; verdiend: number; beoordelen: number; afgewezen: number }> {
  const uit = { bekeken: 0, verdiend: 0, beoordelen: 0, afgewezen: 0 };
  if (!(await vlagAan())) return uit;
  const lopend = await kvFindByField<AanbrengRecord>("aanbreng:", "status", "aangemeld", 500);
  for (const r of lopend) {
    uit.bekeken++;
    const u = await controleerBedrijf(r.tenantId, nu);
    if (u === "verdiend") uit.verdiend++;
    else if (u === "beoordelen") uit.beoordelen++;
    else if (u === "afgewezen") uit.afgewezen++;
  }
  return uit;
}

// ─── het werkerscherm ──────────────────────────────────────────────────────────

export interface WerkerAanbreng {
  tenantId: string;
  bedrijf: string;
  weergave: WerkerWeergave;
  uren: number;
  aangemeldOp: string;
}

/** De bedrijven die een werker aanbracht, nieuwste eerst. Alleen de naam en de stand; geen omzet of andere bedrijfsgegevens. */
export async function mijnAanbrengingen(userId: string): Promise<WerkerAanbreng[]> {
  const rijen = await kvListEntries<AanbrengRecord>(`aanbreng:${userId}:`, 500);
  return rijen
    .map(({ value: r }) => ({ tenantId: r.tenantId, bedrijf: r.bedrijf, ...werkerWeergave(r.status, r.minuten), aangemeldOp: r.aangemeldOp }))
    .sort((a, b) => b.aangemeldOp.localeCompare(a.aangemeldOp));
}

/** Voor de bel: verdiend of uitbetaald in de laatste 14 dagen. */
export async function recenteAanbrengMeldingen(
  userId: string,
  nu: number = Date.now(),
): Promise<{ tenantId: string; bedrijf: string; soort: "verdiend" | "uitbetaald"; at: string; centen: number }[]> {
  const grens = nu - 14 * 86_400_000;
  const uit: { tenantId: string; bedrijf: string; soort: "verdiend" | "uitbetaald"; at: string; centen: number }[] = [];
  for (const { value: r } of await kvListEntries<AanbrengRecord>(`aanbreng:${userId}:`, 500)) {
    const centen = r.centen ?? AANBRENGBONUS_CENTEN;
    if (r.status === "uitbetaald" && r.uitbetaaldOp && new Date(r.uitbetaaldOp).getTime() >= grens) {
      uit.push({ tenantId: r.tenantId, bedrijf: r.bedrijf, soort: "uitbetaald", at: r.uitbetaaldOp, centen });
    } else if ((r.status === "verdiend" || r.status === "uitbetaald") && r.verdiendOp && new Date(r.verdiendOp).getTime() >= grens) {
      uit.push({ tenantId: r.tenantId, bedrijf: r.bedrijf, soort: "verdiend", at: r.verdiendOp, centen });
    }
  }
  return uit;
}

/** Heeft de werker een rekeningnummer? (Alleen ja of nee; het nummer zelf verlaat de database niet.) */
export async function heeftRekening(userId: string): Promise<boolean> {
  const p = await prisma.freelancerProfile.findUnique({ where: { userId }, select: { payoutIban: true } });
  return Boolean(p?.payoutIban);
}

// ─── Beheer ────────────────────────────────────────────────────────────────────

export interface BeheerAanbreng extends AanbrengRecord {
  werkerNaam: string;
  werkerEmail: string | null;
}

/** Alle aanbrengingen voor Beheer → Aanbrengbonus, met naam en adres van de werker. */
export async function alleAanbrengingen(): Promise<BeheerAanbreng[]> {
  const rijen = (await kvListEntries<AanbrengRecord>("aanbreng:", 5000)).map((e) => e.value);
  if (rijen.length === 0) return [];
  const users = await prisma.user.findMany({ where: { id: { in: [...new Set(rijen.map((r) => r.userId))] } }, select: { id: true, fullName: true, email: true } });
  const wie = new Map(users.map((u) => [u.id, u]));
  return rijen
    .map((r) => ({ ...r, werkerNaam: wie.get(r.userId)?.fullName ?? "een verwijderd account", werkerEmail: wie.get(r.userId)?.email ?? null }))
    .sort((a, b) => (b.verdiendOp ?? b.aangemeldOp).localeCompare(a.verdiendOp ?? a.aangemeldOp));
}

/** Het record van een bedrijf, via de koppeling. */
async function recordVan(tenantId: string): Promise<AanbrengRecord | null> {
  const claim = await kvGet<AanbrengClaim>(claimSleutel(tenantId));
  return claim ? kvGet<AanbrengRecord>(recordSleutel(claim.userId, tenantId)) : null;
}

export type BeheerActie = "uitbetaald" | "goedkeuren" | "afwijzen";

/**
 * Een handeling van de beheerder. "uitbetaald": na het overmaken (verdiend → uitbetaald, met datum en wie). "goedkeuren":
 * een twijfelgeval telt toch (beoordelen → verdiend, met push). "afwijzen": het telt niet (aangemeld/beoordelen → afgewezen).
 * Geeft false als de stand intussen veranderde (twee beheerders tegelijk, of het was al gedaan).
 */
export async function beheerHandeling(
  tenantId: string,
  actie: BeheerActie,
  door: { userId: string; naam: string },
  nu: Date = new Date(),
): Promise<{ ok: boolean; record: AanbrengRecord | null }> {
  const r = await recordVan(tenantId);
  if (!r) return { ok: false, record: null };
  let nieuw: AanbrengRecord | null = null;
  if (actie === "uitbetaald" && r.status === "verdiend") {
    nieuw = { ...r, status: "uitbetaald", uitbetaaldOp: nu.toISOString(), uitbetaaldDoor: door.userId, uitbetaaldDoorNaam: door.naam };
  } else if (actie === "goedkeuren" && r.status === "beoordelen") {
    nieuw = { ...r, status: "verdiend", verdiendOp: nu.toISOString(), centen: AANBRENGBONUS_CENTEN, beoordeeldOp: nu.toISOString(), beoordeeldDoor: door.userId };
  } else if (actie === "afwijzen" && (r.status === "aangemeld" || r.status === "beoordelen")) {
    nieuw = { ...r, status: "afgewezen", redenen: [...new Set<AanbrengReden>([...r.redenen, "beheer"])], beoordeeldOp: nu.toISOString(), beoordeeldDoor: door.userId };
  }
  if (!nieuw || !(await vervang(r, nieuw))) return { ok: false, record: r };
  await recordAudit({
    category: "SALES",
    action: `sales.aanbrengbonus.${actie}`,
    actorUserId: door.userId,
    summary:
      actie === "uitbetaald"
        ? `Aanbrengbonus voor ${r.bedrijf} uitbetaald (${bedragTekst(nieuw.centen ?? AANBRENGBONUS_CENTEN)}), gemarkeerd door ${door.naam}`
        : actie === "goedkeuren"
          ? `Aanbrengbonus voor ${r.bedrijf} na beoordeling toegekend door ${door.naam}`
          : `Aanbrengbonus voor ${r.bedrijf} afgewezen door ${door.naam}`,
    targetType: "tenant",
    targetId: tenantId,
    metadata: { werkerId: r.userId, centen: nieuw.centen ?? null, van: r.status, naar: nieuw.status },
  });
  if (actie === "goedkeuren") await meldVerdiend(nieuw, { minuten: r.minuten, eigenMinuten: 0, verdachteMinuten: 0 }).catch(() => undefined);
  return { ok: true, record: nieuw };
}
