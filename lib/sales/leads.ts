import { Prisma, type SalesLeadStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { AppError } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { announce } from "@/lib/voice/announce";
import { chatJson } from "@/lib/ai/client";
import { isKvkBaseEnabled, lookupCompany } from "@/lib/integrations/kvkbase";
import { LEAD_SCORE_SYSTEM } from "@/lib/sales/prompts";
import { behoudIntroContacten } from "@/lib/introducties/lead";

// ---------------------------------------------------------------------------
// Sales lead pipeline. Leads are created, optionally enriched from the
// Handelsregister, and scored (LLM with a heuristic fallback). Outreach lives
// in lib/sales/outreach.ts and is never sent autonomously.
// ---------------------------------------------------------------------------

export interface CreateLeadInput {
  companyName: string;
  kvkNumber?: string | undefined;
  contactName?: string | undefined;
  contactEmail?: string | undefined;
  contactPhone?: string | undefined;
  city?: string | undefined;
  sector?: string | undefined;
  source?: string | undefined;
  notes?: string | undefined;
  /** DB user id, or null when the recruiter motor created it. */
  createdById: string | null;
  /** Motor-velden */
  campaignId?: string | undefined;
  sourceUrl?: string | undefined;
  vacancySignal?: string | undefined;
  discoveredEmail?: string | undefined;
  /** Een score die al vaststaat (bv. een introductie door een gebruiker, lib/introducties); anders scoort de motor of een mens. */
  score?: number | undefined;
  scoreRationale?: string | undefined;
}

// Fases die de kanban-pijplijn mag zetten (slepen tussen kolommen).
const STAGE_STATUSES: SalesLeadStatus[] = ["NEW", "QUEUED", "REPLIED", "WON", "LOST"];

/** Verplaats een lead naar een pijplijn-fase (vanuit het kanban-bord). */
export async function setLeadStage(id: string, status: SalesLeadStatus, actorUserId: string) {
  if (!STAGE_STATUSES.includes(status)) throw AppError.validation("Ongeldige fase.");
  const lead = await prisma.salesLead.update({ where: { id }, data: { status } });
  await recordAudit({
    category: "SALES",
    action: "sales.lead.stage",
    actorUserId,
    summary: `Lead "${lead.companyName}" verplaatst naar fase ${status}`,
    targetType: "salesLead",
    targetId: id,
  });
  return lead;
}

export async function createLead(input: CreateLeadInput) {
  const lead = await prisma.salesLead.create({
    data: {
      companyName: input.companyName.trim(),
      kvkNumber: input.kvkNumber ?? null,
      contactName: input.contactName ?? null,
      contactEmail: input.contactEmail ?? null,
      contactPhone: input.contactPhone ?? null,
      city: input.city ?? null,
      sector: input.sector ?? null,
      source: input.source ?? "manual",
      notes: input.notes ?? null,
      createdById: input.createdById ?? null,
      campaignId: input.campaignId ?? null,
      sourceUrl: input.sourceUrl ?? null,
      vacancySignal: input.vacancySignal ?? null,
      discoveredEmail: input.discoveredEmail ?? null,
      ...(input.score !== undefined ? { score: input.score, scoreRationale: input.scoreRationale ?? null } : {}),
    },
  });
  await recordAudit({
    category: "SALES",
    action: "sales.lead.created",
    actorUserId: input.createdById,
    actorLabel: input.createdById ? "user" : "sales-ai",
    summary: `Sales lead aangemaakt: ${lead.companyName}`,
    targetType: "salesLead",
    targetId: lead.id,
  });
  void announce({
    text: `Nieuwe sales-lead binnengekomen: ${lead.companyName}${lead.city ? ` uit ${lead.city}` : ""}.`,
    category: "sales",
    source: "sales-ai",
  });
  return lead;
}

export interface ListLeadsFilter {
  status?: SalesLeadStatus;
  limit: number;
}

export async function listLeads(filter: ListLeadsFilter) {
  return prisma.salesLead.findMany({
    where: filter.status ? { status: filter.status } : {},
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: filter.limit,
    include: {
      outreach: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, status: true, subject: true, updatedAt: true },
      },
    },
  });
}

export async function getLead(id: string) {
  const lead = await prisma.salesLead.findUnique({
    where: { id },
    include: { outreach: { orderBy: { createdAt: "desc" } } },
  });
  if (!lead) throw AppError.notFound("Lead niet gevonden.");
  return lead;
}

/** Leads a specific field rep logged, newest first. */
export async function leadsByRep(userId: string, limit = 100) {
  return prisma.salesLead.findMany({
    where: { createdById: userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

/** Mark a lead as "account-uitnodiging verstuurd". */
export async function markLeadInvited(id: string, actorUserId: string, tenantId?: string | null) {
  const lead = await prisma.salesLead.update({
    where: { id },
    data: {
      status: "SENT",
      invitedAt: new Date(),
      ...(tenantId ? { invitedTenantId: tenantId } : {}),
      lastContactedAt: new Date(),
    },
  });
  await recordAudit({
    category: "SALES",
    action: "sales.lead.invited",
    actorUserId,
    actorLabel: "user",
    summary: `Account-uitnodiging verstuurd naar ${lead.companyName}`,
    targetType: "salesLead",
    targetId: id,
  });
  return lead;
}

const RETAIL_SBI_PREFIXES = ["47", "56", "49", "52", "53", "81", "82", "10", "55", "86", "88", "93"];

function heuristicScore(sector: string | null, sbiCodes: string[]): {
  score: number;
  rationale: string;
} {
  const hay = `${sector ?? ""} ${sbiCodes.join(" ")}`.toLowerCase();
  const hit =
    /retail|horeca|logistiek|winkel|supermarkt|events|zorg|schoonmaak|productie|magazijn|distributie/.test(
      hay,
    ) || sbiCodes.some((c) => RETAIL_SBI_PREFIXES.some((p) => c.startsWith(p)));
  return hit
    ? { score: 72, rationale: "Sector met piekbelasting en flexbehoefte (heuristiek)." }
    : { score: 38, rationale: "Weinig indicatie voor structurele flexbehoefte (heuristiek)." };
}

/** Enrich a lead from the Handelsregister when it carries a KVK number. */
export async function enrichLead(id: string, actorUserId: string | null) {
  const lead = await prisma.salesLead.findUnique({ where: { id } });
  if (!lead) throw AppError.notFound("Lead niet gevonden.");
  if (!lead.kvkNumber || !isKvkBaseEnabled()) {
    return lead;
  }

  const profile = await lookupCompany(lead.kvkNumber, { enrich: true });
  const updated = await prisma.salesLead.update({
    where: { id },
    data: {
      companyName: profile.legalName || lead.companyName,
      city: profile.address.city ?? lead.city,
      sector:
        profile.activities.find((a) => a.isMain)?.description ?? lead.sector,
      status: lead.status === "NEW" ? "ENRICHED" : lead.status,
      enrichmentJson: {
        // de contacten van een introductie (lib/introducties/lead.ts) blijven staan; de rest vervangt de KVK
        ...behoudIntroContacten(lead.enrichmentJson),
        legalForm: profile.legalForm,
        sbiCodes: profile.sbiCodes,
        employeeCount: profile.employeeCount,
        isActive: profile.isActive,
      } as unknown as Prisma.InputJsonValue,
    },
  });
  await recordAudit({
    category: "SALES",
    action: "sales.lead.enriched",
    actorUserId,
    actorLabel: actorUserId ? "user" : "sales-ai",
    summary: `Lead verrijkt via KVKBase: ${updated.companyName}`,
    targetType: "salesLead",
    targetId: id,
  });
  return updated;
}

/** Score a lead's fit (LLM, heuristic fallback). */
export async function scoreLead(id: string, actorUserId: string | null) {
  const lead = await prisma.salesLead.findUnique({ where: { id } });
  if (!lead) throw AppError.notFound("Lead niet gevonden.");

  const enrichment = (lead.enrichmentJson ?? {}) as {
    sbiCodes?: string[];
    employeeCount?: number | null;
    legalForm?: string | null;
  };
  const sbiCodes = enrichment.sbiCodes ?? [];

  let score: number;
  let rationale: string;
  try {
    const out = await chatJson<{ score: number; rationale: string }>({
      messages: [
        { role: "system", content: LEAD_SCORE_SYSTEM },
        {
          role: "user",
          content: JSON.stringify({
            companyName: lead.companyName,
            city: lead.city,
            sector: lead.sector,
            legalForm: enrichment.legalForm ?? null,
            employeeCount: enrichment.employeeCount ?? null,
            sbiCodes,
          }),
        },
      ],
      temperature: 0,
      maxTokens: 200,
      retry: false,
      // een naam, zodat de gratis rij als reserve mag antwoorden (lib/ai/ketting.ts magViaKetting): alleen bedrijfsgegevens
      purpose: "sales-lead-score",
    });
    score = Math.max(0, Math.min(100, Math.round(out.score)));
    rationale = String(out.rationale).slice(0, 400);
  } catch (err) {
    logger.warn("lead scoring fell back to heuristic", {
      error: (err as Error).message,
    });
    ({ score, rationale } = heuristicScore(lead.sector, sbiCodes));
  }

  const updated = await prisma.salesLead.update({
    where: { id },
    data: { score, scoreRationale: rationale },
  });
  await recordAudit({
    category: "SALES",
    action: "sales.lead.scored",
    actorUserId,
    actorLabel: actorUserId ? "user" : "sales-ai",
    summary: `Lead ${updated.companyName} gescoord: ${score}/100`,
    targetType: "salesLead",
    targetId: id,
    metadata: { score },
  });
  return updated;
}
