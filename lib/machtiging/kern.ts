// ---------------------------------------------------------------------------
// De machtiging om te factureren (self-billing), puur (16 dec 2026). Een zzp'er of flexwerker machtigt ZekerFlex om na
// goedkeuring van de uren de factuur op zijn naam aan de opdrachtgever op te maken en de betaling door te zetten
// (voorwaarden art. 4). Die machtiging kan hij op elk moment intrekken; opnieuw geven kan ook.
//
// Standaard is de machtiging actief: er is bij de aanmelding akkoord gegaan met de voorwaarden en er staat dus niets in
// de KV. Alleen een intrekking (en een nieuwe machtiging daarna) laat een regel achter: machtiging:<userId>, per
// gebruiker, wisbaar met het account (ERASABLE_KV_PREFIXES in lib/privacy/user-kv.ts). Het moment van intrekken en van
// opnieuw geven staat ook in het auditlog (lib/machtiging/store.ts).
// ---------------------------------------------------------------------------

export interface MachtigingRecord {
  stand: "actief" | "ingetrokken";
  /** het laatste moment waarop de werker de machtiging introk (ISO), ook na een nieuwe machtiging */
  ingetrokkenOp: string | null;
  /** het laatste moment waarop de werker de machtiging opnieuw gaf (ISO) */
  opnieuwGegevenOp: string | null;
}

/** Wat het scherm toont. */
export interface MachtigingStand {
  actief: boolean;
  /** sinds wanneer de machtiging actief is (ISO): het moment van opnieuw geven, anders de aanmelding; null als dat niet bekend is */
  actiefSinds: string | null;
  /** wanneer de machtiging is ingetrokken (ISO); alleen als hij nu is ingetrokken */
  ingetrokkenOp: string | null;
}

const isoOfNull = (v: unknown): string | null => (typeof v === "string" && v.length > 0 && Number.isFinite(Date.parse(v)) ? v : null);

/** Een bewaarde waarde als record; alles wat er anders uitziet (leeg, kapot) telt als "geen record": de machtiging is dan actief. */
export function alsMachtigingRecord(raw: unknown): MachtigingRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const stand: MachtigingRecord["stand"] | null = r.stand === "actief" ? "actief" : r.stand === "ingetrokken" ? "ingetrokken" : null;
  if (!stand) return null;
  return { stand, ingetrokkenOp: isoOfNull(r.ingetrokkenOp), opnieuwGegevenOp: isoOfNull(r.opnieuwGegevenOp) };
}

/** Is de machtiging ingetrokken? Zonder (bruikbaar) record niet. */
export function machtigingIngetrokkenIn(raw: unknown): boolean {
  return alsMachtigingRecord(raw)?.stand === "ingetrokken";
}

/** De stand voor het scherm uit het bewaarde record en het moment van aanmelden. */
export function machtigingStand(raw: unknown, aangemeldOp: Date | null | undefined): MachtigingStand {
  const r = alsMachtigingRecord(raw);
  if (r?.stand === "ingetrokken") return { actief: false, actiefSinds: null, ingetrokkenOp: r.ingetrokkenOp };
  return { actief: true, actiefSinds: r?.opnieuwGegevenOp ?? (aangemeldOp ? aangemeldOp.toISOString() : null), ingetrokkenOp: null };
}

/** Het record na intrekken. */
export function naIntrekken(vorig: unknown, nu: Date): MachtigingRecord {
  const v = alsMachtigingRecord(vorig);
  return { stand: "ingetrokken", ingetrokkenOp: nu.toISOString(), opnieuwGegevenOp: v?.opnieuwGegevenOp ?? null };
}

/** Het record na opnieuw geven. */
export function naOpnieuwGeven(vorig: unknown, nu: Date): MachtigingRecord {
  const v = alsMachtigingRecord(vorig);
  return { stand: "actief", ingetrokkenOp: v?.ingetrokkenOp ?? null, opnieuwGegevenOp: nu.toISOString() };
}
