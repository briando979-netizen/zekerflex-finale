import type { Locale } from "@/lib/i18n/config";
import { KLUS_EXTRA_TEKSTEN, vulGetal, vulIn } from "@/lib/i18n/klus-extra";
import { MIN_METINGEN, type BedrijfCijfers } from "@/lib/employer/bedrijf-cijfers-kern";

// ---------------------------------------------------------------------------
// "Algemene info" op de beoordelingen van het eigen bedrijf (app/werkgever/reviews/page.tsx; 9 dec 2026): wat werkers bij een klus
// van dit bedrijf zien onder "Over {bedrijf}" (app/dashboard/klussen/[shiftId]/page.tsx). Dezelfde cijfers (lib/employer/bedrijf-cijfers.ts),
// dezelfde zinnen (lib/i18n/klus-extra.ts) en dezelfde pictogrammen, zodat het bedrijf precies leest wat werkers lezen. Puur.
//   - kiest   : alleen als er een cijfer is (anders ziet de werker een algemene zin, en die hoort niet bij dit bedrijf);
//   - betaalt : het cijfer, of een neutrale regel "nog niet genoeg gegevens" (nooit een verzonnen termijn). Een uitzendpartner
//               slaat de regel over: bij zijn klussen krijgt de werker zijn loon van het bureau en ziet hij geen betaaltermijn.
// De antwoordtijd (reageertDagen) staat er niet: die vraagt de reactielijst van het hele platform uit KV, te duur voor deze pagina.
// ---------------------------------------------------------------------------

export interface InfoRegel {
  /** hetzelfde pictogram als op de kluspagina van de werker */
  icoon: string;
  tekst: string;
  /** geen cijfer: de neutrale regel (rustiger getoond) */
  leeg?: true;
}

export function algemeneInfoRegels(
  cijfers: BedrijfCijfers,
  opties: {
    taal: Locale;
    uitzendPartner: boolean;
    /** "Betaaltermijn: nog niet genoeg gegevens …" met {n} = het minimum aantal betaalde facturen (lib/i18n/dictionaries.ts: reviews) */
    geenBetaaltermijn: string;
  },
): InfoRegel[] {
  const kx = KLUS_EXTRA_TEKSTEN[opties.taal].cijfers;
  const regels: InfoRegel[] = [];
  // dezelfde volgorde als bij de werker: eerst kiezen, dan betalen
  if (cijfers.kiestProcent !== null) regels.push({ icoon: "🙂", tekst: vulIn(kx.kiest, { n: cijfers.kiestProcent }) });
  if (!opties.uitzendPartner) {
    regels.push(
      cijfers.betaaltDagen !== null
        ? { icoon: "🐖", tekst: vulGetal(opties.taal, kx.betaalt, cijfers.betaaltDagen) }
        : { icoon: "🐖", tekst: vulIn(opties.geenBetaaltermijn, { n: MIN_METINGEN }), leeg: true },
    );
  }
  return regels;
}
