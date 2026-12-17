// ---------------------------------------------------------------------------
// Een wachtende ID-controle goed- of afkeuren: de database-kant (gedeeld door de knoppen bij een gebruiker,
// app/api/admin/gebruikers/[id]/identiteit/[checkId], en "Opnieuw automatisch beoordelen", lib/onboarding/id-opnieuw-server.ts).
// Eén plek, zodat een goedkeuring door de automaat precies hetzelfde doet als een goedkeuring met de hand: de controle en
// het account op geverifieerd, en het identiteitsbewijs bij de documenten van de werker.
// ---------------------------------------------------------------------------

import { ComplianceDocKind, ComplianceDocStatus, KycStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface IdControleRij {
  id: string;
  userId: string;
  documentType: string | null;
  rawPayload: unknown;
}

/**
 * Zet de beslissing op de controle en het account. `rawPayloadNieuw` vervangt (in dezelfde transactie) de bewaarde uitslag,
 * bijvoorbeeld met de aantekening dat de automaat hem opnieuw beoordeelde. Geeft de nieuwe status terug.
 */
export async function zetIdBeslissing(check: IdControleRij, decision: "approve" | "reject", rawPayloadNieuw?: Prisma.InputJsonValue): Promise<KycStatus> {
  const newStatus = decision === "approve" ? KycStatus.VERIFIED : KycStatus.REJECTED;

  await prisma.$transaction(async (tx) => {
    await tx.identityVerification.update({
      where: { id: check.id },
      data: { status: newStatus, verifiedAt: decision === "approve" ? new Date() : null, ...(rawPayloadNieuw !== undefined ? { rawPayload: rawPayloadNieuw } : {}) },
    });
    await tx.user.update({ where: { id: check.userId }, data: { kycStatus: newStatus } });
    // Same document the self-serve flow auto-fills from the front photo —
    // keep it in sync so ComplianceDocsPanel doesn't keep showing
    // "uploaded" once an admin has actually approved the identity check.
    // Foto's van een tweede toestel ("verder op je telefoon", review 2 H1-bis) staan nog niet
    // bij de documenten van de werker: de voorkant komt er pas nu bij, goedgekeurd.
    const ruw = (check.rawPayload ?? {}) as { viaTweedeToestel?: unknown; uploadIds?: { front?: unknown } };
    const voorkant = ruw.viaTweedeToestel === true && typeof ruw.uploadIds?.front === "string" ? ruw.uploadIds.front : null;
    if (check.documentType !== "DRIVERS_LICENSE" && voorkant) {
      if (decision === "approve") {
        await tx.complianceDocument.deleteMany({ where: { userId: check.userId, kind: ComplianceDocKind.ID } });
        await tx.complianceDocument.create({
          data: { userId: check.userId, kind: ComplianceDocKind.ID, uploadId: voorkant, status: ComplianceDocStatus.APPROVED },
        });
      } else {
        // eerder goedgekeurd en nu toch afgewezen: de voorkant weer weg bij de documenten
        await tx.complianceDocument.deleteMany({ where: { userId: check.userId, uploadId: voorkant } });
      }
    } else if (check.documentType !== "DRIVERS_LICENSE") {
      await tx.complianceDocument.updateMany({
        where: { userId: check.userId, kind: ComplianceDocKind.ID, status: ComplianceDocStatus.UPLOADED },
        data: { status: decision === "approve" ? ComplianceDocStatus.APPROVED : ComplianceDocStatus.REJECTED },
      });
    }
  });

  return newStatus;
}
