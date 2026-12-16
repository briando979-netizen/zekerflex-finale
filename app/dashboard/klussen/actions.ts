"use server";

import { revalidatePath } from "next/cache";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { applyToShift } from "@/lib/matching/apply";
import { REACTIE_KLAAR_TEKST } from "@/lib/matching/reactie";
import { payoutEligibility } from "@/lib/fiscal/eligibility";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createCounterOffer, myOfferForShift } from "@/lib/offers/store";
import { controleerTijden, geldigeTijden, tijdenLabel, type VoorgesteldeTijden } from "@/lib/offers/tijden";
import { RONDE5_TEKSTEN } from "@/lib/i18n/ronde5";
import { userLocale } from "@/lib/i18n/worker-locale";
import { vulIn } from "@/lib/i18n/vul-in";
import { amsterdamClock } from "@/lib/time/amsterdam";
import { trekReactieIn } from "@/lib/offers/intrekken";
import { isIntrekKeuze } from "@/lib/shifts/auto-intrekken-kern";
import { zetAutoIntrekken } from "@/lib/shifts/auto-intrekken";
import { klusToegang } from "@/lib/admin/eigen-test-zicht";
import { probeerVasteSchil } from "@/lib/pools/vaste-schil";
import { findOverlappingShift, overlapMessageSelf } from "@/lib/shifts/worker-overlap";
import { pushShiftTaken } from "@/lib/notifications/employer-push";
import { pushReactieOpKlus } from "@/lib/notifications/afhandel-push";
import { runAfter } from "@/lib/run-after";
import { markeerUitnodigingGereageerd } from "@/lib/uitnodigingen/store";
import { sendMail } from "@/lib/mail";
import { env } from "@/lib/env";
import { isUitzendPartnerTenant } from "@/lib/uitzend/partners";
import { meldUitzendcontractAanvraag } from "@/lib/uitzend/aanvraag";
import { isBelgischeKlus } from "@/lib/belgie/klus-kern";
import { MACHTIGING_INGETROKKEN, machtigingIngetrokken } from "@/lib/machtiging/poort";

const moneyExact = (c: number) =>
  new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(c / 100);

/** How long after a shift's real start time a late reaction/acceptance is still allowed (e.g. a no-show backfill). */
const LATE_REACTION_GRACE_MS = 2 * 60 * 60 * 1000;

export interface ApplyResult {
  ok: boolean;
  message: string;
}

function bust() {
  revalidatePath("/dashboard/klussen");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/diensten");
}

export async function applyToShiftAction(shiftId: string): Promise<ApplyResult> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    const res = await applyToShift(principal.userId, shiftId);
    bust();
    if (!res.pendingCompanyVerification) runAfter(() => pushShiftTaken(shiftId, principal.fullName));
    // een persoonlijke uitnodiging voor deze klus (lib/uitnodigingen) is nu beantwoord; faalt stil
    runAfter(() => markeerUitnodigingGereageerd(principal.userId, shiftId));
    return {
      ok: true,
      // een bedrijf dat nog niet is gecontroleerd: de reactie staat vastgelegd bij het bedrijf (lib/matching/reactie.ts)
      message: res.pendingCompanyVerification
        ? REACTIE_KLAAR_TEKST
        : res.shiftFilled
          ? "Aangenomen — de dienst is nu vol."
          : "Aangenomen! Je vindt hem bij Mijn klussen.",
    };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Aannemen mislukt. Probeer het opnieuw." };
  }
}

/** Apply to several days of a multi-day series at once. Best-effort per day. */
export async function applyToSeriesAction(shiftIds: string[]): Promise<ApplyResult> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    const ids = [...new Set(shiftIds)].slice(0, 21);
    if (ids.length === 0) return { ok: false, message: "Kies minstens één dag." };

    // ingepland: echt aangenomen. klaar: het bedrijf is nog niet gecontroleerd; de reactie staat vastgelegd en wacht op het bedrijf
    let taken = 0;
    let klaar = 0;
    let firstTaken: string | null = null;
    const failed: string[] = [];
    for (const id of ids) {
      try {
        const res = await applyToShift(principal.userId, id);
        runAfter(() => markeerUitnodigingGereageerd(principal.userId, id));
        if (res.pendingCompanyVerification) {
          klaar += 1;
        } else {
          taken += 1;
          firstTaken ??= id;
        }
      } catch (e) {
        failed.push(e instanceof AppError ? e.message : "onbekende fout");
      }
    }
    bust();
    // One message for the whole series, not one per day.
    if (firstTaken) {
      const id = firstTaken;
      runAfter(() => pushShiftTaken(id, principal.fullName, taken));
    }
    if (taken + klaar === 0) return { ok: false, message: failed[0] ?? "Aanmelden mislukt." };
    const dagen = (n: number) => `${n} ${n === 1 ? "dag" : "dagen"}`;
    const mislukt = failed.length === 0 ? "" : ` ${failed.length} dag(en) lukten niet.`;
    return {
      ok: true,
      message:
        klaar === 0
          ? failed.length === 0
            ? `Aangenomen voor ${dagen(taken)}.`
            : `Aangenomen voor ${dagen(taken)} — ${failed.length} dag(en) lukten niet.`
          : taken === 0
            ? `${REACTIE_KLAAR_TEKST}${mislukt}`
            : `Aangenomen voor ${dagen(taken)}. Voor ${dagen(klaar)} staat je reactie klaar; het bedrijf ziet hem en bevestigt.${mislukt}`,
    };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Aanmelden mislukt." };
  }
}

/** Propose a different rate before accepting. Filesystem only, never touches the DB. */
export async function counterOfferAction(
  shiftId: string,
  proposedRateCents: number,
  note: string,
  bewerkt = false,
  /** "automatisch intrekken" (lib/shifts/auto-intrekken-kern.ts); weggelaten bij bewerken = de eerdere keuze blijft staan */
  intrekKeuze?: string,
  /**
   * andere werktijden binnen de klus (lib/offers/tijden.ts); null = de hele klus. Weggelaten bij bewerken = het eerdere
   * voorstel blijft staan (als het nog binnen de klus past).
   */
  tijden?: VoorgesteldeTijden | null,
): Promise<ApplyResult> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    if (!Number.isFinite(proposedRateCents) || proposedRateCents < 1000 || proposedRateCents > 25000) {
      return { ok: false, message: "Voer een tarief tussen € 10 en € 250 per uur in." };
    }
    // wie de machtiging om te factureren introk, doet geen nieuw voorstel op een klus (lib/machtiging/poort.ts)
    if (await machtigingIngetrokken(principal.userId)) return { ok: false, message: MACHTIGING_INGETROKKEN };

    const eligible = await payoutEligibility(principal.userId);

    const shift = await prisma.shift.findUnique({
      where: { id: shiftId },
      select: {
        title: true,
        hourlyRateCents: true,
        status: true,
        startsAt: true,
        endsAt: true,
        viaUitzendbureau: true,
        branch: { select: { name: true, tenantId: true, postalCode: true, tenant: { select: { name: true } } } },
      },
    });
    if (!shift) return { ok: false, message: "Deze dienst bestaat niet meer." };
    // privé-accounts van de eigenaar (lib/admin/eigen-test-regel.ts): dezelfde antwoorden als applyToShift
    const toegang = await klusToegang(principal.userId, shift.branch.tenantId);
    if (!toegang.zien) return { ok: false, message: "Deze dienst bestaat niet meer." };
    if (!toegang.reageren) return { ok: false, message: "Deze dienst is nog niet open voor aanmeldingen." };
    // Klus van een uitzendpartner (lib/uitzend/partners-kern.ts): het bureau is de werkgever. De eisen van ZekerFlex
    // (KVK/IBAN, of BSN en de ZekerFlex-uitzendovereenkomst) gelden dan niet, en de reactie is een aanvraag voor een
    // uitzendcontract tegen het vaste uurloon.
    const partnerKlus = await isUitzendPartnerTenant(shift.branch.tenantId);
    // Klus in België (lib/belgie/klus-kern.ts): het bedrijf is de werkgever (student of flexi-job). Net als bij een uitzendpartner
    // gelden de eisen van ZekerFlex als uitbetaler dan niet, en het loon is het geplaatste uurloon (geen tegenbod).
    const belgieKlus = isBelgischeKlus(shift.branch.postalCode);
    if (!partnerKlus && !belgieKlus && !eligible.ok) {
      return { ok: false, message: eligible.reason ?? "Je kunt nog niet op klussen reageren." };
    }
    // Uitzendkrachten work for the listed wage (CAO) — no counter-offers.
    if (eligible.track === "payroll" || partnerKlus || belgieKlus) proposedRateCents = shift.hourlyRateCents;
    if (shift.viaUitzendbureau && !partnerKlus && eligible.track !== "payroll") {
      return { ok: false, message: "Deze klus loopt via een uitzendbureau; reageren kan alleen als uitzendkracht." };
    }
    if (!["OPEN", "MATCHING", "PARTIALLY_FILLED"].includes(shift.status)) {
      return { ok: false, message: "Deze dienst neemt geen biedingen meer aan." };
    }
    if (shift.startsAt.getTime() + LATE_REACTION_GRACE_MS < Date.now()) {
      return { ok: false, message: "Deze dienst is al meer dan 2 uur geleden begonnen — reageren kan niet meer." };
    }
    // Wie op dat moment al werkt, kan niet worden uitgekozen: zeg dat nu, niet pas als de werkgever akkoord geeft.
    const me = await prisma.freelancerProfile.findUnique({ where: { userId: principal.userId }, select: { id: true } });
    const overlap = me
      ? await findOverlappingShift(prisma, me.id, { shiftId, startsAt: shift.startsAt, endsAt: shift.endsAt })
      : null;
    if (overlap) return { ok: false, message: overlapMessageSelf(overlap) };

    // andere werktijden: alleen binnen de klus. Een nieuwe tijd van de klus (bewerkt door het bedrijf) kan een eerder voorstel
    // ongeldig maken; dat vervalt dan bij het bewerken stil, een nieuw voorstel krijgt een melding.
    const klusTijden = { van: amsterdamClock(shift.startsAt), tot: amsterdamClock(shift.endsAt) };
    let voorgesteld: VoorgesteldeTijden | null = null;
    if (tijden === undefined) {
      const vorige = bewerkt ? await myOfferForShift(principal.userId, shiftId) : null;
      const oud = vorige?.status === "pending" ? geldigeTijden(vorige.voorgesteld) : null;
      const check = oud ? controleerTijden(klusTijden, oud) : null;
      voorgesteld = check?.ok ? check.tijden : null;
    } else if (tijden !== null) {
      const gelezen = geldigeTijden(tijden);
      const check = gelezen ? controleerTijden(klusTijden, gelezen) : null;
      if (!check?.ok) {
        const t = RONDE5_TEKSTEN[await userLocale(principal.userId)].tijden;
        return { ok: false, message: vulIn(t.buiten, klusTijden) };
      }
      voorgesteld = check.tijden;
    }

    const offer = await createCounterOffer({
      userId: principal.userId,
      freelancerName: principal.fullName,
      shiftId,
      shiftTitle: shift.title,
      branch: shift.branch.name,
      listedRateCents: shift.hourlyRateCents,
      proposedRateCents,
      note: note.slice(0, 500),
      ...(bewerkt ? { bewerkt: true } : {}),
      ...(voorgesteld ? { voorgesteld } : {}),
    });
    // een persoonlijke uitnodiging voor deze klus (lib/uitnodigingen) is nu beantwoord; faalt stil
    runAfter(() => markeerUitnodigingGereageerd(principal.userId, shiftId));

    // uitzendpartner: de werker gaf bij de knop toestemming; het bureau krijgt zijn contactgegevens (lib/uitzend/aanvraag.ts)
    if (partnerKlus) runAfter(() => meldUitzendcontractAanvraag({ workerUserId: principal.userId, shiftId }));

    // vaste schil (lib/pools/vaste-schil.ts): lid van een pool met "direct inplannen" en het geplaatste tarief → meteen ingepland
    // (niet in België: daar kiest het bedrijf zelf, lib/matching/apply.ts)
    const schil = belgieKlus ? { ingepland: false as const } : await probeerVasteSchil(offer, shift.branch.tenantId).catch(() => ({ ingepland: false as const }));
    // automatisch intrekken: een gekozen moment bewaren; een nieuwe reactie zonder keuze wist een oude keuze. Bij bewerken
    // zonder keuze blijft de eerdere staan. Ingepland via de vaste schil = niets meer in te trekken. Faalt stil.
    if (schil.ingepland || !bewerkt || intrekKeuze !== undefined) {
      const keuze = !schil.ingepland && isIntrekKeuze(intrekKeuze) ? intrekKeuze : "nooit";
      await zetAutoIntrekken(principal.userId, shiftId, keuze, shift.startsAt).catch(() => undefined);
    }
    if (schil.ingepland) {
      bust();
      return { ok: true, message: `Je staat direct ingepland op "${shift.title}": je hoort bij de vaste schil van ${shift.branch.name}. Je vindt de klus bij Mijn klussen.` };
    }

    // het bedrijf moet kiezen: het hoort meteen dat er een reactie is
    runAfter(() => pushReactieOpKlus(shiftId, principal.fullName, proposedRateCents, shift.hourlyRateCents));

    await sendMail({
      to: env.MAIL_ADMIN,
      subject: `Tegenbod: ${shift.title} (${shift.branch.name})`,
      kind: "counter-offer",
      text: `${principal.fullName} biedt ${moneyExact(proposedRateCents)}/u voor "${shift.title}" bij ${shift.branch.name} (aangeboden: ${moneyExact(shift.hourlyRateCents)}/u).${voorgesteld ? `\nVoorgestelde tijden: ${tijdenLabel(voorgesteld)} (klus: ${tijdenLabel(klusTijden)}).` : ""}\n\n${note || "(geen toelichting)"}`,
    }).catch(() => undefined);

    bust();
    if (partnerKlus) {
      return { ok: true, message: `Je aanvraag is verstuurd naar ${shift.branch.tenant.name}. Het uitzendbureau neemt contact met je op over het contract. Je ziet de klus terug bij Mijn klussen.` };
    }
    if (belgieKlus) {
      return { ok: true, message: `Je reactie is verstuurd naar ${shift.branch.tenant.name}. Het bedrijf kiest zelf en is je werkgever. Je ziet de klus terug bij Mijn klussen.` };
    }
    return { ok: true, message: `Tegenbod van ${moneyExact(proposedRateCents)}/u verstuurd. Je ziet 'm terug bij Mijn klussen.` };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Tegenbod versturen mislukt." };
  }
}

/**
 * De werker past zijn eigen reactie op deze klus aan (uurtarief en toelichting/beschikbaarheid). Het is een nieuwe reactie
 * met de nieuwe waarden; de vorige (wachtende) wordt door createCounterOffer ingetrokken. Daarom staat er "bewerkt" op.
 */
export async function editOfferAction(shiftId: string, rateEuro: string, note: string): Promise<ApplyResult> {
  const cents = Math.round(parseFloat(rateEuro.replace(",", ".")) * 100);
  if (!Number.isFinite(cents)) return { ok: false, message: "Voer een geldig uurtarief in." };
  return counterOfferAction(shiftId, cents, note, true);
}

/**
 * De werker trekt zijn wachtende reactie in. Alleen de eigen reactie, en alleen als die nog open staat ("pending").
 */
export async function withdrawOfferAction(shiftId: string): Promise<ApplyResult> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "FREELANCER");
    // dezelfde stap als de automatische ronde (lib/offers/intrekken.ts)
    const ingetrokken = await trekReactieIn(principal.userId, shiftId);
    if (!ingetrokken) return { ok: false, message: "Er staat geen openstaande reactie op deze klus." };
    revalidatePath("/dashboard/klussen");
    revalidatePath(`/dashboard/klussen/${shiftId}`);
    return { ok: true, message: "Je reactie is ingetrokken." };
  } catch (err) {
    if (err instanceof AppError) return { ok: false, message: err.message };
    return { ok: false, message: "Intrekken mislukt. Probeer het opnieuw." };
  }
}
