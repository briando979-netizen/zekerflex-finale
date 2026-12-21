import { prisma } from "@/lib/prisma";
import { kvDelete, kvGet, kvSet, kvSetIfAbsent } from "@/lib/storage/kv";
import { featureEnabled } from "@/lib/flags";
import {
  GEEN_WERKER_BRON,
  GEEN_WERKER_VLAG,
  HEEFT_OPENGESTAAN,
  KV_GEEN_WERKER_METING,
  kvGeenWerkerGegeven,
  type GeenWerkerAfhankelijkheden,
  type KlusFeit,
} from "./geen-werker";

// De echte afhankelijkheden van het tegoed "geen werker gevonden" (lib/garantie/geen-werker.ts): de vlag, de database,
// de sleutel per bedrijf in KV en de meldingen. De regels zelf staan in de kern.

const euro = (cents: number): string => `€ ${(cents / 100).toFixed(2).replace(".", ",").replace(",00", "")}`;

export function echteGeenWerkerAfhankelijkheden(): GeenWerkerAfhankelijkheden {
  return {
    aan: () => featureEnabled(GEEN_WERKER_VLAG),

    async eersteKlussen(van, tot) {
      const { testklusIds } = await import("@/lib/shifts/testklus-db");
      const test = new Set(await testklusIds(van));
      const rijen = await prisma.shift.findMany({
        where: { endsAt: { gte: van, lt: tot }, status: { in: [...HEEFT_OPENGESTAAN] } },
        select: {
          id: true,
          title: true,
          createdAt: true,
          startsAt: true,
          endsAt: true,
          status: true,
          visibility: true,
          branch: { select: { tenantId: true } },
          _count: { select: { assignments: true, matches: { where: { status: { in: ["ACCEPTED", "AUTO_ASSIGNED"] } } } } },
        },
        orderBy: { createdAt: "asc" },
        take: 500,
      });
      const uit: KlusFeit[] = [];
      for (const r of rijen) {
        if (test.has(r.id)) continue;
        // de allereerste klus: het bedrijf plaatste niets eerder (een reeks dagen in één keer telt als dezelfde plaatsing)
        const eerder = await prisma.shift.count({
          where: { branch: { tenantId: r.branch.tenantId }, status: { not: "DRAFT" }, createdAt: { lt: new Date(r.createdAt.getTime() - 60_000) } },
        });
        if (eerder > 0) continue;
        uit.push({
          id: r.id,
          titel: r.title,
          tenantId: r.branch.tenantId,
          createdAt: r.createdAt,
          startsAt: r.startsAt,
          endsAt: r.endsAt,
          status: r.status,
          openbaar: r.visibility === "PUBLIC",
          inschrijvingen: r._count.assignments,
          jaGezegd: r._count.matches,
        });
      }
      return uit;
    },

    async bedrijfTelt(tenantId) {
      const { isTenantVerified } = await import("@/lib/company/verified");
      if (!(await isTenantVerified(tenantId))) return false;
      const [{ leesEigenTest }, { isEigenTestBedrijf, isInternAdres }] = await Promise.all([import("@/lib/admin/eigen-test"), import("@/lib/admin/eigen-test-regel")]);
      if (isEigenTestBedrijf(await leesEigenTest(), tenantId)) return false;
      const beheerder = await prisma.membership.findFirst({ where: { tenantId, role: "HQ_ADMIN" }, select: { user: { select: { email: true } } } });
      return !(beheerder && isInternAdres(beheerder.user.email));
    },

    alGegeven: async (tenantId) => (await kvGet(kvGeenWerkerGegeven(tenantId))) !== null,

    async boek(klus, cents) {
      // eerst de sleutel: twee rondes tegelijk boeken zo nooit dubbel
      const sleutel = kvGeenWerkerGegeven(klus.tenantId);
      if (!(await kvSetIfAbsent(sleutel, { at: new Date().toISOString(), shiftId: klus.id, cents }))) return false;
      try {
        await prisma.tenantCredit.create({
          data: {
            tenantId: klus.tenantId,
            amountCents: cents,
            reason: `Geen werker gevonden bij je eerste klus: "${klus.titel}"`,
            sourceClaimId: `${GEEN_WERKER_BRON}${klus.id}`,
          },
        });
      } catch (e) {
        await kvDelete(sleutel).catch(() => undefined);
        throw e;
      }
      // de meldingen zijn best-effort: het tegoed staat er al
      try {
        const { recordAudit } = await import("@/lib/audit");
        await recordAudit({
          category: "BILLING",
          action: "geen-werker.tegoed",
          actorLabel: "system",
          summary: `Tegoed van ${euro(cents)} geboekt: geen werker gevonden bij de eerste klus (${klus.id})`,
          targetType: "tenant",
          targetId: klus.tenantId,
          metadata: { shiftId: klus.id, amountCents: cents },
        });
      } catch {
        // het logboek mag het tegoed niet tegenhouden
      }
      try {
        const [{ resolveShiftContact }, { sendUserPush }] = await Promise.all([import("@/lib/messaging/contacts"), import("@/lib/notifications/push")]);
        const contact = await resolveShiftContact(klus.id);
        if (contact) {
          await sendUserPush([contact.userId], {
            title: `Je hebt ${euro(cents)} tegoed`,
            body: `We vonden niemand voor "${klus.titel}". Dat spijt ons. Je krijgt ${euro(cents)} tegoed: het gaat vanzelf van je eerstvolgende factuur af.`,
            data: { type: "SHIFT", url: `/werkgever/diensten/${klus.id}`, tag: `geen-werker-${klus.id}` },
            ttlSeconds: 86_400,
          });
        }
      } catch {
        // een gemiste push is geen reden om de ronde te laten mislukken
      }
      try {
        const { alertOwnerLater } = await import("@/lib/ops/alert");
        alertOwnerLater({
          key: `geen-werker-tegoed:${klus.tenantId}`,
          title: `Tegoed van ${euro(cents)} gegeven: geen werker gevonden`,
          detail: `Voor de eerste klus van dit bedrijf ("${klus.titel}") kwam niemand. Het bedrijf kreeg ${euro(cents)} tegoed op de volgende factuur. Bel even: wat zochten ze, en kunnen we het alsnog regelen?`,
          severity: "warning",
          url: `/admin/bedrijven/${klus.tenantId}`,
        });
      } catch {
        // idem
      }
      return true;
    },

    bewaar: (meting) => kvSet(KV_GEEN_WERKER_METING, meting),
  };
}
