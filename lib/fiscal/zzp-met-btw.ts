import type { FiscalProfile } from "@/lib/fiscal/store";
import type { ViesResult } from "@/lib/integrations/vies";

// ---------------------------------------------------------------------------
// Een uitzendkracht die een gewone klus wil doen (30 dec 2026, eigenaar): "wil je deze klus doen, dan is er minimaal een
// btw-nummer nodig". Vult hij het in (components/app/ReageerBlokSheet.tsx), dan wordt zijn account vanzelf zzp'er. Alleen
// een nummer dat VIES goedkeurt zet de werkvorm om. Bij een fout of als VIES even weg is, blijft alles zoals het was: anders
// zou een nieuwe zzp'er meteen zijn 2 proefklussen krijgen zonder nummer (lib/fiscal/eligibility.ts), en dat is hier niet
// de bedoeling. Wie al zzp'er of flexwerker is, houdt zijn werkvorm; alleen het nummer komt erbij.
// Puur op de afhankelijkheden na, zodat de test zonder database draait (tests/zzp-met-btw.test.ts).
// ---------------------------------------------------------------------------

export type ZzpMetBtwFout = "btw-vorm" | "btw-ongeldig" | "btw-onbereikbaar" | "btw-dubbel";

export type ZzpMetBtwUitkomst =
  | { ok: true; vatNumber: string; werdZzp: boolean }
  | { ok: false; code: ZzpMetBtwFout };

export interface ZzpMetBtwDeps {
  getFiscal(userId: string): Promise<FiscalProfile>;
  setFiscal(userId: string, patch: Partial<FiscalProfile>): Promise<FiscalProfile>;
  checkVies(nummer: string): Promise<ViesResult>;
  btwBijAnderAccount(userId: string, vatNumber: string): Promise<boolean>;
  /** de btw-vlag en het nummer ook op het freelancerprofiel (de matching leest die, niet de fiscale KV) */
  naarProfiel(userId: string, f: { vatNumber: string | null; vatValid: boolean }): Promise<void>;
  now?: () => Date;
}

/** Spaties, punten en streepjes weg, hoofdletters: "nl 1234.56789 b01" wordt "NL123456789B01". */
export function schoonBtwNummer(invoer: string): string {
  return invoer.replace(/[\s.-]/g, "").toUpperCase();
}

/** Ziet het eruit als een btw-nummer uit de EU: twee letters van het land en daarna 2 tot 13 cijfers of letters, met cijfers. */
export function lijktBtwNummer(schoon: string): boolean {
  return /^[A-Z]{2}[0-9A-Z]{2,13}$/.test(schoon) && /\d/.test(schoon.slice(2));
}

export async function wordZzpMetBtw(userId: string, invoer: string, deps: ZzpMetBtwDeps): Promise<ZzpMetBtwUitkomst> {
  const schoon = schoonBtwNummer(invoer);
  if (!lijktBtwNummer(schoon)) return { ok: false, code: "btw-vorm" };

  const res = await deps.checkVies(schoon);
  if (res.status === "malformed") return { ok: false, code: "btw-vorm" };
  if (res.status === "unavailable") return { ok: false, code: "btw-onbereikbaar" };
  if (res.status !== "valid") return { ok: false, code: "btw-ongeldig" };
  // een geldig nummer dat al bij een ander account hoort, nemen we niet over (zoals PUT /api/me/fiscal en de aanmelding)
  if (await deps.btwBijAnderAccount(userId, res.vatNumber)) return { ok: false, code: "btw-dubbel" };

  const voor = await deps.getFiscal(userId);
  const werdZzp = voor.workerKind !== "zzp" && voor.workerKind !== "flexwerker";
  const opgeslagen = await deps.setFiscal(userId, {
    workerKind: werdZzp ? "zzp" : voor.workerKind,
    vatNumber: res.vatNumber,
    vatValid: true,
    vatStatus: "validated",
    vatCheckedAt: (deps.now?.() ?? new Date()).toISOString(),
    // een vastgezette verloning uit de uitzendtijd zou de werker op het spoor van een uitzendkracht houden (invoiceModeFor)
    ...(voor.invoiceMode === "payroll" ? { invoiceMode: null } : {}),
  });
  await deps.naarProfiel(userId, { vatNumber: opgeslagen.vatNumber, vatValid: opgeslagen.vatValid });
  return { ok: true, vatNumber: res.vatNumber, werdZzp };
}
