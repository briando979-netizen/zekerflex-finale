import { InvoiceStatus, InvoiceType, ShiftStatus, TimesheetStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { sendMail } from "@/lib/mail";
import { mailTaalVoorWerker } from "@/lib/mail/taal";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { factuurIngetrokkenEmail } from "@/lib/mail/werker/factuur-ingetrokken";
import { getStripeClient } from "@/lib/billing/stripe";
import { trekClaimIn } from "@/lib/claims/store";
import { logger } from "@/lib/logger";

// ---------------------------------------------------------------------------
// Annuleringsfacturen intrekken die er ten onrechte kwamen (16 dec 2026). Een werker kreeg een factuur van 50% voor een klus
// die het bedrijf zelf al had geannuleerd: het herstel in "Mijn werk" (lib/matching/heal.ts) zette de toewijzing steeds terug,
// zodat afzeggen niet lukte, en de late afzegging gaf daarna een claim. Dit trekt per factuurnummer de factuur in (status
// CANCELLED, de Stripe-betaallink dicht) en de claim (withdrawn), met een regel in het auditlog en, als gevraagd, een mail aan
// de werker in zijn eigen taal. Een betaalde factuur blijft staan (die vraagt een terugbetaling).
// Daarnaast (opruimen): toewijzingen die nog actief staan op een klus die het bedrijf annuleerde, worden alsnog geannuleerd
// zoals het bedrijf dat deed; hun lege urenbriefjes (concept) gaan weg.
// ---------------------------------------------------------------------------

export interface IntrekUitslag {
  nummer: string;
  uitkomst: "niet-gevonden" | "al-geannuleerd" | "betaald" | "in-te-trekken" | "ingetrokken";
  betaallinkDicht?: boolean;
  claimIngetrokken?: boolean;
  gemaild?: boolean;
}

export interface IntrekInvoer {
  nummers: string[];
  verstuur: boolean;
  /** factuurnummers waarvan de werker een mail krijgt */
  mailen: string[];
  reden: string;
  opruimen: boolean;
}

const euro = (cents: number) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(cents / 100);

async function sluitBetaallink(sessieId: string): Promise<"dicht" | "betaald" | "al-dicht" | "fout"> {
  try {
    const stripe = getStripeClient();
    const s = await stripe.checkout.sessions.retrieve(sessieId);
    if (s.payment_status === "paid") return "betaald";
    if (s.status !== "open") return "al-dicht";
    await stripe.checkout.sessions.expire(sessieId);
    return "dicht";
  } catch (e) {
    logger.warn("factuur-intrekken: betaallink sluiten mislukt", { soort: e instanceof Error ? e.name : "onbekend" });
    return "fout";
  }
}

export async function trekFacturenIn(i: IntrekInvoer): Promise<{ facturen: IntrekUitslag[]; opgeruimd: number; urenWeg: number }> {
  const facturen: IntrekUitslag[] = [];
  for (const nummer of i.nummers) {
    const inv = await prisma.invoice.findFirst({
      where: { number: nummer, type: InvoiceType.CANCELLATION_PENALTY },
      select: { id: true, status: true, paidAt: true, totalCents: true, claimId: true, recipientFreelancerId: true, stripeCheckoutSessionId: true, lines: { select: { description: true }, take: 1 } },
    });
    if (!inv) { facturen.push({ nummer, uitkomst: "niet-gevonden" }); continue; }
    if (inv.status === InvoiceStatus.CANCELLED) { facturen.push({ nummer, uitkomst: "al-geannuleerd" }); continue; }
    if (inv.status === InvoiceStatus.PAID || inv.paidAt) { facturen.push({ nummer, uitkomst: "betaald" }); continue; }
    if (!i.verstuur) { facturen.push({ nummer, uitkomst: "in-te-trekken" }); continue; }

    let betaallinkDicht = true;
    if (inv.stripeCheckoutSessionId) {
      const r = await sluitBetaallink(inv.stripeCheckoutSessionId);
      if (r === "betaald") { facturen.push({ nummer, uitkomst: "betaald" }); continue; }
      betaallinkDicht = r !== "fout";
    }
    await prisma.invoice.update({ where: { id: inv.id }, data: { status: InvoiceStatus.CANCELLED } });
    const claim = inv.claimId ? await trekClaimIn(inv.claimId, i.reden) : null;
    await recordAudit({
      category: "BILLING",
      action: "claim.invoice_withdrawn",
      severity: "warning",
      summary: `Annuleringsfactuur ${nummer} (${euro(inv.totalCents)}) ingetrokken: ${i.reden}`.slice(0, 500),
      actorLabel: "system",
      targetType: "invoice",
      targetId: inv.id,
      metadata: { nummer, claimIngetrokken: Boolean(claim), betaallinkDicht },
    });

    let gemaild = false;
    if (i.mailen.includes(nummer) && inv.recipientFreelancerId) {
      const f = await prisma.freelancerProfile.findUnique({
        where: { id: inv.recipientFreelancerId },
        select: { userId: true, user: { select: { email: true, fullName: true, disabledAt: true } } },
      });
      if (f && !f.user.disabledAt && !isReservedTestAddress(f.user.email)) {
        const taal = await mailTaalVoorWerker(f.userId);
        const klus = claim?.shiftTitle ?? (inv.lines[0]?.description.match(/"([^"]+)"/)?.[1] ?? "");
        const mail = factuurIngetrokkenEmail(f.user.fullName, taal, { nummer, bedrag: euro(inv.totalCents), klus });
        const r = await sendMail({ ...mail, to: f.user.email }).catch(() => ({ delivered: false }));
        gemaild = Boolean(r.delivered);
      }
    }
    facturen.push({ nummer, uitkomst: "ingetrokken", betaallinkDicht, claimIngetrokken: Boolean(claim), gemaild });
  }

  // opruimen: actieve toewijzingen op een door het bedrijf geannuleerde klus
  let opgeruimd = 0;
  let urenWeg = 0;
  const rest = await prisma.shiftAssignment.findMany({
    where: { cancelledAt: null, shift: { status: ShiftStatus.CANCELLED } },
    select: { id: true, timesheet: { select: { id: true, status: true } } },
    take: 200,
  });
  if (!i.opruimen || !i.verstuur) return { facturen, opgeruimd: rest.length, urenWeg: rest.filter((a) => a.timesheet?.status === TimesheetStatus.DRAFT).length };
  for (const a of rest) {
    await prisma.$transaction(async (tx) => {
      await tx.shiftAssignment.update({
        where: { id: a.id },
        data: { cancelledAt: new Date(), cancelReason: "Geannuleerd door opdrachtgever (opgeruimd na de herstelfout van 16 dec 2026)" },
      });
      if (a.timesheet && a.timesheet.status === TimesheetStatus.DRAFT) {
        await tx.timesheet.delete({ where: { id: a.timesheet.id } });
        urenWeg++;
      }
    });
    opgeruimd++;
  }
  if (opgeruimd > 0) {
    await recordAudit({
      category: "MATCHING",
      action: "assignment.cleanup_cancelled_shift",
      summary: `${opgeruimd} toewijzing(en) op door het bedrijf geannuleerde klussen alsnog geannuleerd (${urenWeg} lege urenbriefjes weg)`,
      actorLabel: "system",
      metadata: { opgeruimd, urenWeg },
    });
  }
  return { facturen, opgeruimd, urenWeg };
}
