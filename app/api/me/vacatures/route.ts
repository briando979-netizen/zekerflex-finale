import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal, requireRole, type Principal } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppError, toErrorBody } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { featureEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import { klusToegang } from "@/lib/admin/eigen-test-zicht";
import { woonplaatsBijPostcode } from "@/lib/geo/woonplaats";
import { naamVoorMatch } from "@/lib/werkgever/naam";
import { geweigerd, heeftGereageerd, reageer, vacature } from "@/lib/vacatures/opslag";
import { meldNieuweReactie } from "@/lib/vacatures/melding";
import { werkerFeiten, werkerOverzicht, werkerVacature } from "@/lib/vacatures/overzicht";
import { VACATURES_VLAG } from "@/lib/vacatures/regels";

// Vacatures voor een werker (lib/vacatures): GET de open vacatures met per vacature of hij mag reageren (en zo niet waarom),
// POST reageren met een motivatie. Achter de vlag "vacatures": staat die uit, dan is de route er niet (404). Alle regels staan op
// de server (lib/vacatures/regels.ts, opslag.ts); de knoppen in de app doen er niets aan af.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function werkerContext(): Promise<Principal> {
  const principal = await requirePrincipal();
  requireRole(principal, "FREELANCER");
  if (!(await featureEnabled(VACATURES_VLAG, { userId: principal.userId }).catch(() => false))) throw AppError.notFound();
  return principal;
}

export async function GET(): Promise<NextResponse> {
  try {
    const principal = await werkerContext();
    return NextResponse.json(await werkerOverzicht(principal));
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

// Alleen de vorm van de aanvraag; de lengte van de motivatie wordt in lib/vacatures/regels.ts gecontroleerd
const reageerSchema = z.object({
  vacatureId: z.string().regex(/^[a-f0-9]{32}$/, "Onbekende vacature"),
  motivatie: z.string().max(10_000),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = reageerSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw AppError.validation(parsed.error.issues[0]?.message ?? "Controleer de gegevens");
    const principal = await werkerContext();
    await enforceRateLimit({
      name: "vacature-reactie",
      identifier: principal.userId,
      limit: 20,
      windowSeconds: 3600,
      message: "Je hebt in een uur al veel reacties verstuurd. Probeer het straks opnieuw.",
    });
    const v = await vacature(parsed.data.vacatureId);
    // een vacature van een eigen-testbedrijf bestaat niet voor een echte werker, en andersom (lib/admin/eigen-test-regel.ts)
    const toegang = v ? await klusToegang(principal.userId, v.tenantId) : null;
    if (!v || !toegang?.zien || !toegang.reageren) throw AppError.notFound("Deze vacature bestaat niet meer.");

    const [feiten, profiel, bedrijfsrij] = await Promise.all([
      werkerFeiten(principal),
      prisma.freelancerProfile.findUnique({ where: { userId: principal.userId }, select: { homePostalCode: true, user: { select: { fullName: true, phone: true, email: true } } } }),
      prisma.tenant.findUnique({ where: { id: v.tenantId }, select: { name: true } }),
    ]);
    const bedrijf = bedrijfsrij?.name ?? "";
    // de regels vooraf, zodat een werker die niet mag geen PDOK-vraag kost; reageer() controleert ze nog eens vlak voor het vastleggen
    const vooraf = werkerVacature(v, bedrijf, feiten, await heeftGereageerd(v.id, principal.userId));
    if (vooraf.reden) throw geweigerd(vooraf.reden);

    const naam = naamVoorMatch(profiel?.user.fullName ?? principal.fullName);
    const plaats = await woonplaatsBijPostcode(profiel?.homePostalCode).catch(() => null);
    // het bedrijf moet de sollicitant kunnen benaderen: telefoon en e-mail gaan mee (de werker las dat vóór het reageren)
    const uit = await reageer({
      vacatureId: v.id,
      userId: principal.userId,
      naam,
      plaats,
      telefoon: profiel?.user.phone ?? null,
      email: profiel?.user.email ?? null,
      motivatie: parsed.data.motivatie,
      feiten,
    });
    logger.info("vacature: reactie", { vacatureId: v.id, tenantId: v.tenantId, aantal: uit.vacature.aantalReacties, max: uit.vacature.maxReacties });
    await meldNieuweReactie(uit.vacature, uit.reactie).catch((err: unknown) => logger.warn("vacature: melding niet verstuurd", { err: err instanceof Error ? err.message : String(err) }));

    // de stand van de server terug: de werker ziet meteen dat hij gereageerd heeft, en of de vacature nu vol is
    return NextResponse.json({ vacature: werkerVacature(uit.vacature, bedrijf, feiten, true) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
