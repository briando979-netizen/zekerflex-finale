import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { resolveShiftContact } from "@/lib/messaging/contacts";
import { sendUserPush } from "@/lib/notifications/push";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { alertOwnerLater } from "@/lib/ops/alert";
import { amsterdamClock } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Meldingen rond de afhandeling van een klus die er nog niet waren (9 dec 2026, eigenaar: "bouw alles"). Tot nu toe
// hoorde niemand iets bij: een antwoord op een urencorrectie, een aangevraagde controle en de uitslag, een uitbetaling
// die echt is overgemaakt of mislukte, een nieuwe factuur, inchecken, een reactie of tegenbod, een ontvangen
// beoordeling, een afgewezen ID en een klus waar niemand meer voor te benaderen is.
// Werkers lezen het in hun app-taal (WORKER_PUSH); bedrijven in het Nederlands, zoals lib/notifications/employer-push.ts.
// Geen enkele functie hier gooit: een melding mag de handeling zelf (uren, geld, inchecken) nooit laten mislukken.
// De meldingen die op de klok lopen (te laat, morgen, beoordelen, document verloopt) staan in afhandel-ronde.ts.
// ---------------------------------------------------------------------------

export const urenTekst = (minuten: number): string => (Math.round((minuten / 60) * 100) / 100).toString().replace(".", ",");
export const euroTekst = (cents: number): string => `€ ${(cents / 100).toFixed(2).replace(".", ",")}`;

/** true = nog niet gestuurd (nu gemarkeerd). Een storing in de KV = gewoon sturen: liever een keer te veel dan niets. */
export async function eenKeer(soort: string, id: string): Promise<boolean> {
  const sleutel = `push-sent:${soort}:${id}`;
  try {
    if (await kvGet(sleutel)) return false;
    await kvSet(sleutel, { at: new Date().toISOString() });
  } catch {
    return true;
  }
  return true;
}

async function veilig(naam: string, taak: () => Promise<unknown>): Promise<void> {
  try {
    await taak();
  } catch (err) {
    logger.warn("afhandel-melding mislukt", { naam, error: err instanceof Error ? err.message : String(err) });
  }
}

/** De beheerders van een bedrijf (hooguit tien): voor meldingen die niet bij één klus horen, zoals een factuur. */
export async function bedrijfBeheerders(tenantId: string): Promise<string[]> {
  const rijen = await prisma.membership.findMany({
    where: { tenantId, role: { in: ["HQ_ADMIN", "LOCAL_MANAGER"] }, user: { disabledAt: null } },
    select: { userId: true },
    take: 10,
  });
  return [...new Set(rijen.map((r) => r.userId))];
}

const GESCHIL_SELECT = {
  id: true,
  raisedById: true,
  claimedMinutes: true,
  proposedMinutes: true,
  resolvedMinutes: true,
  timesheet: {
    select: {
      id: true,
      freelancer: { select: { userId: true, user: { select: { fullName: true } } } },
      assignment: { select: { shiftId: true, shift: { select: { title: true } } } },
    },
  },
} as const;

/** Het bedrijf achter een geschil: wie het voorstel deed, anders de contactpersoon van de klus. */
async function bedrijfVanGeschil(d: { raisedById: string | null; timesheet: { assignment: { shiftId: string } | null } }): Promise<string | null> {
  if (d.raisedById) return d.raisedById;
  const shiftId = d.timesheet.assignment?.shiftId;
  return shiftId ? ((await resolveShiftContact(shiftId))?.userId ?? null) : null;
}

/** De werker antwoordde op een voorgestelde urencorrectie: het bedrijf hoort het; bij "niet akkoord" ook ZekerFlex. */
export async function pushCorrectieAntwoord(disputeId: string, akkoord: boolean): Promise<void> {
  await veilig("correctie-antwoord", async () => {
    const d = await prisma.dispute.findUnique({ where: { id: disputeId }, select: GESCHIL_SELECT });
    if (!d) return;
    const naam = d.timesheet.freelancer.user.fullName;
    const titel = d.timesheet.assignment?.shift.title ?? "de klus";
    const naar = await bedrijfVanGeschil(d);
    if (naar) {
      await sendUserPush(
        [naar],
        akkoord
          ? {
              title: `✅ ${naam} is akkoord met de correctie`,
              body: `${titel}: ${urenTekst(d.proposedMinutes)} uur. Je kunt de uren nu goedkeuren.`,
              data: { type: "SHIFT", url: "/werkgever/uren", tag: `correctie-${d.timesheet.id}` },
              ttlSeconds: 3 * 86_400,
            }
          : {
              title: `${naam} is het niet eens met de correctie`,
              body: `${titel}: ${urenTekst(d.claimedMinutes)} → ${urenTekst(d.proposedMinutes)} uur. ZekerFlex kijkt mee en laat de uitslag weten.`,
              data: { type: "SHIFT", url: "/werkgever/uren", tag: `correctie-${d.timesheet.id}` },
              ttlSeconds: 3 * 86_400,
            },
      );
    }
    if (!akkoord) {
      alertOwnerLater({
        key: `geschil:${d.id}`,
        title: "Urencorrectie afgewezen door de werker",
        detail: `${naam} is het niet eens met de correctie op "${titel}" (${urenTekst(d.claimedMinutes)} → ${urenTekst(d.proposedMinutes)} uur). Het geschil wacht op een uitspraak.`,
        severity: "warning",
        url: "/admin/disputes",
      });
    }
  });
}

/** Het bedrijf vroeg een controle aan op ingediende uren: de werker weet waarom zijn uren stilstaan, ZekerFlex weet dat er werk ligt. */
export async function pushControleAangevraagd(disputeId: string): Promise<void> {
  await veilig("controle-aangevraagd", async () => {
    if (!(await eenKeer("controle", disputeId))) return;
    const d = await prisma.dispute.findUnique({ where: { id: disputeId }, select: GESCHIL_SELECT });
    if (!d) return;
    const titel = d.timesheet.assignment?.shift.title ?? "ZekerFlex";
    await sendLocalizedPush([d.timesheet.freelancer.userId], (t) => ({
      title: t.controleTitle,
      body: t.controleBody(titel),
      data: { type: "SHIFT", url: `/dashboard/uren/${d.timesheet.id}`, tag: `controle-${d.timesheet.id}` },
      ttlSeconds: 3 * 86_400,
    }));
    alertOwnerLater({
      key: `geschil:${d.id}`,
      title: "Controle aangevraagd op uren",
      detail: `Een bedrijf vraagt ZekerFlex mee te kijken naar de uren van ${d.timesheet.freelancer.user.fullName} voor "${titel}".`,
      severity: "warning",
      url: "/admin/disputes",
    });
  });
}

/** De uitslag van een geschil: de werker altijd, het bedrijf als het de uitslag niet zelf gaf. */
export async function pushGeschilUitspraak(disputeId: string, doorUserId: string): Promise<void> {
  await veilig("geschil-uitspraak", async () => {
    const d = await prisma.dispute.findUnique({ where: { id: disputeId }, select: GESCHIL_SELECT });
    if (!d || d.resolvedMinutes === null) return;
    const titel = d.timesheet.assignment?.shift.title ?? "ZekerFlex";
    const uur = urenTekst(d.resolvedMinutes);
    await sendLocalizedPush([d.timesheet.freelancer.userId], (t) => ({
      title: t.uitspraakTitle,
      body: t.uitspraakBody(titel, uur),
      data: { type: "SHIFT", url: `/dashboard/uren/${d.timesheet.id}`, tag: `uitspraak-${d.timesheet.id}` },
      ttlSeconds: 3 * 86_400,
    }));
    const naar = await bedrijfVanGeschil(d);
    if (naar && naar !== doorUserId) {
      await sendUserPush([naar], {
        title: `Uitslag over de uren van ${d.timesheet.freelancer.user.fullName}`,
        body: `${titel}: vastgesteld op ${uur} uur. Je kunt ze nu goedkeuren.`,
        data: { type: "SHIFT", url: "/werkgever/uren", tag: `uitspraak-${d.timesheet.id}` },
        ttlSeconds: 3 * 86_400,
      });
    }
  });
}

/** Het geld is echt overgemaakt (na drie werkdagen, of nadat de klant betaalde). Eén keer per betaling. */
export async function pushUitbetaald(userId: string, paymentId: string, nettoCents: number): Promise<void> {
  await veilig("uitbetaald", async () => {
    if (!(await eenKeer("uitbetaald", paymentId))) return;
    await sendLocalizedPush([userId], (t) => ({
      title: t.betaaldTitle,
      body: t.betaaldBody(euroTekst(nettoCents)),
      data: { type: "PAYOUT", url: "/dashboard/uitbetalingen", tag: `uitbetaald-${paymentId}` },
      ttlSeconds: 3 * 86_400,
    }));
  });
}

/** Het overmaken mislukte: de werker wacht anders zonder iets te weten. Eén keer per betaling, ook als de herkansing weer mislukt. */
export async function pushUitbetalingMislukt(userId: string, paymentId: string): Promise<void> {
  await veilig("uitbetaling-mislukt", async () => {
    if (!(await eenKeer("uitbetaling-mislukt", paymentId))) return;
    await sendLocalizedPush([userId], (t) => ({
      title: t.betaalFoutTitle,
      body: t.betaalFoutBody,
      data: { type: "PAYOUT", url: "/dashboard/uitbetalingen", tag: `uitbetaling-mislukt-${paymentId}` },
      ttlSeconds: 3 * 86_400,
    }));
  });
}

/** Een nieuwe factuur: naast de mail ook een melding in de app van het bedrijf. */
export async function pushFactuurKlaar(tenantId: string, factuurNummer: string, totaalCents: number): Promise<void> {
  await veilig("factuur-klaar", async () => {
    if (!(await eenKeer("factuur", factuurNummer))) return;
    const naar = await bedrijfBeheerders(tenantId);
    if (naar.length === 0) return;
    await sendUserPush(naar, {
      title: `🧾 Nieuwe factuur ${factuurNummer}`,
      body: `${euroTekst(totaalCents)}. Je vindt hem bij Facturen.`,
      data: { type: "INVOICE", url: "/werkgever/facturen", tag: `factuur-${factuurNummer}` },
      ttlSeconds: 3 * 86_400,
    });
  });
}

/** "📍 Sanne is ingecheckt": het bedrijf ziet meteen dat de werker er is. */
export async function pushIngecheckt(timesheetId: string, om: Date): Promise<void> {
  await veilig("ingecheckt", async () => {
    if (!(await eenKeer("ingecheckt", timesheetId))) return;
    const ts = await prisma.timesheet.findUnique({
      where: { id: timesheetId },
      select: { freelancer: { select: { user: { select: { fullName: true } } } }, assignment: { select: { shiftId: true, shift: { select: { title: true } } } } },
    });
    const shiftId = ts?.assignment?.shiftId;
    if (!ts || !shiftId) return;
    const contact = await resolveShiftContact(shiftId);
    if (!contact) return;
    await sendUserPush([contact.userId], {
      title: `📍 ${ts.freelancer.user.fullName} is ingecheckt`,
      body: `${ts.assignment?.shift.title ?? contact.shiftTitle}, ${amsterdamClock(om)}.`,
      data: { type: "SHIFT", url: `/werkgever/diensten/${shiftId}`, tag: `ingecheckt-${timesheetId}` },
      ttlSeconds: 6 * 3600,
    });
  });
}

/** Een werker reageert op een klus (met of zonder ander tarief): het bedrijf moet kiezen, dus het hoort het meteen. */
export async function pushReactieOpKlus(shiftId: string, werkerNaam: string, bodCents: number, geplaatstCents: number): Promise<void> {
  await veilig("reactie-op-klus", async () => {
    const contact = await resolveShiftContact(shiftId);
    if (!contact) return;
    const tegenbod = bodCents !== geplaatstCents;
    await sendUserPush([contact.userId], {
      title: `👋 ${werkerNaam} reageert op je klus`,
      body: `${contact.shiftTitle}${tegenbod ? `: tegenbod van ${euroTekst(bodCents)} per uur` : ""}. Bekijk de reactie en kies.`,
      data: { type: "SHIFT", url: `/werkgever/diensten/${shiftId}`, tag: `reactie-${shiftId}` },
      ttlSeconds: 86_400,
    });
  });
}

/** Een ontvangen beoordeling: een werker in zijn eigen taal, een bedrijf (de beheerders) in het Nederlands. */
export async function pushBeoordelingOntvangen(input: { subjectType: "freelancer" | "company"; subjectId: string; authorName: string; rating: number; shiftId?: string | undefined; shiftTitle?: string | undefined }): Promise<void> {
  await veilig("beoordeling-ontvangen", async () => {
    const sterren = String(Math.min(5, Math.max(1, Math.round(input.rating))));
    if (input.subjectType === "freelancer") {
      // voor de werker telt het bedrijf, niet de naam van de medewerker die op de knop drukte
      const shift = input.shiftId ? await prisma.shift.findUnique({ where: { id: input.shiftId }, select: { branch: { select: { tenant: { select: { name: true } } } } } }) : null;
      const bedrijf = shift?.branch.tenant.name ?? input.authorName;
      await sendLocalizedPush([input.subjectId], (t) => ({
        title: t.reviewTitle,
        body: t.reviewBody(bedrijf, sterren),
        data: { type: "REVIEW", url: "/dashboard/beoordelingen", tag: `beoordeling-${input.shiftId ?? input.subjectId}` },
        ttlSeconds: 3 * 86_400,
      }));
      return;
    }
    const naar = await bedrijfBeheerders(input.subjectId);
    if (naar.length === 0) return;
    await sendUserPush(naar, {
      title: `⭐ Nieuwe beoordeling van ${input.authorName}`,
      body: `${sterren} van de 5 sterren${input.shiftTitle ? ` voor ${input.shiftTitle}` : ""}.`,
      data: { type: "REVIEW", url: "/werkgever/reviews", tag: `beoordeling-${input.shiftId ?? input.subjectId}-${input.authorName}` },
      ttlSeconds: 3 * 86_400,
    });
  });
}

/** Het ID is afgewezen: bij goedkeuren kwam er al een melding (lib/onboarding/id-geverifieerd.ts), bij afwijzen niets. */
export async function pushIdAfgewezen(userId: string): Promise<void> {
  await veilig("id-afgewezen", async () => {
    await sendLocalizedPush([userId], (t) => ({
      title: t.idAfTitle,
      body: t.idAfBody,
      data: { type: "PROFILE", url: "/dashboard/verificatie", tag: "id-afgewezen" },
      ttlSeconds: 3 * 86_400,
    }));
  });
}

/** Er is niemand meer om te benaderen voor deze klus: het bedrijf hoort het, in plaats van dat het zoeken stil stopt. */
export async function pushNiemandGevonden(shiftId: string): Promise<void> {
  await veilig("niemand-gevonden", async () => {
    if (!(await eenKeer("niemand", shiftId))) return;
    const contact = await resolveShiftContact(shiftId);
    if (!contact) return;
    await sendUserPush([contact.userId], {
      title: `Nog niemand gevonden voor ${contact.shiftTitle}`,
      body: "Iedereen die past is benaderd, maar er is nog plek. Tip: verhoog het tarief of pas de tijden aan, dan zoeken we opnieuw.",
      data: { type: "SHIFT", url: `/werkgever/diensten/${shiftId}`, tag: `niemand-${shiftId}` },
      ttlSeconds: 86_400,
    });
  });
}
