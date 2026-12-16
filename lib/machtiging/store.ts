import { kvGet, kvSet } from "@/lib/storage/kv";
import { recordAudit } from "@/lib/audit";
import { alsMachtigingRecord, machtigingStand, naIntrekken, naOpnieuwGeven, type MachtigingRecord, type MachtigingStand } from "@/lib/machtiging/kern";

// De opslag van de machtiging om te factureren (lib/machtiging/kern.ts): machtiging:<userId> in de KV, zonder schemawijziging.
// Intrekken en opnieuw geven komen in het auditlog (categorie AGREEMENT); de KV-regel gaat weg met het account.

export const machtigingSleutel = (userId: string): string => `machtiging:${userId}`;

export async function leesMachtigingRecord(userId: string): Promise<MachtigingRecord | null> {
  return alsMachtigingRecord(await kvGet<unknown>(machtigingSleutel(userId)));
}

/** De stand voor het scherm; `aangemeldOp` is het moment waarop het account is aangemaakt (de machtiging gaf hij bij de aanmelding). */
export async function leesMachtigingStand(userId: string, aangemeldOp: Date | null | undefined): Promise<MachtigingStand> {
  return machtigingStand(await kvGet<unknown>(machtigingSleutel(userId)), aangemeldOp);
}

/** Trekt de machtiging in. Een tweede keer (al ingetrokken) verandert niets en schrijft niets in het auditlog. */
export async function trekMachtigingIn(userId: string, nu: Date = new Date()): Promise<MachtigingRecord> {
  const vorig = await kvGet<unknown>(machtigingSleutel(userId));
  const huidig = alsMachtigingRecord(vorig);
  if (huidig?.stand === "ingetrokken") return huidig;
  const nieuw = naIntrekken(vorig, nu);
  await kvSet(machtigingSleutel(userId), nieuw);
  await recordAudit({
    category: "AGREEMENT",
    action: "machtiging.ingetrokken",
    severity: "warning",
    summary: "Een werker trok de machtiging om te factureren in: geen nieuwe klussen aannemen; al gewerkte klussen worden nog gefactureerd en uitbetaald",
    actorUserId: userId,
    targetType: "user",
    targetId: userId,
    metadata: { ingetrokkenOp: nieuw.ingetrokkenOp },
  });
  return nieuw;
}

/** Geeft de machtiging opnieuw. Is hij al actief, dan verandert er niets en schrijft het geen auditregel. */
export async function geefMachtigingOpnieuw(userId: string, nu: Date = new Date()): Promise<MachtigingRecord> {
  const vorig = await kvGet<unknown>(machtigingSleutel(userId));
  const huidig = alsMachtigingRecord(vorig);
  if (huidig?.stand !== "ingetrokken") return huidig ?? { stand: "actief", ingetrokkenOp: null, opnieuwGegevenOp: null };
  const nieuw = naOpnieuwGeven(vorig, nu);
  await kvSet(machtigingSleutel(userId), nieuw);
  await recordAudit({
    category: "AGREEMENT",
    action: "machtiging.opnieuw-gegeven",
    summary: "Een werker gaf de machtiging om te factureren opnieuw",
    actorUserId: userId,
    targetType: "user",
    targetId: userId,
    metadata: { opnieuwGegevenOp: nieuw.opnieuwGegevenOp, ingetrokkenOp: nieuw.ingetrokkenOp },
  });
  return nieuw;
}
