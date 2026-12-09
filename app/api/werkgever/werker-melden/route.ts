import { NextResponse, after } from "next/server";
import { z } from "zod";
import { requirePrincipal, requireRole } from "@/lib/auth";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { prisma } from "@/lib/prisma";
import { AppError, toErrorBody } from "@/lib/errors";
import { fixedWindow } from "@/lib/rate-limit";
import { getDict } from "@/lib/i18n/server";
import { getEmployerRelations } from "@/lib/employer/relations";
import { offersForUser } from "@/lib/offers/store";
import { klusVanBedrijf } from "@/lib/uitnodigingen/bedrijf";
import { werkerNamenVoor } from "@/lib/employer/match";
import { naamVoorMatch } from "@/lib/werkgever/naam";
import { ensureSupportThread, postMessage } from "@/lib/messaging/store";
import { supportMelding } from "@/lib/messaging/support-ai";
import { controleerMelding, meldBericht } from "@/lib/werkgever/werker-melden";

// Een werker melden bij ZekerFlex (9 dec 2026): POST { werkerUserId, shiftId?, reden, toelichting }.
// De melding komt als bericht van het bedrijf in zijn eigen gesprek met Support en gaat meteen naar een medewerker
// (lib/messaging/support-ai.ts supportMelding); de werker krijgt er niets van te zien. Het bedrijf kan alleen een werker
// melden die het kent: een reactie of inplanning op een eigen klus, of een werker in zijn favorieten, bewaard of geblokkeerd.
// De naam in het bericht is de naam die het bedrijf al ziet (voluit pas na een match), nooit meer.
// Fouten zijn 404/422/429, geen 403 (CrowdSec telt een reeks 403's als inbraakpoging).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Meldingen per gebruiker per uur: genoeg voor een echte reeks, te weinig voor misbruik van de supportwachtrij. */
const MELDINGEN_PER_UUR = 5;

const id = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
const schema = z.object({
  werkerUserId: id,
  shiftId: id.optional(),
  reden: z.string().max(40),
  toelichting: z.string().max(4000),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    requireRole(principal, "HQ_ADMIN", "LOCAL_MANAGER", "DISPUTE_MANAGER", "PLATFORM_ADMIN");
    const input = schema.parse(await request.json().catch(() => ({})));
    const melding = controleerMelding(input);
    if (!melding.ok) throw AppError.validation("De melding is niet compleet.", { fout: melding.fout });

    const scope = await resolveEmployerScope(principal);
    const tenantId = scope.tenantIds[0];
    if (!tenantId) throw AppError.notFound("Geen organisatie");

    const klus = input.shiftId ? await klusVanBedrijf(principal, input.shiftId) : null;
    const [werker, rel] = await Promise.all([
      prisma.user.findFirst({
        where: { id: input.werkerUserId, freelancerProfile: { isNot: null } },
        select: { id: true, fullName: true, freelancerProfile: { select: { id: true } } },
      }),
      getEmployerRelations(tenantId),
    ]);
    if (!werker) throw AppError.notFound("Deze werker bestaat niet (meer).");

    const inLijst = [...rel.favorites, ...rel.bewaard, ...rel.blocked].some((r) => r.userId === werker.id);
    let bijKlus = false;
    if (!inLijst && klus) {
      const [reacties, inplanning] = await Promise.all([
        offersForUser(werker.id),
        werker.freelancerProfile
          ? prisma.shiftAssignment.findFirst({ where: { shiftId: klus.id, freelancerId: werker.freelancerProfile.id }, select: { id: true } })
          : Promise.resolve(null),
      ]);
      bijKlus = reacties.some((o) => o.shiftId === klus.id) || Boolean(inplanning);
    }
    if (!inLijst && !bijKlus) throw AppError.validation("Je kunt alleen een werker melden die je kent.", { fout: "onbekend" });

    const rl = await fixedWindow(`rl:werker-melden:${principal.userId}`, MELDINGEN_PER_UUR, 3600);
    if (!rl.ok) throw AppError.rateLimited("Te veel meldingen. Probeer het over een uur opnieuw.", 3600, MELDINGEN_PER_UUR);

    const t = (await getDict()).melden;
    const naam = (await werkerNamenVoor([tenantId], [werker.id])).get(werker.id) ?? naamVoorMatch(werker.fullName);
    const tekst = meldBericht(t, {
      naam,
      werkerId: werker.id,
      klus: klus ? { titel: klus.titel, id: klus.id } : null,
      reden: melding.reden,
      toelichting: melding.toelichting,
    });

    const thread = await ensureSupportThread(principal.userId);
    const msg = await postMessage(thread.id, principal.userId, tekst);
    after(() => supportMelding(thread.id, msg));
    return NextResponse.json({ ok: true, threadId: thread.id }, { status: 201 });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
