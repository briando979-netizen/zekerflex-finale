import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { resolveShiftContact } from "@/lib/messaging/contacts";
import { sendUserPush } from "@/lib/notifications/push";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { eenKeer } from "@/lib/notifications/afhandel-push";
import { tenantsZonderInchecken } from "@/lib/checkin/vereist";
import { listReviews } from "@/lib/reviews/store";
import { CERT_TYPES } from "@/lib/certificates/store";
import { landNaam } from "@/lib/werkrecht/landen";
import { plekVoorWerker } from "@/lib/shifts/place-label";
import { amsterdamClock, amsterdamDayKey, amsterdamParts } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// De meldingen die op de klok lopen (9 dec 2026), gedraaid door de meldingsronde (lib/notifications/worker-push.ts,
// elke 5 minuten). Elk hooguit één keer (KV "push-sent:<soort>:<id>", lib/notifications/afhandel-push.ts):
//   laat       15–60 min na de start nog niet ingecheckt → werker én bedrijf. Alleen een seintje: er wordt niets
//              afgezegd, geen claim, geen strafpunt (de no-show-ronde, lib/claims/no-show-sweep.ts, blijft bewust uit).
//   morgen     14–24 uur voor de start → het bedrijf: wie er morgen komt.
//   beoordeel  2–26 uur na de klus, uren ingediend, nog geen beoordeling van het bedrijf → het bedrijf (alleen overdag).
//   document   werkdocument of certificaat verloopt binnen 30 dagen → de werker (alleen overdag).
// ---------------------------------------------------------------------------

const MIN = 60_000;
const H = 3_600_000;
const DAG = 86_400_000;

const datumTekst = (d: Date): string => {
  const p = amsterdamParts(d);
  return `${String(p.day).padStart(2, "0")}-${String(p.month).padStart(2, "0")}-${p.year}`;
};

/** "A, B en 2 anderen" */
function namenTekst(namen: string[]): string {
  const eerste = namen.slice(0, 2);
  const rest = namen.length - eerste.length;
  if (rest <= 0) return eerste.join(" en ");
  return `${eerste.join(", ")} en ${rest} ${rest === 1 ? "ander" : "anderen"}`;
}

async function laatPushes(now: Date): Promise<number> {
  const zonder = await tenantsZonderInchecken();
  const rijen = await prisma.shiftAssignment.findMany({
    where: {
      cancelledAt: null,
      shift: {
        status: { notIn: ["CANCELLED", "DRAFT", "COMPLETED"] },
        startsAt: { gt: new Date(now.getTime() - 60 * MIN), lte: new Date(now.getTime() - 15 * MIN) },
        ...(zonder.length > 0 ? { branch: { tenantId: { notIn: zonder } } } : {}),
      },
      OR: [{ timesheet: null }, { timesheet: { actualStart: null, status: "DRAFT" } }],
    },
    select: {
      id: true,
      freelancer: { select: { userId: true, user: { select: { fullName: true } } } },
      shift: { select: { id: true, title: true, startsAt: true, branch: { select: { name: true, tenant: { select: { name: true } } } } } },
      timesheet: { select: { id: true } },
    },
    take: 500,
  });
  let n = 0;
  for (const r of rijen) {
    if (!(await eenKeer("laat", r.id))) continue;
    const plek = plekVoorWerker(r.shift.branch.name, r.shift.branch.tenant.name);
    await sendLocalizedPush([r.freelancer.userId], (t) => ({
      title: t.laatTitle(r.shift.title),
      body: t.laatBody(plek),
      data: { type: "SHIFT", url: r.timesheet ? `/dashboard/inchecken/${r.timesheet.id}` : `/dashboard/klussen/${r.shift.id}`, tag: `laat-${r.id}` },
      ttlSeconds: 3600,
    })).catch(() => 0);
    // de contactpersoon niet gevonden? De werker heeft zijn seintje dan al
    const contact = await resolveShiftContact(r.shift.id).catch(() => null);
    if (contact) {
      await sendUserPush([contact.userId], {
        title: `⏰ ${r.freelancer.user.fullName} heeft nog niet ingecheckt`,
        body: `${r.shift.title} begon om ${amsterdamClock(r.shift.startsAt)}. Stuur een bericht of bel even.`,
        data: { type: "SHIFT", url: `/werkgever/diensten/${r.shift.id}`, tag: `laat-${r.id}` },
        ttlSeconds: 3600,
      }).catch(() => 0);
    }
    n += 1;
  }
  return n;
}

async function morgenPushes(now: Date): Promise<number> {
  const shifts = await prisma.shift.findMany({
    where: {
      status: { notIn: ["CANCELLED", "DRAFT", "COMPLETED"] },
      startsAt: { gt: new Date(now.getTime() + 14 * H), lte: new Date(now.getTime() + 24 * H) },
      assignments: { some: { cancelledAt: null } },
    },
    select: { id: true, title: true, startsAt: true, assignments: { where: { cancelledAt: null }, select: { freelancer: { select: { user: { select: { fullName: true } } } } } } },
    take: 500,
  });
  let n = 0;
  for (const s of shifts) {
    if (!(await eenKeer("morgen-bedrijf", s.id))) continue;
    const contact = await resolveShiftContact(s.id);
    if (!contact) continue;
    const namen = s.assignments.map((a) => a.freelancer.user.fullName);
    const morgen = amsterdamDayKey(s.startsAt) !== amsterdamDayKey(now);
    await sendUserPush([contact.userId], {
      title: `📅 ${morgen ? "Morgen" : "Vandaag"}: ${s.title}`,
      body: `${amsterdamClock(s.startsAt)} uur. ${namenTekst(namen)} ${namen.length === 1 ? "komt" : "komen"} werken.`,
      data: { type: "SHIFT", url: `/werkgever/diensten/${s.id}`, tag: `morgen-${s.id}` },
      ttlSeconds: 12 * 3600,
    }).catch(() => 0);
    n += 1;
  }
  return n;
}

async function beoordeelPushes(now: Date): Promise<number> {
  const rijen = await prisma.shiftAssignment.findMany({
    where: {
      cancelledAt: null,
      shift: { status: { notIn: ["CANCELLED", "DRAFT"] }, endsAt: { gt: new Date(now.getTime() - 26 * H), lte: new Date(now.getTime() - 2 * H) } },
      // alleen wie echt gewerkt heeft: zijn uren zijn ingediend
      timesheet: { status: { in: ["SUBMITTED", "APPROVED", "PAID"] } },
    },
    select: { id: true, freelancer: { select: { userId: true, user: { select: { fullName: true } } } }, shift: { select: { id: true, title: true } } },
    take: 300,
  });
  let n = 0;
  for (const r of rijen) {
    const al = (await listReviews("freelancer", r.freelancer.userId)).some((b) => b.shiftId === r.shift.id && b.authorRole === "employer");
    if (al) continue;
    if (!(await eenKeer("beoordeel", r.id))) continue;
    const contact = await resolveShiftContact(r.shift.id);
    if (!contact) continue;
    await sendUserPush([contact.userId], {
      title: `⭐ Hoe ging het met ${r.freelancer.user.fullName}?`,
      body: `${r.shift.title}: geef een beoordeling. Dat kost een halve minuut en helpt bij de volgende klus.`,
      data: { type: "REVIEW", url: `/werkgever/diensten/${r.shift.id}`, tag: `beoordeel-${r.id}` },
      ttlSeconds: 2 * 86_400,
    }).catch(() => 0);
    n += 1;
  }
  return n;
}

async function documentPushes(now: Date): Promise<number> {
  const tot = new Date(now.getTime() + 30 * DAG);
  let n = 0;
  const rechten = await prisma.workRight.findMany({
    where: { status: "APPROVED", validUntil: { gt: now, lte: tot }, user: { disabledAt: null } },
    select: { id: true, userId: true, country: true, validUntil: true },
    take: 300,
  });
  for (const w of rechten) {
    if (!w.validUntil) continue;
    // validUntil = het begin van de dag ná de laatste geldige dag (lib/werkrecht/store.ts)
    const laatste = new Date(w.validUntil.getTime() - 1);
    if (!(await eenKeer("doc-verloopt", `wr:${w.id}:${amsterdamDayKey(laatste)}`))) continue;
    await sendLocalizedPush([w.userId], (t, locale) => ({
      title: t.docVerlooptTitle,
      body: t.werkrechtVerlooptBody(landNaam(w.country, locale), datumTekst(laatste)),
      data: { type: "PROFILE", url: "/dashboard/verificatie", tag: `doc-verloopt-${w.id}` },
      ttlSeconds: 3 * 86_400,
    })).catch(() => 0);
    n += 1;
  }
  const certificaten = await prisma.certificate.findMany({
    where: { status: "VALID", expiresOn: { gt: now, lte: tot } },
    select: { id: true, userId: true, type: true, customLabel: true, expiresOn: true },
    take: 300,
  });
  for (const c of certificaten) {
    if (!c.expiresOn) continue;
    if (!(await eenKeer("doc-verloopt", `cert:${c.id}:${amsterdamDayKey(c.expiresOn)}`))) continue;
    const soorten: Record<string, { label: string }> = CERT_TYPES;
    const naam = c.customLabel || (Object.hasOwn(soorten, c.type) ? (soorten[c.type]?.label ?? c.type) : c.type);
    const datum = datumTekst(c.expiresOn);
    await sendLocalizedPush([c.userId], (t) => ({
      title: t.docVerlooptTitle,
      body: t.certVerlooptBody(naam, datum),
      data: { type: "PROFILE", url: "/dashboard/certificaten", tag: `doc-verloopt-${c.id}` },
      ttlSeconds: 3 * 86_400,
    })).catch(() => 0);
    n += 1;
  }
  return n;
}

export interface AfhandelRonde {
  laat: number;
  morgen: number;
  beoordeel: number;
  document: number;
}

/** Eén onderdeel dat faalt houdt de andere niet tegen. `uur` = het uur in Amsterdam (beoordelen en documenten alleen overdag). */
export async function afhandelRonde(now: Date, uur: number): Promise<AfhandelRonde> {
  const veilig = async (naam: string, taak: () => Promise<number>): Promise<number> => {
    try {
      return await taak();
    } catch (err) {
      logger.warn("afhandel-ronde: onderdeel mislukt", { naam, error: err instanceof Error ? err.message : String(err) });
      return 0;
    }
  };
  const overdag = uur >= 9 && uur < 20;
  return {
    laat: await veilig("laat", () => laatPushes(now)),
    morgen: await veilig("morgen", () => morgenPushes(now)),
    beoordeel: overdag ? await veilig("beoordeel", () => beoordeelPushes(now)) : 0,
    document: overdag ? await veilig("document", () => documentPushes(now)) : 0,
  };
}
