import { NextResponse } from "next/server";
import { checkInternalToken } from "@/lib/internal-auth";
import { recordCronRun } from "@/lib/metrics";
import { logger } from "@/lib/logger";
import { ruimChipOp } from "@/lib/kyc/chip/sessie";
import { ruimOverdrachtOp } from "@/lib/kyc/overdracht";
import { ruimLiveReeksOp } from "@/lib/kyc/gezicht/reeks-opslag";
import { ruimSelfiePogingenOp } from "@/lib/kyc/gezicht/herkansing";
import { herhaalGezichtControles } from "@/lib/onboarding/gezicht-later";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Cron (elke 15 min): de verzegelde chipgegevens van de ID-controle (MRZ-sleutel,
// chipsessies, uitslagen) echt wissen als ze te oud zijn. KV kent geen
// verlooptijd, dus zonder deze taak bleven ze staan. Ook achtergebleven
// overdrachten naar de telefoon (lib/kyc/overdracht.ts), met hun foto's, en live reeksen van de
// selfies van een afgebroken scan (lib/kyc/gezicht/reeks-opslag.ts) en de tellers van "nog een selfie" (herkansing.ts).
// Daarnaast (17 dec 2026): een wachtende ID-controle waarvan de gezichtscontrole niet kon draaien (een uitrol, te weinig
// geheugen) wordt opnieuw gemeten en beoordeeld (lib/onboarding/gezicht-later.ts). Eigen shared-secret auth.
async function handle(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  }
  try {
    // de reeksen zijn alleen getallen: een fout daar mag het wissen van de chipgegevens niet tegenhouden
    const gewist = (await ruimChipOp()) + (await ruimOverdrachtOp()) + (await ruimLiveReeksOp().catch(() => 0)) + (await ruimSelfiePogingenOp().catch(() => 0));
    // een fout bij het opnieuw meten mag het opruimen niet laten mislukken; de volgende ronde probeert het weer
    const later = await herhaalGezichtControles().catch((err: unknown) => {
      logger.warn("gezicht-later mislukt", { error: (err as Error).message });
      return null;
    });
    recordCronRun("chip-opruimen", true);
    return NextResponse.json({ gewist, ...(later && later.gekeken > 0 ? { gezichtOpnieuw: later } : {}) });
  } catch (err) {
    recordCronRun("chip-opruimen", false);
    logger.error("chip-opruimen mislukt", { error: (err as Error).message });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Opruimen mislukt" } }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
