// ---------------------------------------------------------------------------
// Het antwoord van /api/onboarding als de werker zelf nog een keer een selfie mag maken (17 dec 2026, eigenaar: "laat de werker
// zelf opnieuw een selfie maken ... met tips: goed licht, recht in de camera, geen bril of pet"). Puur bestand. De teksten staan
// in lib/i18n/id-redenen.ts (vijf talen); het scherm (components/app/IdScan.tsx) toont ze in één melding boven de camera.
// ---------------------------------------------------------------------------

import type { Locale } from "@/lib/i18n/config";
import { idRedenNl, vertaalIdTekst } from "@/lib/i18n/id-redenen";
import type { HerkansingReden } from "@/lib/kyc/gezicht/herkansing";
import { vulIn } from "@/lib/i18n/vul-in";

export interface SelfieOpnieuwAntwoord {
  outcome: "selfie_opnieuw";
  /** de eerste regel: wat er mis was en dat een nieuwe selfie volgt */
  summary: string;
  /** de regels onder elkaar: wat er mis was, de tips, en de hoeveelste extra poging het is */
  reasons: string[];
  /** de hoeveelste extra poging dit is, en het hoogste aantal */
  poging: number;
  max: number;
}

const WAT: Record<HerkansingReden, "gezicht.opnieuwLaag" | "gezicht.opnieuwOnduidelijk" | "gezicht.opnieuwBeweging"> = {
  laag: "gezicht.opnieuwLaag",
  onduidelijk: "gezicht.opnieuwOnduidelijk",
  beweging: "gezicht.opnieuwBeweging",
};

export function selfieOpnieuwAntwoord(s: { reden: HerkansingReden; poging: number; max: number }, taal: Locale): SelfieOpnieuwAntwoord {
  const wat = idRedenNl(WAT[s.reden]);
  const poging = vulIn(idRedenNl("gezicht.opnieuwPoging"), { n: s.poging, max: s.max });
  const reasons = [wat, idRedenNl("gezicht.tips"), poging].map((t) => vertaalIdTekst(t, taal));
  return { outcome: "selfie_opnieuw", summary: reasons[0] ?? wat, reasons, poging: s.poging, max: s.max };
}
