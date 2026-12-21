import { NextResponse } from "next/server";
import { z } from "zod";
import { hasRole, requirePrincipal, type Principal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { eisBedrijfGecontroleerd } from "@/lib/company/verified";
import { featureEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import { plaats, reactiesVan, sluit } from "@/lib/vacatures/opslag";
import { bedrijfOverzicht } from "@/lib/vacatures/overzicht";
import { VACATURES_VLAG, bedrijfReactie, teFactureren, valideerVacature, type BedrijfVacature, type Vacature } from "@/lib/vacatures/regels";

// Vacatures van een opdrachtgever (lib/vacatures): GET de eigen vacatures met hun reacties, POST plaatsen, PATCH sluiten.
// Achter de vlag "vacatures": staat die uit, dan is de route er niet (404). Het bedrijf komt uit de sessie, nooit uit de aanvraag.
// Er wordt hier nog niets gefactureerd: elke reactie legt de prijs vast en het scherm toont "te factureren" (lib/vacatures/regels.ts).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function bedrijfsContext(): Promise<{ principal: Principal; tenantId: string; tenantIds: string[] }> {
  const principal = await requirePrincipal();
  if (!(await featureEnabled(VACATURES_VLAG, { userId: principal.userId }).catch(() => false))) throw AppError.notFound();
  const scope = await resolveEmployerScope(principal);
  const tenantId = scope.tenantIds[0];
  if (!tenantId) throw AppError.forbidden("Alleen voor opdrachtgevers.");
  return { principal, tenantId, tenantIds: scope.tenantIds };
}

async function metReacties(v: Vacature): Promise<BedrijfVacature> {
  const reacties = await reactiesVan(v.id);
  return { vacature: v, reacties: reacties.map(bedrijfReactie), teFactureren: teFactureren(reacties) };
}

export async function GET(): Promise<NextResponse> {
  try {
    const { tenantId } = await bedrijfsContext();
    return NextResponse.json({ vacatures: await bedrijfOverzicht(tenantId) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

// Alleen de vorm van de aanvraag; de regels (lengtes, grenzen, het akkoord) staan in lib/vacatures/regels.ts, ook voor het formulier
const plaatsSchema = z.object({
  titel: z.string().max(1_000),
  omschrijving: z.string().max(20_000),
  plaats: z.string().max(1_000),
  soort: z.string().max(50),
  urenPerWeek: z.number().finite().nullable().optional(),
  loonTekst: z.string().max(1_000).nullable().optional(),
  maxReacties: z.number().finite().optional(),
  akkoordPrijs: z.boolean().optional(),
  gezienPrijsCents: z.number().finite().optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = plaatsSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw AppError.validation(parsed.error.issues[0]?.message ?? "Controleer de gegevens");
    const { principal, tenantId } = await bedrijfsContext();
    // een vacature kost geld per reactie: alleen een beheerder van het bedrijf, en pas na de controle van het bedrijf (423, lib/company/verified.ts)
    if (!hasRole(principal, "HQ_ADMIN", "PLATFORM_ADMIN")) {
      throw AppError.alleenBeheerder("Alleen een beheerder van het bedrijf kan een vacature plaatsen: elke reactie kost geld.");
    }
    await eisBedrijfGecontroleerd(tenantId);
    await enforceRateLimit({
      name: "vacature-plaatsen",
      identifier: tenantId,
      limit: 10,
      windowSeconds: 3600,
      message: "Te veel vacatures in een uur. Probeer het straks opnieuw.",
    });
    const controle = valideerVacature(parsed.data);
    if (!controle.ok) throw AppError.validation(controle.fout, { veld: controle.veld });
    const v = await plaats({ ...controle.waarde, tenantId, geplaatstDoor: principal.userId });
    logger.info("vacature geplaatst", { vacatureId: v.id, tenantId, maxReacties: v.maxReacties });
    return NextResponse.json({ vacature: await metReacties(v) }, { status: 201 });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

const sluitSchema = z.object({ id: z.string().regex(/^[a-f0-9]{32}$/, "Onbekende vacature") });

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const parsed = sluitSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw AppError.validation(parsed.error.issues[0]?.message ?? "Controleer de gegevens");
    const { tenantIds } = await bedrijfsContext();
    const v = await sluit(parsed.data.id, tenantIds);
    return NextResponse.json({ vacature: await metReacties(v) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
