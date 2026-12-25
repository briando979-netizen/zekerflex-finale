// ---------------------------------------------------------------------------
// "Opnieuw automatisch beoordelen", de database-kant (16 dec 2026): alle wachtende eigen ID-controles (of die van één gebruiker)
// nog eens langs de regels van nu halen (lib/onboarding/id-opnieuw.ts). Standaard een droge proef: er verandert niets en je
// ziet hoeveel er nu vanzelf goed zouden gaan en waarom de rest blijft wachten. Echt uitvoeren keurt alleen GOED, via dezelfde
// weg als een goedkeuring met de hand (lib/admin/id-beslissing.ts), met een aantekening in de controle en in het auditlogboek.
// Alleen aangeroepen vanuit app/api/admin/id-controles/opnieuw (alleen PLATFORM_ADMIN). Geeft nooit namen of gegevens terug:
// alleen aantallen, gebruikers-id's en de redenen.
// ---------------------------------------------------------------------------

import { KycStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { featureEnabled } from "@/lib/flags";
import { runAfter } from "@/lib/run-after";
import { zetIdBeslissing } from "@/lib/admin/id-beslissing";
import { meldIdGeverifieerd } from "@/lib/onboarding/id-geverifieerd";
import { beoordeelOpnieuw, type OpnieuwUitslag } from "@/lib/onboarding/id-opnieuw";

/** Hooguit zoveel controles per keer: de lijst is klein (21 dagen: 52 controles bij een mens), dit is een rem tegen een fout. */
export const MAX_PER_RONDE = 200;

export interface OpnieuwRegel {
  userId: string;
  checkId: string;
  besluit: OpnieuwUitslag["besluit"];
  /** de redenen die nog gelden (blijft) of de reden dat het niet kon (overslaan) */
  redenen: string[];
  /** hoe het goedgekeurd werd, bij "goedkeuren" */
  via?: string[];
}

export interface OpnieuwRapport {
  droog: boolean;
  gekeken: number;
  goedgekeurd: number;
  blijft: number;
  overgeslagen: number;
  /** hoe vaak elke reden nog gold bij wat bleef wachten */
  perReden: Record<string, number>;
  regels: OpnieuwRegel[];
}

export async function opnieuwBeoordelen(opties: {
  droog: boolean;
  userId?: string | undefined;
  /** de beheerder die erom vroeg; null = ZekerFlex zelf (lib/onboarding/gezicht-later.ts, na een storing van de gezichtscontrole) */
  actorUserId: string | null;
  actorEmail: string;
  nu?: Date;
  /** bij een controle die wacht blijft: de redenen in de controle zelf bijwerken, zodat Beheer niet de redenen van vóór de storing toont */
  werkRedenenBij?: boolean;
}): Promise<OpnieuwRapport> {
  const nu = opties.nu ?? new Date();
  const [gezichtAutomatischAan, gezichtTwijfelbandAan] = await Promise.all([
    featureEnabled("id-gezicht-automatisch").catch(() => false),
    featureEnabled("id-gezicht-twijfelband").catch(() => false),
  ]);

  const rijen = await prisma.identityVerification.findMany({
    where: {
      provider: "AI_LOCAL",
      decisionStatus: "in_review",
      status: KycStatus.PENDING,
      ...(opties.userId ? { userId: opties.userId } : {}),
      // het account wacht nog echt: is het intussen met de hand goed- of afgekeurd, dan niet aan komen
      user: { kycStatus: KycStatus.PENDING },
    },
    select: { id: true, userId: true, documentType: true, expiresAt: true, rawPayload: true, createdAt: true, user: { select: { fullName: true } } },
    orderBy: { createdAt: "desc" },
    take: MAX_PER_RONDE,
  });

  // per gebruiker alleen de nieuwste wachtende controle (een oudere is door een nieuwe poging ingehaald)
  const gezien = new Set<string>();
  const regels: OpnieuwRegel[] = [];
  const perReden: Record<string, number> = {};
  let goedgekeurd = 0;

  for (const rij of rijen) {
    if (gezien.has(rij.userId)) continue;
    gezien.add(rij.userId);
    const uitslag = beoordeelOpnieuw(rij.rawPayload, {
      documentType: rij.documentType,
      accountNaam: rij.user.fullName,
      verlooptOp: rij.expiresAt,
      gezichtAutomatischAan,
      gezichtTwijfelbandAan,
      nu,
    });

    if (uitslag.besluit === "overslaan") {
      regels.push({ userId: rij.userId, checkId: rij.id, besluit: "overslaan", redenen: [uitslag.reden] });
      continue;
    }
    if (uitslag.besluit === "blijft") {
      for (const r of uitslag.redenen) perReden[r] = (perReden[r] ?? 0) + 1;
      regels.push({ userId: rij.userId, checkId: rij.id, besluit: "blijft", redenen: uitslag.redenen });
      if (opties.werkRedenenBij && !opties.droog && rij.rawPayload && typeof rij.rawPayload === "object" && !Array.isArray(rij.rawPayload)) {
        const bijgewerkt = { ...(rij.rawPayload as Record<string, unknown>), nietAutomatisch: uitslag.redenen } as unknown as Prisma.InputJsonValue;
        await prisma.identityVerification.update({ where: { id: rij.id }, data: { rawPayload: bijgewerkt } });
      }
      continue;
    }

    const via = [
      uitslag.versoepeling.gezichtTwijfelband ? "gezicht in de twijfelband" : null,
      uitslag.versoepeling.naamLeesmarge ? "kleine leesfout in de naam van de code" : null,
      uitslag.versoepeling.chipZelfdeDocument ? "naam van de echte chip van hetzelfde document (de code op de foto had een leesfout)" : null,
    ].filter((x): x is string => x !== null);
    regels.push({ userId: rij.userId, checkId: rij.id, besluit: "goedkeuren", redenen: [], via });
    if (opties.droog) continue;

    const oud = rij.rawPayload && typeof rij.rawPayload === "object" && !Array.isArray(rij.rawPayload) ? (rij.rawPayload as Record<string, unknown>) : {};
    const oudGezicht = oud.gezicht && typeof oud.gezicht === "object" && !Array.isArray(oud.gezicht) ? (oud.gezicht as Record<string, unknown>) : {};
    const oudMrz = oud.mrz && typeof oud.mrz === "object" && !Array.isArray(oud.mrz) ? (oud.mrz as Record<string, unknown>) : null;
    const oudChip = oud.chip && typeof oud.chip === "object" && !Array.isArray(oud.chip) ? (oud.chip as Record<string, unknown>) : null;
    const viaChip = uitslag.versoepeling.chipZelfdeDocument;
    // de aantekening in de controle: Beheer toont dan "automatisch goedgekeurd" en waarom (lib/admin/kyc-weergave.ts)
    const nieuw = {
      ...oud,
      nietAutomatisch: [],
      herbeoordeeld: { op: nu.toISOString(), door: opties.actorUserId, via },
      gezicht: { ...oudGezicht, automatisch: true, ...(uitslag.versoepeling.gezichtTwijfelband ? { inTwijfelband: true } : {}) },
      ...(oudMrz && uitslag.versoepeling.naamLeesmarge ? { mrz: { ...oudMrz, naamKlopt: true, naamLeesmarge: true } } : {}),
      // de echte chip van hetzelfde document ging voor de OCR van de code (lib/onboarding/id-opnieuw.ts)
      ...(oudMrz && viaChip && oudMrz.naamKlopt !== true ? { mrz: { ...oudMrz, naamKlopt: true, naamViaChip: true } } : {}),
      ...(oudChip && viaChip ? { chip: { ...oudChip, andersDanFoto: false } } : {}),
    } as unknown as Prisma.InputJsonValue;
    await zetIdBeslissing({ id: rij.id, userId: rij.userId, documentType: rij.documentType, rawPayload: rij.rawPayload }, "approve", nieuw);
    goedgekeurd++;
    await recordAudit({
      category: "KYC",
      action: "kyc.auto_herbeoordeeld",
      severity: "info",
      actorUserId: opties.actorUserId,
      actorLabel: opties.actorUserId ? "user" : "system",
      summary: `${opties.actorEmail} liet een wachtende ID-controle opnieuw automatisch beoordelen: goedgekeurd (${via.join(", ") || "alle controles klopten"})`,
      targetType: "user",
      targetId: rij.userId,
    });
    runAfter(() => meldIdGeverifieerd(rij.userId));
  }

  const blijft = regels.filter((r) => r.besluit === "blijft").length;
  const overgeslagen = regels.filter((r) => r.besluit === "overslaan").length;
  const aantalGoed = regels.filter((r) => r.besluit === "goedkeuren").length;

  if (!opties.droog) {
    await recordAudit({
      category: "KYC",
      action: "kyc.opnieuw_beoordelen_ronde",
      severity: "info",
      actorUserId: opties.actorUserId,
      actorLabel: opties.actorUserId ? "user" : "system",
      summary: `${opties.actorEmail} liet de wachtende ID-controles opnieuw automatisch beoordelen: ${goedgekeurd} goedgekeurd, ${blijft} blijven wachten, ${overgeslagen} overgeslagen (van ${regels.length})`,
      targetType: opties.userId ? "user" : null,
      targetId: opties.userId ?? null,
      metadata: { gekeken: regels.length, goedgekeurd, blijft, overgeslagen, perReden },
    });
  }

  return { droog: opties.droog, gekeken: regels.length, goedgekeurd: opties.droog ? aantalGoed : goedgekeurd, blijft, overgeslagen, perReden, regels };
}
