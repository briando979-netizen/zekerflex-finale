// ---------------------------------------------------------------------------
// De gezichtscontrole straks vanzelf opnieuw (17 dec 2026, eigenaar: een controle rond een uitrol kwam bij een mens, met de
// melding dat het gezicht "niet lijkt"). De gezichtscontrole draait in de app zelf (lib/kyc/gezicht, geen Ollama, geen
// externe dienst), maar tijdens een uitrol of een tekort aan geheugen kan hij even niet draaien. Dat geeft `technisch: true`
// en nooit een oordeel over de persoon. Zo'n controle wacht dan bij een mens met de tekst "we proberen het straks vanzelf
// opnieuw". Deze taak maakt dat waar: elke 15 minuten (de bestaande taak /api/internal/kyc/chip-opruimen) haalt hij de
// wachtende controles op waarvan de gezichtscontrole niet kon draaien, doet de vergelijking nog eens op de bewaarde foto's
// (lib/onboarding/verify.ts bewaart de upload-id's 30 dagen) en beoordeelt de controle opnieuw met de regels van nu
// (lib/onboarding/id-opnieuw-server.ts). Klopt alles, dan keurt de automaat goed (met een aantekening in het auditlogboek);
// zo niet, dan blijft het bij een mens, nu met de echte redenen in plaats van "gezichtscontrole niet beschikbaar".
// Hooguit LATER_MAX_POGINGEN keer en alleen binnen LATER_MAX_UREN na de controle: zo blijft een blijvend probleem
// (modellen ontbreken) niet eindeloos draaien. Afwijzen doet deze taak nooit.
// ---------------------------------------------------------------------------

import { KycStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { featureEnabled } from "@/lib/flags";
import { readUpload } from "@/lib/storage/local";
import { gezichtControle, type GezichtControle } from "@/lib/kyc/gezicht/controle";
import { GEZICHT_DREMPEL } from "@/lib/kyc/gezicht/vergelijk";
import { opnieuwBeoordelen } from "@/lib/onboarding/id-opnieuw-server";

export const LATER_MAX_POGINGEN = 3;
export const LATER_MAX_UREN = 48;
/** hooguit zoveel controles per ronde: de gezichtsmodellen kosten geheugen en de taak draait in de app zelf */
export const LATER_MAX_PER_RONDE = 5;

export interface LaterRapport {
  gekeken: number;
  /** de gezichtscontrole draaide nu wel */
  opgelost: number;
  /** nog steeds niet beschikbaar (blijft wachten, volgende ronde opnieuw) */
  nogNiet: number;
  goedgekeurd: number;
}

const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

/** Heeft deze bewaarde controle een gezichtscontrole die niet kon draaien, en is er nog een poging over? */
export function wachtOpGezichtLater(rawPayload: unknown, aangemaakt: Date, nu: Date): boolean {
  const gezicht = obj(obj(rawPayload)?.gezicht);
  if (!gezicht || gezicht.technisch !== true) return false;
  if (nu.getTime() - aangemaakt.getTime() > LATER_MAX_UREN * 3_600_000) return false;
  const later = obj(obj(rawPayload)?.gezichtLater);
  const pogingen = typeof later?.pogingen === "number" ? later.pogingen : 0;
  return pogingen < LATER_MAX_POGINGEN;
}

/** De regels van de controle (rawPayload.checks) met de nieuwe uitslag van het gezicht en de beweging. */
export function werkControlesBij(checks: unknown, nieuw: GezichtControle): unknown[] {
  const lijst = Array.isArray(checks) ? [...checks] : [];
  const zet = (label: string, regel: { label: string; ok: boolean; detail: string; intern?: boolean }) => {
    const i = lijst.findIndex((c) => obj(c)?.label === label);
    if (i >= 0) lijst[i] = regel;
    else lijst.push(regel);
  };
  zet("Gezicht komt overeen met de pasfoto op het document (gezichtscontrole)", {
    label: "Gezicht komt overeen met de pasfoto op het document (gezichtscontrole)",
    ok: nieuw.oordeel === "zelfde",
    detail: nieuw.reden,
  });
  if (nieuw.score !== null) {
    zet("Gezichtsgelijkenis (score)", {
      label: "Gezichtsgelijkenis (score)",
      intern: true,
      ok: true,
      detail: `${Math.round(nieuw.score * 100)}% (zeker vanaf ${Math.round(GEZICHT_DREMPEL.zeker * 100)}%, aannemelijk vanaf ${Math.round(GEZICHT_DREMPEL.mogelijk * 100)}%). Opnieuw gemeten nadat de gezichtscontrole eerst niet beschikbaar was. Er wordt geen gezichtsprofiel bewaard, alleen deze score.`,
    });
  }
  zet("Hoofd gedraaid op de tweede selfie (bewegingscontrole)", {
    label: "Hoofd gedraaid op de tweede selfie (bewegingscontrole)",
    ok: nieuw.beweging.oordeel === "ok",
    detail: nieuw.beweging.reden,
  });
  return lijst;
}

/** De bewaarde gezichtsuitslag met de nieuwe meting; de live reeks (alleen getallen) blijft, de rest vervangt de oude. */
export function werkGezichtBij(oud: unknown, nieuw: GezichtControle): Record<string, unknown> {
  const o = obj(oud) ?? {};
  return {
    oordeel: nieuw.oordeel,
    score: nieuw.score,
    technisch: nieuw.technisch,
    ...(nieuw.probleem ? { probleem: nieuw.probleem } : {}),
    automatisch: false,
    ms: nieuw.ms,
    ...(nieuw.verbeterd ? { verbeterd: true } : {}),
    ...(typeof nieuw.scoreBasis === "number" ? { scoreBasis: Math.round(nieuw.scoreBasis * 1000) / 1000 } : {}),
    ...(typeof nieuw.scoreTweedeSelfie === "number" ? { scoreTweedeSelfie: Math.round(nieuw.scoreTweedeSelfie * 1000) / 1000 } : {}),
    grijs: true,
    beweging: { oordeel: nieuw.beweging.oordeel, verschil: nieuw.beweging.verschil },
    ...(o.reeks ? { reeks: o.reeks } : {}),
  };
}

/** Eén ronde: zie de uitleg bovenaan. Nooit een fout naar buiten: de taak waarin dit draait doet ook ander opruimwerk. */
export async function herhaalGezichtControles(nu: Date = new Date()): Promise<LaterRapport> {
  const rapport: LaterRapport = { gekeken: 0, opgelost: 0, nogNiet: 0, goedgekeurd: 0 };
  // zonder de schakelaar voor de automatische gezichtscontrole keurt de automaat niets goed: dan ook niet opnieuw meten
  if (!(await featureEnabled("id-gezicht-automatisch").catch(() => false))) return rapport;

  const rijen = await prisma.identityVerification.findMany({
    where: {
      provider: "AI_LOCAL",
      decisionStatus: "in_review",
      status: KycStatus.PENDING,
      user: { kycStatus: KycStatus.PENDING },
      createdAt: { gte: new Date(nu.getTime() - LATER_MAX_UREN * 3_600_000) },
      // een JSON-filter op het veld dat de controle bewaarde: alleen controles waarvan de gezichtscontrole niet kon draaien
      rawPayload: { path: ["gezicht", "technisch"], equals: true },
    },
    select: { id: true, userId: true, createdAt: true, rawPayload: true },
    orderBy: { createdAt: "asc" },
    take: LATER_MAX_PER_RONDE,
  });

  const verbeterd = await featureEnabled("id-gezicht-verbeterd").catch(() => false);

  for (const rij of rijen) {
    if (!wachtOpGezichtLater(rij.rawPayload, rij.createdAt, nu)) continue;
    rapport.gekeken++;
    const raw = obj(rij.rawPayload) ?? {};
    const oudLater = obj(raw.gezichtLater);
    const pogingen = (typeof oudLater?.pogingen === "number" ? oudLater.pogingen : 0) + 1;
    const ids = obj(raw.uploadIds);
    const front = typeof ids?.front === "string" ? ids.front : null;
    const selfie = typeof ids?.selfie === "string" ? ids.selfie : null;
    const selfie2 = typeof ids?.selfie2 === "string" ? ids.selfie2 : null;

    let nieuw: GezichtControle | null = null;
    try {
      if (front && selfie) {
        const [f, s, s2] = await Promise.all([readUpload(front), readUpload(selfie), selfie2 ? readUpload(selfie2).catch(() => null) : Promise.resolve(null)]);
        nieuw = await gezichtControle(f.bytes, s.bytes, s2 ? s2.bytes : undefined, { verbeterd });
      }
    } catch (err) {
      // geen foto's meer of weer een storing: een poging minder, de controle blijft bij een mens
      logger.warn("gezicht-later: opnieuw meten mislukt", { error: (err as Error).message });
    }

    if (!nieuw || nieuw.technisch) {
      rapport.nogNiet++;
      const bijgewerkt = { ...raw, gezichtLater: { pogingen, laatst: nu.toISOString() } } as unknown as Prisma.InputJsonValue;
      await prisma.identityVerification.update({ where: { id: rij.id }, data: { rawPayload: bijgewerkt } });
      continue;
    }

    rapport.opgelost++;
    const bijgewerkt = {
      ...raw,
      gezicht: werkGezichtBij(raw.gezicht, nieuw),
      checks: werkControlesBij(raw.checks, nieuw),
      gezichtLater: { pogingen, laatst: nu.toISOString(), opgelost: true },
    } as unknown as Prisma.InputJsonValue;
    await prisma.identityVerification.update({
      where: { id: rij.id },
      data: { rawPayload: bijgewerkt, ...(nieuw.score !== null ? { faceMatchScore: nieuw.score } : {}) },
    });
    // en nu de controle met de nieuwe uitslag nog eens langs de regels: goed als alles klopt, anders de echte redenen bijwerken
    const uitslag = await opnieuwBeoordelen({
      droog: false,
      userId: rij.userId,
      actorUserId: null,
      actorEmail: "ZekerFlex (de gezichtscontrole was eerst even niet beschikbaar)",
      nu,
      werkRedenenBij: true,
    });
    rapport.goedgekeurd += uitslag.goedgekeurd;
  }
  return rapport;
}
