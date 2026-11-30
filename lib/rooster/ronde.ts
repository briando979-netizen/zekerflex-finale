import { featureEnabled } from "@/lib/flags";
import { ROOSTER_VLAG } from "@/lib/rooster/types";
import { logger } from "@/lib/logger";
import { alleActieveKoppelingen } from "@/lib/rooster/store";
import { synchroniseerKoppeling, type SyncUitslag } from "@/lib/rooster/uitvoeren";

// De ronde van elke 5 minuten (deploy/cron/entrypoint.sh → /api/internal/rooster/sync): elke actieve roosterkoppeling één
// keer synchroniseren (bouwopdracht §4: zonder webhooks elke 5 minuten de open diensten van de komende 14 dagen). Eén
// koppeling tegelijk, met een tijdsbudget: wat niet past, komt de volgende ronde. Met de vlag uit doet hij niets.

export const ROOSTER_SYNC_JOB = "rooster-sync";
export { ROOSTER_VLAG };

export interface RondeUitslag {
  aan: boolean;
  koppelingen: number;
  gedaan: number;
  fouten: number;
  totaal: Omit<SyncUitslag, "fout">;
}

export async function roosterRonde(nu = new Date(), budgetMs = 80_000): Promise<RondeUitslag> {
  const totaal = { opgehaald: 0, nieuw: 0, doorgezet: 0, aangepast: 0, geannuleerd: 0, conflicten: 0, teruggeschreven: 0 };
  if (!(await featureEnabled(ROOSTER_VLAG))) return { aan: false, koppelingen: 0, gedaan: 0, fouten: 0, totaal };
  const koppelingen = await alleActieveKoppelingen();
  const start = Date.now();
  let gedaan = 0;
  let fouten = 0;
  for (const k of koppelingen) {
    if (Date.now() - start > budgetMs) break;
    try {
      const u = await synchroniseerKoppeling(k, nu);
      gedaan++;
      if (u.fout) fouten++;
      for (const s of Object.keys(totaal) as (keyof typeof totaal)[]) totaal[s] += u[s];
    } catch (e) {
      fouten++;
      logger.warn("rooster-ronde: koppeling overgeslagen", { provider: k.provider, soort: e instanceof Error ? e.name : "onbekend" });
    }
  }
  return { aan: true, koppelingen: koppelingen.length, gedaan, fouten, totaal };
}
