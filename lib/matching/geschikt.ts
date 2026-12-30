import { getFiscal, invoiceModeFor } from "@/lib/fiscal/store";
import { korZonderBtw } from "@/lib/fiscal/bedrijf-ok";
import { ondernemingGeldig, zzpGeschikt } from "@/lib/matching/onderneming";
import { ZEKERFLEX_UITZENDER } from "@/lib/uitzend/model";
import { machtigingIngetrokken } from "@/lib/machtiging/poort";

// ---------------------------------------------------------------------------
// Mag deze werker deze klus doen? Eén regel voor de matching (lib/matching/
// engine.ts, planner, spoedoproep, geo-push) én het overnemen van een klus
// (lib/replacements/reassign.ts, app/api/me/replacement/respond). Een los
// bestand, zodat die laatste niet de hele matching (Redis-slot, meldingen)
// hoeven mee te laden.
// ---------------------------------------------------------------------------

/**
 * vatValid/kvkValid qualifies a zzp'er/flexwerker — but an uitzendkracht has
 * neither by design (ZekerFlex is their employer, no KVK/btw needed), so a
 * plain vatValid+kvkValid filter would exclude every uitzendkracht from ever
 * being auto-matched at all. workerKind lives in the fiscal KV store, not a
 * DB column, so that lookup only runs for candidates who need it: not
 * zzp-eligible, or the shift is reserved for uitzendkrachten outright.
 * A zzp'er from abroad without a KVK counts through a valid EU VAT number
 * (VIES) instead: lib/matching/onderneming.ts.
 *
 * Dus: een gewone klus kan naar een zzp'er met een geldige inschrijving of naar
 * een uitzendkracht; een klus via het uitzendbureau alleen naar een uitzendkracht.
 * Een klus van een uitzendpartner (lib/uitzend/partners-kern.ts) mag naar iedereen: het bureau is daar de werkgever
 * en sluit zelf het contract, dus KVK of een ZekerFlex-uitzendovereenkomst doet er niet toe.
 * Een flexwerker met de KOR (30 dec 2026, eigenaar) heeft alleen een KVK-nummer en geen btw-nummer: die telt ook, zoals bij
 * reageren en uitbetalen (lib/fiscal/eligibility.ts: KVK, óf btw, óf de KOR). Vóór die dag kreeg hij nooit een klus aangeboden.
 */
export async function isMatchEligibleWorker(
  profile: { userId: string; vatValid: boolean; kvkValid: boolean; country: string },
  viaUitzendbureau: boolean,
  uitzendPartner = false,
): Promise<boolean> {
  if (!(await geschiktVoorKlus(profile, viaUitzendbureau, uitzendPartner))) return false;
  // wie de machtiging om te factureren introk, krijgt geen nieuwe klus toegewezen of aangeboden (lib/machtiging/poort.ts);
  // pas na de gewone regels, zodat de KV alleen wordt gelezen voor werkers die verder wel in aanmerking komen
  return !(await machtigingIngetrokken(profile.userId));
}

async function geschiktVoorKlus(
  profile: { userId: string; vatValid: boolean; kvkValid: boolean; country: string },
  viaUitzendbureau: boolean,
  uitzendPartner: boolean,
): Promise<boolean> {
  if (uitzendPartner) return true;
  const zzpEligible = zzpGeschikt(profile);
  if (zzpEligible && !viaUitzendbureau) return true;
  // ingeschreven (KVK) maar geen geldig btw-nummer: met de KOR mag dat, dan staat er geen btw op de factuur
  const korMogelijk = !viaUitzendbureau && ondernemingGeldig(profile);
  // ZekerFlex is zelf geen uitzender meer (lib/uitzend/model.ts): een uitzendkracht alleen bij een uitzendpartner (hierboven)
  if (!korMogelijk && !ZEKERFLEX_UITZENDER) return false;
  const fiscal = await getFiscal(profile.userId);
  if (korMogelijk && korZonderBtw(fiscal, false)) return true;
  if (!ZEKERFLEX_UITZENDER) return false;
  return invoiceModeFor(fiscal) === "payroll";
}
