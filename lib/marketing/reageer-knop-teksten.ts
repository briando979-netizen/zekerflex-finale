import { vt } from "@/lib/i18n/site";

// De knop op een openbare klus (components/marketing/ReageerKnop.tsx, clientonderdeel): de pagina geeft deze zin via <SiteZinnen>
// vertaald mee (app/(marketing)/klussen/[id]/page.tsx). Puur bestand.
export const REAGEER_TEKSTEN = {
  knop: vt("Reageer op deze klus"),
} as const;
