import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvGet, kvListValues, kvSet, kvSetIfAbsent } from "@/lib/storage/kv";
import { reviewSummary } from "@/lib/reviews/store";
import { userLocale } from "@/lib/i18n/worker-locale";
import { ensureSupportThread, postMessage } from "@/lib/messaging/store";
import { notifyNewMessage } from "@/lib/messaging/notify";
import { SUPPORT_AI_ID } from "@/lib/messaging/support-stand";
import { vul, zaakZinnen } from "@/lib/zaken/zinnen";

// ---------------------------------------------------------------------------
// Cadeaubonnen voor werkers die veel en goed werken (9 dec 2026, eigenaar: "cadeaubonnen aan medewerkers die zoveel uur
// hebben gewerkt en een bepaalde score hebben behaald, dat geeft de motivatie om bij ZekerFlex te blijven").
// Per kwartaal: wie genoeg goedgekeurde uren heeft én een goede gemiddelde beoordeling, komt in aanmerking. Een
// beheerder kent de bon met de hand toe (hij koopt de bon zelf en vult de code in); de werker krijgt de code in zijn
// chat met ZekerFlex Support. Niets gaat vanzelf en de regeling staat UIT tot de eigenaar hem aanzet: een bon is een
// beloning waar belastingregels voor gelden, en bij zzp'ers moet een jurist of boekhouder eerst meekijken.
//   "systeem:cadeaubon"               → CadeaubonRegels
//   "cadeaubon:<kwartaal>:<userId>"   → Cadeaubon     (één per werker per kwartaal)
// ---------------------------------------------------------------------------

export interface CadeaubonRegels {
  aan: boolean;
  /** goedgekeurde uren in het kwartaal */
  minUren: number;
  /** gemiddelde beoordeling van 1 tot 5 */
  minScore: number;
  minBeoordelingen: number;
  bedragCents: number;
  winkel: string;
}

export const STANDAARD_REGELS: CadeaubonRegels = { aan: false, minUren: 100, minScore: 4.5, minBeoordelingen: 3, bedragCents: 2500, winkel: "bol" };

export interface Cadeaubon {
  userId: string;
  kwartaal: string;
  bedragCents: number;
  winkel: string;
  code: string;
  op: string;
  door: string;
}

const REGELS = "systeem:cadeaubon";
const bonSleutel = (kwartaal: string, userId: string) => `cadeaubon:${kwartaal}:${userId}`;

/** "2026-K4" voor een datum, in Nederlandse tijd genoeg benaderd met UTC (de grens van een kwartaal is niet kritiek). */
export function kwartaalVan(d: Date): string {
  return `${d.getUTCFullYear()}-K${Math.floor(d.getUTCMonth() / 3) + 1}`;
}

export function kwartaalGrenzen(kwartaal: string): { van: Date; tot: Date } | null {
  const m = /^(\d{4})-K([1-4])$/.exec(kwartaal);
  if (!m) return null;
  const jaar = Number(m[1]);
  const k = Number(m[2]);
  return { van: new Date(Date.UTC(jaar, (k - 1) * 3, 1)), tot: new Date(Date.UTC(jaar, k * 3, 1)) };
}

/** Het kwartaal vóór het gegeven kwartaal. */
export function vorigKwartaal(kwartaal: string): string {
  const g = kwartaalGrenzen(kwartaal);
  return g ? kwartaalVan(new Date(g.van.getTime() - 86_400_000)) : kwartaal;
}

export function leesRegels(v: unknown): CadeaubonRegels {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const getal = (x: unknown, std: number, min: number, max: number) => (typeof x === "number" && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : std);
  return {
    aan: r.aan === true,
    minUren: getal(r.minUren, STANDAARD_REGELS.minUren, 1, 2000),
    minScore: getal(r.minScore, STANDAARD_REGELS.minScore, 1, 5),
    minBeoordelingen: Math.round(getal(r.minBeoordelingen, STANDAARD_REGELS.minBeoordelingen, 0, 100)),
    bedragCents: Math.round(getal(r.bedragCents, STANDAARD_REGELS.bedragCents, 100, 50_000)),
    winkel: typeof r.winkel === "string" && r.winkel.trim() ? r.winkel.trim().slice(0, 40) : STANDAARD_REGELS.winkel,
  };
}

export async function cadeaubonRegels(): Promise<CadeaubonRegels> {
  return leesRegels(await kvGet(REGELS).catch(() => null));
}

export async function bewaarRegels(regels: CadeaubonRegels): Promise<CadeaubonRegels> {
  const schoon = leesRegels(regels);
  await kvSet(REGELS, schoon);
  return schoon;
}

/** Voldoet iemand aan de regels? Puur, voor de test en voor de lijst. */
export function verdientBon(regels: CadeaubonRegels, w: { minuten: number; score: number; beoordelingen: number }): boolean {
  return w.minuten >= regels.minUren * 60 && w.beoordelingen >= regels.minBeoordelingen && (regels.minBeoordelingen === 0 && w.beoordelingen === 0 ? true : w.score >= regels.minScore);
}

export interface Kandidaat {
  userId: string;
  naam: string;
  minuten: number;
  score: number;
  beoordelingen: number;
  verdient: boolean;
  bon: Cadeaubon | null;
}

/** De werkers met de meeste goedgekeurde uren in het kwartaal (hooguit 100), met hun beoordeling en of ze de bon al kregen. */
export async function kandidaten(kwartaal: string, regels: CadeaubonRegels): Promise<Kandidaat[]> {
  const g = kwartaalGrenzen(kwartaal);
  if (!g) return [];
  const groepen = await prisma.timesheet.groupBy({
    by: ["freelancerId"],
    where: { status: { in: ["APPROVED", "PAID"] }, scheduledStart: { gte: g.van, lt: g.tot } },
    _sum: { billableMinutes: true },
    orderBy: { _sum: { billableMinutes: "desc" } },
    take: 100,
  });
  if (groepen.length === 0) return [];
  const profielen = await prisma.freelancerProfile.findMany({ where: { id: { in: groepen.map((x) => x.freelancerId) } }, select: { id: true, userId: true, user: { select: { fullName: true } } } });
  const profiel = new Map(profielen.map((p) => [p.id, p]));
  const bonnen = new Map((await kvListValues<Cadeaubon>(`cadeaubon:${kwartaal}:`, 500).catch(() => [])).map((b) => [b.userId, b]));
  const uit: Kandidaat[] = [];
  for (const x of groepen) {
    const p = profiel.get(x.freelancerId);
    if (!p) continue;
    const r = await reviewSummary("freelancer", p.id, 12).catch(() => ({ average: 0, count: 0 }));
    const w = { minuten: x._sum.billableMinutes ?? 0, score: Math.round(r.average * 10) / 10, beoordelingen: r.count };
    uit.push({ userId: p.userId, naam: p.user.fullName, ...w, verdient: verdientBon(regels, w), bon: bonnen.get(p.userId) ?? null });
  }
  return uit;
}

export type ToekenUitkomst = { ok: true; bon: Cadeaubon } | { ok: false; reden: string };

/**
 * Kent één bon toe: vastleggen (één per werker per kwartaal) en de code in het supportgesprek van de werker zetten, in
 * zijn taal, met een push. Staat de regeling uit, dan gebeurt er niets.
 */
export async function kenBonToe(invoer: { userId: string; kwartaal: string; code: string; door: string }, nu: Date = new Date()): Promise<ToekenUitkomst> {
  const regels = await cadeaubonRegels();
  if (!regels.aan) return { ok: false, reden: "De cadeaubonregeling staat uit. Zet hem eerst aan." };
  const code = invoer.code.trim();
  if (code.length < 4 || code.length > 80) return { ok: false, reden: "Vul de code van de cadeaubon in (4 tot 80 tekens)." };
  if (!kwartaalGrenzen(invoer.kwartaal)) return { ok: false, reden: "Onbekend kwartaal." };
  const bon: Cadeaubon = { userId: invoer.userId, kwartaal: invoer.kwartaal, bedragCents: regels.bedragCents, winkel: regels.winkel, code, op: nu.toISOString(), door: invoer.door };
  if (!(await kvSetIfAbsent(bonSleutel(invoer.kwartaal, invoer.userId), bon))) return { ok: false, reden: "Deze werker kreeg dit kwartaal al een cadeaubon." };
  try {
    const thread = await ensureSupportThread(invoer.userId);
    const z = zaakZinnen(await userLocale(invoer.userId));
    const bedrag = `€ ${(bon.bedragCents / 100).toFixed(2).replace(".", ",")}`;
    const m = await postMessage(thread.id, SUPPORT_AI_ID, vul(z.cadeaubon, { bedrag, winkel: bon.winkel, code }), "text", { auto: true });
    await notifyNewMessage(thread, m);
  } catch (err) {
    // de bon staat vast; de beheerder ziet de code in de lijst en kan hem zelf doorgeven
    logger.warn("cadeaubon: bericht aan de werker mislukt", { error: err instanceof Error ? err.message : String(err) });
  }
  return { ok: true, bon };
}
