"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasRole, requirePrincipal, requireRole } from "@/lib/auth";
import { zetKlusAutoAccept } from "@/lib/shifts/auto-accept";
import { isPoolVanBedrijf } from "@/lib/pools/store";
import { getOrgProfileExtra } from "@/lib/profile/store";
import { leesKostenplaatsen, schoonKostenplaats } from "@/lib/werkgever/kostenplaatsen-kern";
import { voegKostenplaatsToeVoor } from "@/lib/werkgever/kostenplaatsen";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { MIN_SHIFT_RATE_CENTS } from "@/lib/shifts/create";
import { listCounterOffers, setOfferStatus } from "@/lib/offers/store";
import { applyToShift } from "@/lib/matching/apply";
import { isWerkerNietKlaar } from "@/lib/fiscal/werker-niet-klaar";
import { getDict } from "@/lib/i18n/server";
import { fmt, nl as nlDict } from "@/lib/i18n/dictionaries";
import { ensureDirectThread, postMessage } from "@/lib/messaging/store";
import { recordAudit } from "@/lib/audit";
import { runMatchingForShift } from "@/lib/matching/engine";
import { statusNaHeropenen } from "@/lib/werkgever/heropenen-kern";
import { notifyFollowersOfShifts } from "@/lib/worker/follows";
import { notifyJobAlerts } from "@/lib/matching/job-alerts";
import { repeatWithSameTeam } from "@/lib/shifts/repeat";
import { runAfter } from "@/lib/run-after";
import { logger } from "@/lib/logger";
import { maybeSweepWorkerPushes, pushOfferDeclined } from "@/lib/notifications/worker-push";
import { userLocales } from "@/lib/i18n/worker-locale";
import { uitgekozenEmailT } from "@/lib/mail/werker/uitgekozen";
import { sendMail } from "@/lib/mail";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { decideClaim, existingClaimFor, fileClaim } from "@/lib/claims/store";
import { issueClaimInvoice } from "@/lib/claims/billing";
import { klusWaardeCents, vergoedingBijAfzeggen, vergoedingCents } from "@/lib/claims/bedrijf-afzeggen";
import { vergoedingenGelden } from "@/lib/claims/zzp-klus";
import { chatNamensBedrijf, resolveShiftContact } from "@/lib/messaging/contacts";
import { pushWhen, pushDayMonth } from "@/lib/i18n/worker-push";
import { findOverlappingShift, overlapMessageOther, overlapWhen } from "@/lib/shifts/worker-overlap";
import { jongerenDieNietPassen } from "@/lib/jongeren/poort";
import { shiftLengthProblem } from "@/lib/shifts/shift-length";
import { amsterdamDayKey, parseAmsterdamLocal } from "@/lib/time/amsterdam";
import { haalVanReservebank, zetOpReservebank } from "@/lib/reservebank/store";
import { reservebankOpen, reservebankToegang } from "@/lib/reservebank/kern";
import { isTenantVerified } from "@/lib/company/verified";
import { BEDRIJF_NOG_NIET_GECONTROLEERD, NOG_NIET_GECONTROLEERD_TEKST, bedrijfMagDoen } from "@/lib/company/gecontroleerd";
import { belgieKiesReden, isBelgischeKlus } from "@/lib/belgie/klus-kern";
import { BELGIE_ONDERGRENS_CENTS, belgischLoonOordeel, belgischMinimumCents } from "@/lib/belgie/lonen";
import { minimumloonTekst, sectorMinimumTekst, tariefgrensCents, tariefgrensTekst, zzpMinimumCents, zzpOndergrens } from "@/lib/zzp/tariefgrens";
import { sectorMinimumAan, tariefgrensAan } from "@/lib/zzp/tariefgrens-server";
import { shiftCategory } from "@/lib/shifts/category";
import { leesBelgieKlusVoor } from "@/lib/belgie/klus";
import { betaaldeMinuten, eerderKlaar, type NaarHuisReden } from "@/lib/timesheets/naar-huis";
import { leesNaarHuis, zetNaarHuis } from "@/lib/timesheets/naar-huis-server";

/** Een herkenbare reden: bij een klus in België kiest het bedrijf pas iemand na de soort contract en zijn bevestiging. */
const BELGIE_EERST_BEVESTIGEN = "BELGIE_EERST_BEVESTIGEN";

export interface OfferResponse {
  ok: boolean;
  message: string;
  /** een herkenbare reden als de actie niet mag, bv. BEDRIJF_NOG_NIET_GECONTROLEERD: het scherm toont dan "Nog een paar laatste checks" */
  code?: string;
}

async function assertOwnsShift(shiftId: string) {
  const principal = await requirePrincipal();
  requireRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");
  const scope = await resolveEmployerScope(principal);
  const scopeWhere = scope.branchIds ? { id: { in: scope.branchIds } } : { tenantId: { in: scope.tenantIds } };
  const shift = await prisma.shift.findFirst({
    where: { AND: [{ id: shiftId }, { branch: scopeWhere }] },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      visibility: true,
      startsAt: true,
      endsAt: true,
      breakMinutes: true,
      hourlyRateCents: true,
      positions: true,
      viaUitzendbureau: true,
      kostenplaats: true,
      annuleerUren: true,
      branch: { select: { id: true, name: true, tenantId: true, postalCode: true } },
      assignments: {
        where: { cancelledAt: null },
        select: { id: true, freelancer: { select: { id: true, userId: true, user: { select: { fullName: true } } } } },
      },
    },
  });
  if (!shift) throw AppError.forbidden("Je hebt geen toegang tot deze dienst.");
  return { principal, shift };
}

// a datetime-local value from the edit form ("2026-11-05T09:00", Dutch wall-clock) or a full ISO string
const whenSchema = z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/));

const updateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  dresscode: z.string().trim().max(500).optional(),
  extraInfo: z.string().trim().max(1000).optional(),
  startsAt: whenSchema.optional(),
  endsAt: whenSchema.optional(),
  breakMinutes: z.number().int().min(0).max(240).optional(),
  hourlyRateCents: z
    .number()
    .int()
    .min(MIN_SHIFT_RATE_CENTS, {
      message: `Het minimum uurtarief is € ${(MIN_SHIFT_RATE_CENTS / 100).toFixed(2).replace(".", ",")}`,
    })
    .max(50000)
    .optional(),
  positions: z.number().int().min(1).max(50).optional(),
  /** kostenplaats / PO-nummer (lib/werkgever/kostenplaatsen.ts); "" = geen. Een nieuwe naam komt eerst op de lijst (alleen beheerders). */
  kostenplaats: z.string().max(200).optional(),
  /** "Favorieten automatisch accepteren" (lib/shifts/auto-accept.ts): aan of uit, voor alle favorieten (poolId null) of één groep */
  autoAccept: z.object({ aan: z.boolean(), poolId: z.string().min(1).max(64).nullable() }).optional(),
});
/** Een klus in België (lib/belgie/klus-kern.ts): de Nederlandse ondergrens geldt daar niet; de Belgische regel volgt hieronder. */
const updateSchemaBelgie = updateSchema.extend({
  hourlyRateCents: z
    .number()
    .int()
    .min(BELGIE_ONDERGRENS_CENTS, { message: `Het minimum uurtarief is € ${(BELGIE_ONDERGRENS_CENTS / 100).toFixed(2).replace(".", ",")}` })
    .max(50000)
    .optional(),
});

/** Employer edits an open dienst. Locked once it is filled / in progress. */
export async function updateShiftAction(
  shiftId: string,
  input: z.infer<typeof updateSchema>,
): Promise<OfferResponse> {
  try {
    const p = await requirePrincipal();
    const { shift } = await assertOwnsShift(shiftId);
    const belgisch = isBelgischeKlus(shift.branch.postalCode);
    const parsed = (belgisch ? updateSchemaBelgie : updateSchema).parse(input);
    // een klus in België: het uurloon volgt de soort contract (lib/belgie/lonen.ts), zoals bij het plaatsen
    if (belgisch && parsed.hourlyRateCents !== undefined) {
      const klus = await leesBelgieKlusVoor(shift.id);
      const oordeel = belgischLoonOordeel({ soort: klus.soort, horeca: klus.horeca, uurloonCents: parsed.hourlyRateCents, dag: amsterdamDayKey(shift.startsAt) });
      if (oordeel.blokkade) {
        return { ok: false, message: fmt((await getDict()).belgie.loonTeLaag, { min: eur(oordeel.minimumCents) }) };
      }
    }

    // de tariefgrens voor zzp-klussen (lib/zzp/tariefgrens.ts): het tarief van een bestaande zzp-klus kan niet naar onder de grens;
    // een uitzendklus niet naar onder het wettelijk minimumloon (26 dec 2026)
    if (parsed.hourlyRateCents !== undefined && parsed.hourlyRateCents < shift.hourlyRateCents) {
      const dag = amsterdamDayKey(parsed.startsAt ? parseAmsterdamLocal(parsed.startsAt) : shift.startsAt);
      // staat de tariefgrens uit, dan geldt het minimum van de sector (10 dec 2026), met de titel zoals hij na het opslaan is
      const sector = shiftCategory(parsed.title ?? shift.title, null);
      const [aan, sectorAan] = await Promise.all([tariefgrensAan(), sectorMinimumAan()]);
      const onder = zzpOndergrens({ aan, sectorAan, sector: sector.key, viaUitzendbureau: shift.viaUitzendbureau, belgisch, basisCents: MIN_SHIFT_RATE_CENTS, dag });
      if (parsed.hourlyRateCents < onder.cents) {
        if (onder.soort === "grens") return { ok: false, message: tariefgrensTekst(tariefgrensCents(dag)) };
        if (onder.soort === "sector") return { ok: false, message: sectorMinimumTekst(sector.key === "algemeen" ? "dit werk" : sector.label, onder.cents) };
        if (onder.soort === "minimumloon") return { ok: false, message: minimumloonTekst(onder.cents) };
      }
    }

    if (!["DRAFT", "OPEN", "MATCHING", "PARTIALLY_FILLED"].includes(shift.status)) {
      return { ok: false, message: "Deze dienst kan niet meer worden aangepast (al bezet of gestart)." };
    }
    const starts = parsed.startsAt ? parseAmsterdamLocal(parsed.startsAt) : shift.startsAt;
    const ends = parsed.endsAt ? parseAmsterdamLocal(parsed.endsAt) : shift.endsAt;
    if (ends <= starts) return { ok: false, message: "Einde moet na de start liggen." };
    const lengthProblem = shiftLengthProblem({
      startsAt: starts,
      endsAt: ends,
      breakMinutes: parsed.breakMinutes ?? shift.breakMinutes,
      viaUitzendbureau: shift.viaUitzendbureau,
    });
    if (lengthProblem) return { ok: false, message: lengthProblem };
    if (parsed.positions !== undefined && parsed.positions < shift.assignments.length) {
      return { ok: false, message: `Er zijn al ${shift.assignments.length} krachten aangenomen.` };
    }

    // Moving the time of a dienst people are already booked on: it may not land
    // on another booking of theirs (lib/shifts/worker-overlap), without saying where.
    const timesChanged = starts.getTime() !== shift.startsAt.getTime() || ends.getTime() !== shift.endsAt.getTime();
    if (timesChanged && shift.assignments.length) {
      let clashes = 0;
      for (const a of shift.assignments) {
        if (await findOverlappingShift(prisma, a.freelancer.id, { shiftId: shift.id, startsAt: starts, endsAt: ends })) clashes += 1;
      }
      if (clashes) {
        return {
          ok: false,
          message: `Op het nieuwe tijdstip werkt ${clashes === 1 ? "een van je ingeplande krachten" : `${clashes} van je ingeplande krachten`} al elders. Kies een ander tijdstip of overleg eerst met ${clashes === 1 ? "die kracht" : "hen"}.`,
        };
      }
    }

    // Staat er een jongere onder de 18 op deze dienst (lib/jongeren/poort.ts), dan moeten de nieuwe tijden en de nieuwe
    // pauze ook voor hem binnen de wet passen; anders eerst overleggen of iemand anders inplannen.
    const nieuwePauze = parsed.breakMinutes ?? shift.breakMinutes;
    if ((timesChanged || nieuwePauze !== shift.breakMinutes) && shift.assignments.length) {
      const jong = await jongerenDieNietPassen(shift.id, { startsAt: starts, endsAt: ends, breakMinutes: nieuwePauze });
      if (jong) {
        return { ok: false, message: "Op deze dienst staat iemand onder de 18. De nieuwe tijden of pauze passen niet binnen de wettelijke regels voor die leeftijd. Kies andere tijden." };
      }
    }

    // kostenplaats (9 dec 2026), na alle andere controles omdat een nieuwe naam meteen op de lijst komt: de huidige, een naam
    // van de lijst, of een nieuwe naam; die komt dan eerst op de lijst van het bedrijf (Instellingen → Kostenplaatsen), en dat
    // mag alleen een beheerder, zoals daar. Eerst de groep voor automatisch accepteren: alleen een groep van dit bedrijf.
    const tenantId = shift.branch.tenantId;
    if (parsed.autoAccept?.aan && parsed.autoAccept.poolId && !(await isPoolVanBedrijf(tenantId, parsed.autoAccept.poolId))) {
      return { ok: false, message: (await getDict()).newShiftForm.autoAcceptGroepWeg };
    }
    let kostenplaats: string | null | undefined;
    if (parsed.kostenplaats !== undefined) {
      const naam = schoonKostenplaats(parsed.kostenplaats);
      if (!naam) kostenplaats = null;
      else if (naam === shift.kostenplaats) kostenplaats = naam;
      else {
        const lijst = leesKostenplaatsen((await getOrgProfileExtra(tenantId)).costCentres);
        const bekend = lijst.find((u) => u.toLocaleLowerCase("nl-NL") === naam.toLocaleLowerCase("nl-NL"));
        if (bekend) kostenplaats = bekend;
        else {
          const n = (await getDict()).newShiftForm;
          if (!hasRole(p, "HQ_ADMIN", "PLATFORM_ADMIN")) return { ok: false, message: n.kostenplaatsAlleenBeheer };
          const toegevoegd = await voegKostenplaatsToeVoor(tenantId, naam);
          if (!toegevoegd.ok) {
            return { ok: false, message: toegevoegd.fout === "vol" ? n.kostenplaatsVol : toegevoegd.fout === "te-lang" ? n.kostenplaatsTeLang : n.kostenplaatsMislukt };
          }
          kostenplaats = naam;
        }
      }
    }

    await prisma.$transaction([
      prisma.shift.update({
        where: { id: shift.id },
        data: {
          ...(parsed.title ? { title: parsed.title } : {}),
          ...(parsed.description !== undefined ? { description: parsed.description || null } : {}),
          ...(parsed.dresscode !== undefined ? { dresscode: parsed.dresscode || null } : {}),
          ...(parsed.extraInfo !== undefined ? { extraInfo: parsed.extraInfo || null } : {}),
          ...(parsed.startsAt ? { startsAt: starts } : {}),
          ...(parsed.endsAt ? { endsAt: ends } : {}),
          ...(parsed.breakMinutes !== undefined ? { breakMinutes: parsed.breakMinutes } : {}),
          ...(parsed.hourlyRateCents !== undefined ? { hourlyRateCents: parsed.hourlyRateCents } : {}),
          ...(parsed.positions !== undefined ? { positions: parsed.positions } : {}),
          ...(kostenplaats !== undefined ? { kostenplaats } : {}),
        },
      }),
      // The booked people's draft timesheets snapshot the planned times: keep them in step,
      // or hours handed in without own times would use the old ones. (The rate they accepted stays.)
      ...(shift.assignments.length && (timesChanged || parsed.breakMinutes !== undefined)
        ? [
            prisma.timesheet.updateMany({
              where: { assignmentId: { in: shift.assignments.map((a) => a.id) }, status: "DRAFT" },
              data: {
                scheduledStart: starts,
                scheduledEnd: ends,
                ...(parsed.breakMinutes !== undefined ? { breakMinutes: parsed.breakMinutes } : {}),
              },
            }),
          ]
        : []),
    ]);

    // automatisch accepteren (lib/shifts/auto-accept.ts → lib/pools/vaste-schil.ts): geldt voor nieuwe reacties
    if (parsed.autoAccept) {
      await zetKlusAutoAccept(shift.id, parsed.autoAccept.aan, parsed.autoAccept.aan ? parsed.autoAccept.poolId : null);
    }

    await recordAudit({
      category: "MATCHING",
      action: "shift.updated",
      actorUserId: p.userId,
      actorLabel: "user",
      summary: `Dienst "${shift.title}" aangepast door opdrachtgever`,
      targetType: "shift",
      targetId: shift.id,
    });

    // notify already-assigned people
    const namensBedrijf = await chatNamensBedrijf(p.userId, shift.id);
    for (const a of shift.assignments) {
      try {
        const t = await ensureDirectThread(namensBedrijf, a.freelancer.userId, {
          contextKey: `shift:${shift.id}`,
          shiftId: shift.id,
          shiftTitle: parsed.title ?? shift.title,
        });
        await postMessage(
          t.id,
          "system",
          timesChanged
            ? `De opdrachtgever heeft de tijd van deze dienst aangepast: nu ${overlapWhen({ startsAt: starts, endsAt: ends })}. Bekijk de klus opnieuw.`
            : "De opdrachtgever heeft de details van deze dienst aangepast. Bekijk de klus opnieuw.",
          "system",
        );
      } catch {
        /* non-fatal */
      }
    }
    // System chat messages send no push (lib/messaging/notify.ts), and a new time must not go unnoticed.
    if (timesChanged && shift.assignments.length) {
      const booked = shift.assignments.map((a) => a.freelancer.userId);
      runAfter(() =>
        sendLocalizedPush(booked, (t, locale) => ({
          title: t.timeChangedTitle(parsed.title ?? shift.title),
          body: t.timeChangedBody(pushWhen(locale, { startsAt: starts, endsAt: ends })),
          data: { type: "SHIFT", url: `/dashboard/klussen/${shift.id}`, tag: `tijd-${shift.id}` },
          ttlSeconds: 86_400,
        })),
      );
    }

    revalidatePath(`/werkgever/diensten/${shift.id}`);
    revalidatePath("/werkgever/diensten");
    return { ok: true, message: "Dienst bijgewerkt." };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Aanpassen mislukt." };
  }
}

/**
 * Het bedrijf annuleert een klus. Was er al iemand uitgekozen, dan krijgt die een vergoeding als het bedrijf te laat afzegt
 * (eigenaar 27 dec 2026, overeenkomst artikel 7 lid 3): 50% na de eigen annuleringstermijn, 100% binnen 24 uur vóór aanvang.
 * Dat gaat vanzelf: de claim staat meteen goedgekeurd en het bedrijf krijgt de factuur (lib/claims/billing.ts); na betaling
 * gaat het bedrag naar de kracht (lib/claims/fulfillment.ts). Alleen bij een zzp-klus (lib/claims/zzp-klus.ts).
 */
export async function cancelShiftAction(shiftId: string, reason: string): Promise<OfferResponse> {
  try {
    const p = await requirePrincipal();
    const { shift } = await assertOwnsShift(shiftId);
    if (["COMPLETED", "CANCELLED"].includes(shift.status)) {
      return { ok: false, message: "Deze dienst is al afgerond of geannuleerd." };
    }
    // Al begonnen en er is iemand ingecheckt: dat is geen annulering meer maar naar huis sturen, en dan worden de geplande
    // uren betaald (lib/timesheets/naar-huis.ts, overeenkomst artikel 7 lid 5). Niemand ingecheckt (no-show) mag nog wel.
    if (Date.now() >= shift.startsAt.getTime() && shift.assignments.length > 0) {
      const ingecheckt = await prisma.timesheet.count({
        where: { assignmentId: { in: shift.assignments.map((a) => a.id) }, actualStart: { not: null } },
      });
      if (ingecheckt > 0) return { ok: false, message: (await getDict().catch(() => nlDict)).naarHuis.alBegonnen };
    }

    const seatValueCents = klusWaardeCents(shift);
    const hadAssignees = shift.assignments.length > 0;
    const pctRegel = vergoedingBijAfzeggen({ startsAt: shift.startsAt, afgezegdOp: new Date(), annuleerUren: shift.annuleerUren });
    const zzp =
      hadAssignees && pctRegel > 0
        ? await vergoedingenGelden({ viaUitzendbureau: shift.viaUitzendbureau, tenantId: shift.branch.tenantId, postalCode: shift.branch.postalCode })
        : false;
    const vergoedingPct = zzp ? pctRegel : 0;
    const vergoedingPerKracht = vergoedingCents(seatValueCents, vergoedingPct);
    const euro = (c: number) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(c / 100);

    await prisma.$transaction([
      prisma.shift.update({ where: { id: shift.id }, data: { status: "CANCELLED" } }),
      ...shift.assignments.map((a) =>
        prisma.shiftAssignment.update({
          where: { id: a.id },
          data: { cancelledAt: new Date(), cancelReason: `Geannuleerd door opdrachtgever: ${reason.slice(0, 200)}` },
        }),
      ),
    ]);

    await recordAudit({
      category: "MATCHING",
      action: "shift.cancelled_by_employer",
      actorUserId: p.userId,
      actorLabel: "user",
      summary: `Dienst "${shift.title}" geannuleerd door opdrachtgever (${shift.assignments.length} toegewezen)`,
      targetType: "shift",
      targetId: shift.id,
      metadata: { reason, seatValueCents, vergoedingPct, vergoedingPerKracht },
    });

    const namensBedrijfAnnuleren = await chatNamensBedrijf(p.userId, shift.id);
    for (const a of shift.assignments) {
      try {
        const t = await ensureDirectThread(namensBedrijfAnnuleren, a.freelancer.userId, {
          contextKey: `shift:${shift.id}`,
          shiftId: shift.id,
          shiftTitle: shift.title,
        });
        await postMessage(
          t.id,
          "system",
          `Deze dienst is geannuleerd door de opdrachtgever. Reden: ${reason}.` +
            (vergoedingPerKracht > 0
              ? ` Omdat de opdrachtgever te laat afzegde, krijg je ${vergoedingPct}% van de klus (${euro(vergoedingPerKracht)}). ` +
                "Het bedrijf krijgt daarvoor een factuur; ZekerFlex maakt het bedrag aan je over zodra het betaald is."
              : ""),
          "system",
        );
      } catch {
        /* non-fatal */
      }
    }
    // System chat messages send no push: tell the booked people now, not on the day itself.
    if (hadAssignees) {
      const booked = shift.assignments.map((a) => a.freelancer.userId);
      const cancelReason = reason.trim();
      runAfter(() =>
        sendLocalizedPush(booked, (t, locale) => ({
          title: t.cancelledTitle(shift.title),
          body:
            vergoedingPerKracht > 0
              ? t.cancelledVergoedingBody(pushWhen(locale, shift), euro(vergoedingPerKracht))
              : cancelReason
                ? t.cancelledReasonBody(pushWhen(locale, shift), cancelReason)
                : t.cancelledBody(pushWhen(locale, shift)),
          data: { type: "SHIFT", url: `/dashboard/klussen/${shift.id}`, tag: `geannuleerd-${shift.id}` },
          ttlSeconds: 86_400,
        })),
      );
    }

    // De vergoeding gaat vanzelf: per uitgekozen kracht een goedgekeurde claim (nooit dubbel), en daarna de factuur aan het bedrijf.
    // De factuur maakt een betaallink bij Stripe: dat mag na het antwoord gebeuren, een fout komt in het foutenlogboek.
    if (vergoedingPerKracht > 0) {
      // wie namens het bedrijf betaalt: de contactpersoon van de klus (zoals bij een claim van de werker), niet wie op de knop
      // drukte; dat kan iemand van het beheer zijn, en een onbetaalde claim raakt het account van de schuldenaar
      const contact = await resolveShiftContact(shift.id).catch(() => null);
      for (const a of shift.assignments) {
        try {
          if (await existingClaimFor(shift.id, a.freelancer.userId)) continue;
          const claim = await fileClaim({
            shiftId: shift.id,
            shiftTitle: shift.title,
            assignmentId: a.id,
            freelancerUserId: a.freelancer.userId,
            freelancerName: a.freelancer.user.fullName,
            employerUserId: contact?.userId ?? null,
            employerTenantId: shift.branch.tenantId,
            debtorUserId: contact?.userId ?? null,
            branchName: shift.branch.name,
            shiftValueCents: seatValueCents,
            claimedCents: vergoedingPerKracht,
            reason: `Te laat geannuleerd door de opdrachtgever: ${vergoedingPct}% (overeenkomst artikel 7 lid 3). Reden van het bedrijf: ${reason}`,
          });
          const goedgekeurd = await decideClaim(claim.id, "approved", p.userId, "Vanzelf goedgekeurd: te laat geannuleerd.");
          if (goedgekeurd) {
            runAfter(() =>
              issueClaimInvoice(goedgekeurd).then(
                () => undefined,
                (err: unknown) => logger.warn("vergoeding bij te laat annuleren: factuur mislukt", { claimId: goedgekeurd.id, error: (err as Error).message }),
              ),
            );
          }
        } catch (err) {
          logger.warn("vergoeding bij te laat annuleren: claim mislukt", { shiftId: shift.id, assignmentId: a.id, error: (err as Error).message });
        }
      }
    }

    // werkers die nog in afwachting zijn (gemeld, bekeken of met een score): die hebben geen dienst, maar wel een melding nodig
    // dat de klus vervalt en dat ze niet meer hoeven te reageren (eigenaar 1 dec 2026)
    // een storing bij het zoeken mag de annulering zelf niet laten mislukken
    let wachtend: { freelancer: { userId: string } }[] = [];
    try {
      wachtend = await prisma.shiftMatch.findMany({
        where: { shiftId: shift.id, status: { in: ["SCORED", "NOTIFIED", "VIEWED"] } },
        select: { freelancer: { select: { userId: true } } },
      });
    } catch {
      /* non-fatal */
    }
    if (wachtend.length > 0) {
      const wachtendIds = wachtend.map((m) => m.freelancer.userId);
      runAfter(() =>
        sendLocalizedPush(wachtendIds, (t, locale) => ({
          title: t.cancelledTitle(shift.title),
          body: t.cancelledVoorafBody(pushWhen(locale, shift)),
          data: { type: "SHIFT", url: `/dashboard/klussen/${shift.id}`, tag: `geannuleerd-${shift.id}` },
          ttlSeconds: 86_400,
        })),
      );
    }

    // een klus uit een rooster: de werker van de dienst af, en deze dienst nooit vanzelf opnieuw doorzetten (lib/rooster/hooks.ts)
    runAfter(() => import("@/lib/rooster/hooks").then((m) => m.roosterKlusGeannuleerd(shift.id)));

    revalidatePath(`/werkgever/diensten/${shift.id}`);
    revalidatePath("/werkgever/diensten");
    const c = (await getDict().catch(() => nlDict)).controls;
    return {
      ok: true,
      message: !hadAssignees
        ? c.cancelled
        : vergoedingPerKracht > 0
          ? fmt(c.cancelledVergoeding, { pct: vergoedingPct, bedrag: euro(vergoedingPerKracht) })
          : c.cancelledInformed,
    };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Annuleren mislukt." };
  }
}

/**
 * "Eerder naar huis sturen" (lib/timesheets/naar-huis.ts, 26 dec 2026). Geen werk meer (rustig, eerder klaar) → de kracht
 * krijgt de geplande uren betaald (100%, min de geplande pauze), zoals artikel 7 lid 5 van de overeenkomst zegt. Kan de kracht
 * zich niet legitimeren of mist hij een vereiste (artikel 7 lid 6) → alleen de gewerkte uren. Alleen tijdens de klus en
 * zolang de uren nog niet zijn ingediend; de kracht krijgt een push in zijn eigen taal.
 */
export async function stuurNaarHuisAction(shiftId: string, timesheetId: string, reden: NaarHuisReden): Promise<OfferResponse> {
  const t = (await getDict().catch(() => nlDict)).naarHuis;
  try {
    if (reden !== "geen-werk" && reden !== "uitzondering") return { ok: false, message: t.mislukt };
    const { principal, shift } = await assertOwnsShift(shiftId);
    const ts = await prisma.timesheet.findFirst({
      where: { id: timesheetId, assignmentId: { in: shift.assignments.map((a) => a.id) } },
      select: {
        id: true,
        status: true,
        scheduledStart: true,
        scheduledEnd: true,
        actualStart: true,
        actualEnd: true,
        breakMinutes: true,
        freelancer: { select: { userId: true, user: { select: { fullName: true } } } },
      },
    });
    if (!ts) return { ok: false, message: t.mislukt };
    const naam = ts.freelancer.user.fullName.split(" ")[0] ?? "";
    const nu = new Date();
    if (ts.status !== "DRAFT") return { ok: false, message: t.alIngediend };
    if (await leesNaarHuis(ts.id)) return { ok: false, message: t.alGestuurd };
    if (nu < ts.scheduledStart) return { ok: false, message: t.nogNietBegonnen };
    // al eerder uitgecheckt: die tijd blijft staan; anders stopt de dienst nu
    const eind = ts.actualEnd ?? nu;
    if (!eerderKlaar({ scheduledEnd: ts.scheduledEnd, end: eind })) return { ok: false, message: t.alKlaar };
    const billableMinutes = betaaldeMinuten({
      start: ts.actualStart ?? ts.scheduledStart,
      end: eind,
      breakMinutes: ts.breakMinutes,
      scheduledStart: ts.scheduledStart,
      scheduledEnd: ts.scheduledEnd,
      geplandePauze: ts.breakMinutes,
      eerderWeg: reden === "geen-werk" ? "bedrijf" : "zelf",
    });
    const r = await prisma.timesheet.updateMany({ where: { id: ts.id, status: "DRAFT" }, data: { actualEnd: eind, billableMinutes } });
    if (r.count !== 1) return { ok: false, message: t.alIngediend };
    await zetNaarHuis(ts.id, { door: "bedrijf", reden, op: nu.toISOString() });
    await recordAudit({
      category: "TIMESHEET",
      action: "timesheet.naar_huis",
      actorUserId: principal.userId,
      actorLabel: "user",
      summary: `${ts.freelancer.user.fullName} eerder naar huis gestuurd bij "${shift.title}" (${reden === "geen-werk" ? "geen werk: geplande uren" : "uitzondering: gewerkte uren"}, ${billableMinutes} min)`,
      targetType: "timesheet",
      targetId: ts.id,
      metadata: { shiftId: shift.id, reden, billableMinutes, eind: eind.toISOString() },
    });
    const userId = ts.freelancer.userId;
    runAfter(() =>
      sendLocalizedPush([userId], (w, locale) => {
        let uren = String(Math.round((billableMinutes / 60) * 100) / 100);
        try {
          uren = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(billableMinutes / 60);
        } catch {
          /* onbekende taalcode: de cijfers zoals ze zijn */
        }
        return {
          title: w.naarHuisTitle(shift.title),
          body: reden === "geen-werk" ? w.naarHuisBody(uren) : w.naarHuisUitzonderingBody,
          data: { type: "SHIFT", url: `/dashboard/uren/${ts.id}`, tag: `naar-huis-${ts.id}` },
          ttlSeconds: 86_400,
        };
      }),
    );
    revalidatePath(`/werkgever/diensten/${shift.id}`);
    return { ok: true, message: fmt(reden === "geen-werk" ? t.gelukt : t.geluktUitzondering, { naam }) };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: t.mislukt };
  }
}

/** Employer puts a pool-only shift on the open marketplace — matches/notifies everyone else. */
export async function publishShiftAction(shiftId: string): Promise<OfferResponse> {
  try {
    const { shift } = await assertOwnsShift(shiftId);
    if (shift.visibility !== "POOL_ONLY") {
      return { ok: false, message: "Deze dienst staat al op de open markt." };
    }
    if (["COMPLETED", "CANCELLED"].includes(shift.status)) {
      return { ok: false, message: "Deze dienst is al afgerond of geannuleerd." };
    }

    await prisma.shift.update({ where: { id: shift.id }, data: { visibility: "PUBLIC" } });
    try {
      await runMatchingForShift(shift.id);
    } catch {
      /* non-fatal — the shift is public either way; matching retries on the next tick */
    }
    // Now public: workers who follow this employer get a push.
    await notifyFollowersOfShifts([shift.id]).catch(() => undefined);
    await notifyJobAlerts([shift.id]).catch(() => undefined);

    revalidatePath(`/werkgever/diensten/${shift.id}`);
    revalidatePath("/werkgever/diensten");
    return { ok: true, message: "Dienst staat nu op de open markt." };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Publiceren mislukt." };
  }
}

/**
 * Een volle klus weer openzetten nadat een werker afzegde en "Klussen automatisch heropenen" uit staat (Instellingen → Klus-instellingen,
 * lib/werkgever/heropenen.ts). Precies wat een afzegging doet als automatisch heropenen aan staat: de klus gaat weer open (of staat
 * deels bezet), er start een zoektocht naar een vervanger en standby-werkers horen het. De melding is in de taal van het bedrijf.
 */
export async function heropenShiftAction(shiftId: string): Promise<OfferResponse> {
  const k = (await getDict().catch(() => nlDict)).klusWeerOpen;
  try {
    const { principal, shift } = await assertOwnsShift(shiftId);
    if (shift.status !== "FILLED") return { ok: false, message: k.nietVol };
    if (shift.assignments.length >= shift.positions) return { ok: false, message: k.alleBezet };
    if (shift.startsAt.getTime() <= Date.now()) return { ok: false, message: k.begonnen };

    await prisma.shift.update({ where: { id: shift.id }, data: { status: statusNaHeropenen(shift.assignments.length) } });
    runAfter(() => runMatchingForShift(shift.id));
    // binnen 24 uur: werkers op standby horen het meteen (lib/matching/standby); pas geladen als het nodig is
    runAfter(async () => (await import("@/lib/matching/standby")).notifyStandby(shift.id));

    await recordAudit({
      category: "MATCHING",
      action: "shift.reopened_by_employer",
      actorUserId: principal.userId,
      actorLabel: "user",
      summary: `Dienst "${shift.title}" door het bedrijf weer open gezet (${shift.assignments.length}/${shift.positions} bezet)`,
      targetType: "shift",
      targetId: shift.id,
    });

    revalidatePath(`/werkgever/diensten/${shift.id}`);
    revalidatePath("/werkgever/diensten");
    return { ok: true, message: k.gedaan };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: k.mislukt };
  }
}

/** "Zelfde team volgende week": repeat this klus N weeks later, offered privately to the same people first. */
export async function repeatShiftAction(shiftId: string, weeks = 1): Promise<OfferResponse & { shiftId?: string }> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");
    const res = await repeatWithSameTeam(principal, shiftId, weeks);
    revalidatePath("/werkgever/diensten");
    return {
      ok: true,
      shiftId: res.shiftId,
      message: res.invited
        ? `Klus herhaald — eerst privé aangeboden aan hetzelfde team (${res.invited} ${res.invited === 1 ? "persoon" : "personen"}).`
        : "Klus herhaald en op de open markt gezet (er was nog niemand ingepland om eerst te vragen).",
    };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Herhalen mislukt." };
  }
}

const eur = (c: number) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(c / 100);

/** Employer accepts or declines a freelancer's counter-offer. */
export async function respondToOfferAction(
  offerId: string,
  decision: "accepted" | "declined",
): Promise<OfferResponse> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");

    const offer = (await listCounterOffers(500)).find((o) => o.id === offerId);
    if (!offer) return { ok: false, message: "Reactie niet gevonden." };
    // A freelancer who simply agrees with the listed rate still goes through
    // this same Offer record — only call it a "tegenbod" when they actually
    // proposed a different one, so a plain reaction isn't framed as a negotiation.
    const isCounter = offer.proposedRateCents !== offer.listedRateCents;
    const noun = isCounter ? "tegenbod" : "reactie";
    const Noun = isCounter ? "Tegenbod" : "Reactie";
    const thisLabel = isCounter ? "Dit tegenbod" : "Deze reactie";
    if (offer.status !== "pending") return { ok: false, message: `${thisLabel} is al afgehandeld.` };

    // verify the employer owns the shift
    const scope = await resolveEmployerScope(principal);
    const scopeWhere = scope.branchIds ? { id: { in: scope.branchIds } } : { tenantId: { in: scope.tenantIds } };
    const shift = await prisma.shift.findFirst({
      where: { AND: [{ id: offer.shiftId }, { branch: scopeWhere }] },
      select: { id: true, title: true, hourlyRateCents: true, viaUitzendbureau: true, status: true, startsAt: true, endsAt: true, branch: { select: { tenantId: true, postalCode: true } } },
    });
    if (!shift) throw AppError.forbidden("Je hebt geen toegang tot deze dienst.");

    // Een klus in België (lib/belgie/klus-kern.ts): het bedrijf is de werkgever. Kiezen kan pas met een soort contract en de
    // bevestiging dat het bedrijf de werkgever is en de Dimona doet (components/werkgever/BelgieKlusPaneel.tsx). Ook hier op de server.
    const belgieKlus = isBelgischeKlus(shift.branch.postalCode) ? await leesBelgieKlusVoor(shift.id) : null;
    if (decision === "accepted" && belgieKlus) {
      const reden = belgieKiesReden(belgieKlus);
      if (reden) {
        const b = (await getDict().catch(() => nlDict)).belgie;
        return { ok: false, code: BELGIE_EERST_BEVESTIGEN, message: reden === "soort" ? b.eerstSoort : b.eerstBevestigen };
      }
    }

    // Kiezen kan pas als het bedrijf is gecontroleerd (23 nov 2026): tot dan blijft de reactie gewoon openstaan en vraagt het scherm
    // om de bedrijfsgegevens. Dit staat hier op de server, niet alleen in het scherm (lib/company/gecontroleerd.ts).
    if (decision === "accepted" && !bedrijfMagDoen(await isTenantVerified(shift.branch.tenantId), "inplannen")) {
      return { ok: false, code: BEDRIJF_NOG_NIET_GECONTROLEERD, message: NOG_NIET_GECONTROLEERD_TEKST };
    }

    // Is de flexwerker intussen al ergens anders op dat moment ingepland? Dan
    // niets wijzigen (ook het tarief niet) en dat zonder de andere klant te noemen.
    if (decision === "accepted") {
      const worker = await prisma.freelancerProfile.findUnique({ where: { userId: offer.userId }, select: { id: true } });
      const overlap = worker
        ? await findOverlappingShift(prisma, worker.id, { shiftId: shift.id, startsAt: shift.startsAt, endsAt: shift.endsAt })
        : null;
      if (overlap) return { ok: false, message: overlapMessageOther(overlap) };
    }

    // het minimum uurtarief: in België dat van de soort contract (lib/belgie/lonen.ts), elders het Nederlandse, zoals altijd
    // Nederland: bij een zzp-klus bovendien de tariefgrens (lib/zzp/tariefgrens.ts), maar nooit hoger dan het tarief waarvoor de
    // klus al geplaatst is: een klus van voor de grens blijft af te ronden tegen zijn eigen tarief, alleen niet lager.
    const zzpMinimum = Math.min(
      Math.max(shift.hourlyRateCents, MIN_SHIFT_RATE_CENTS),
      zzpMinimumCents({
        aan: await tariefgrensAan(),
        sectorAan: await sectorMinimumAan(),
        sector: shiftCategory(shift.title, null).key,
        viaUitzendbureau: shift.viaUitzendbureau,
        belgisch: isBelgischeKlus(shift.branch.postalCode),
        basisCents: MIN_SHIFT_RATE_CENTS,
        dag: amsterdamDayKey(shift.startsAt),
      }),
    );
    const minimumCents = belgieKlus ? belgischMinimumCents(belgieKlus.soort, belgieKlus.horeca) : zzpMinimum;
    if (decision === "accepted" && offer.proposedRateCents < minimumCents) {
      return {
        ok: false,
        message: `${thisLabel} (${eur(offer.proposedRateCents)}/u) ligt onder het minimum uurtarief van ${eur(minimumCents)}.`,
      };
    }

    if (decision === "accepted") {
      // The shift now pays the agreed rate (employer's own shift) — update
      // before finalising so the assignment/timesheet snapshot the agreed rate.
      if (["OPEN", "MATCHING", "PARTIALLY_FILLED"].includes(shift.status)) {
        await prisma.shift.update({
          where: { id: shift.id },
          data: { hourlyRateCents: offer.proposedRateCents },
        });
      }
      // The freelancer's tegenbod is their signature; the employer accepting
      // it is the counter-signature (see ensureModelAgreement) — so this
      // finalises the assignment right away. There is no separate "aannemen"
      // control left for the freelancer to click once they've already reacted,
      // so leaving it unfinished here made the shift silently vanish for them.
      try {
        // het bedrijf kiest: bij een klus in België de enige weg naar een plek (lib/matching/apply.ts); in Nederland zoals altijd
        if (belgieKlus) await applyToShift(offer.userId, shift.id, { doorBedrijf: true });
        else await applyToShift(offer.userId, shift.id);
      } catch (e) {
        // de kracht mist zelf nog gegevens (KVK/btw/KOR, rekeningnummer, ...): de reden is voor hem ("Vul ze in bij
        // Verificatie"); de werkgever leest een eigen, neutrale zin in zijn taal (lib/fiscal/werker-niet-klaar.ts)
        if (isWerkerNietKlaar(e)) return { ok: false, message: (await getDict().catch(() => nlDict)).kandidaatKaart.werkerNietKlaar };
        return {
          ok: false,
          message:
            e instanceof AppError
              ? `Accepteren is gelukt, maar toewijzen is niet gelukt: ${e.message}`
              : "Accepteren is gelukt, maar de dienst automatisch toewijzen is mislukt.",
        };
      }
      await setOfferStatus(offerId, decision);
      await recordAudit({
        category: "MATCHING",
        action: "offer.accepted",
        actorUserId: principal.userId,
        actorLabel: "user",
        summary: `${Noun} (${eur(offer.proposedRateCents)}/u) geaccepteerd voor "${shift.title}"`,
        targetType: "shift",
        targetId: shift.id,
      });
    } else {
      await setOfferStatus(offerId, decision);
      runAfter(() => pushOfferDeclined(offer.userId, { id: shift.id, title: shift.title }));
    }
    // Gekozen of afgewezen: dan staat hij niet meer op de reservebank (lezen filtert hem ook al weg; dit ruimt op).
    await haalVanReservebank({ id: shift.id, tenantId: shift.branch.tenantId }, offerId).catch(() => undefined);
    // "uitgekozen" push right away (the sweep would also catch it)
    if (decision === "accepted") {
      runAfter(() => maybeSweepWorkerPushes());
      // mail aan de werker in zijn/haar taal
      const shiftId2 = shift.id;
      const shiftTitle2 = shift.title;
      const startsAt2 = shift.startsAt;
      const endsAt2 = shift.endsAt;
      const workerUserId2 = offer.userId;
      runAfter(async () => {
        const locales = await userLocales([workerUserId2]);
        const locale = locales.get(workerUserId2) ?? "nl";
        const werker = await prisma.user.findUnique({ where: { id: workerUserId2 }, select: { email: true, fullName: true } });
        if (!werker) return;
        const tenant = await prisma.tenant.findUnique({ where: { id: shift.branch.tenantId }, select: { name: true } });
        const bedrijf = tenant?.name ?? "";
        const when = pushDayMonth(locale, startsAt2) + "–" + new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }).format(endsAt2);
        const mail = uitgekozenEmailT({ fullName: werker.fullName, title: shiftTitle2, bedrijf, when, link: `https://zekerflex.com/dashboard/klussen/${shiftId2}` }, locale);
        await sendMail({ ...mail, to: werker.email }).catch(() => undefined);
      });
    }

    // let the freelancer know in chat
    try {
      const thread = await ensureDirectThread(await chatNamensBedrijf(principal.userId, offer.shiftId), offer.userId, {
        contextKey: `shift:${offer.shiftId}`,
        shiftId: offer.shiftId,
        shiftTitle: shift.title,
        subject: shift.title,
      });
      await postMessage(
        thread.id,
        "system",
        decision === "accepted"
          ? `Je ${noun} is geaccepteerd. Je bent toegewezen aan "${shift.title}" tegen ${eur(offer.proposedRateCents)}/u.`
          : `Je ${noun} voor "${shift.title}" is helaas afgewezen.${
              isCounter ? ` Het oorspronkelijke tarief van ${eur(offer.listedRateCents)}/u blijft gelden.` : ""
            }`,
        "system",
      );
    } catch {
      /* non-fatal */
    }

    revalidatePath(`/werkgever/diensten/${offer.shiftId}`);
    revalidatePath("/werkgever/diensten");
    return {
      ok: true,
      message: decision === "accepted" ? `${Noun} geaccepteerd — de kracht is toegewezen aan de dienst.` : `${Noun} afgewezen.`,
    };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Actie mislukt." };
  }
}

/**
 * Reservebank (lib/reservebank): een open reactie achter de hand houden in plaats van afwijzen, of er weer af halen.
 * De reactie blijft gewoon openstaan; inplannen gaat later via respondToOfferAction (dezelfde weg als altijd).
 * Alleen het bedrijf zelf past de bank aan; het beheer van ZekerFlex kan hem alleen zien.
 */
export async function zetReserveAction(offerId: string, aan: boolean): Promise<OfferResponse> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "PLATFORM_ADMIN");
    const offer = (await listCounterOffers(500)).find((o) => o.id === offerId);
    if (!offer) return { ok: false, message: "Reactie niet gevonden." };
    const { shift } = await assertOwnsShift(offer.shiftId);
    const klus = { id: shift.id, tenantId: shift.branch.tenantId };
    if (reservebankToegang(principal.grants, { tenantId: shift.branch.tenantId, branchId: shift.branch.id }) !== "schrijven") {
      return { ok: false, message: "Alleen het bedrijf zelf kan de reservebank aanpassen." };
    }

    if (aan) {
      if (offer.status !== "pending") return { ok: false, message: "Deze reactie is al afgehandeld." };
      if (!reservebankOpen(shift, Date.now())) {
        return { ok: false, message: "Deze klus is al begonnen of gaat niet door: de reservebank telt niet meer." };
      }
      await zetOpReservebank(klus, offer.id);
      // push aan de werker: je staat op de reservebank
      const tenantNaam = shift.branch.name;
      const shiftTitle = shift.title;
      const shiftId = shift.id;
      const userId = offer.userId;
      runAfter(() => sendLocalizedPush([userId], (t, locale) => ({ title: t.reserveTitle(shiftTitle), body: t.reserveBody(tenantNaam, pushWhen(locale, shift)), data: { type: "SHIFT", url: `/dashboard/klussen/${shiftId}`, tag: `reserve-${shiftId}` }, ttlSeconds: 86_400 })));
    } else {
      await haalVanReservebank(klus, offer.id);
    }

    await recordAudit({
      category: "MATCHING",
      action: aan ? "reservebank.added" : "reservebank.removed",
      actorUserId: principal.userId,
      actorLabel: "user",
      summary: `Reactie ${aan ? "op de reservebank gezet" : "van de reservebank gehaald"} voor "${shift.title}"`,
      targetType: "shift",
      targetId: shift.id,
    });

    revalidatePath(`/werkgever/diensten/${shift.id}`);
    return { ok: true, message: aan ? "Op de reservebank gezet." : "Van de reservebank gehaald." };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Actie mislukt." };
  }
}
