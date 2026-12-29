import { BelgieHub } from "@/components/marketing/BuitenlandLanding";
import { isBelgischeKlus } from "@/lib/belgie/klus-kern";
import { publicOpenShifts } from "@/lib/public-shifts";
import { belgieHubMetadata } from "@/lib/seo-belgie";

export const revalidate = 900;

// ZekerFlex in België (29 dec 2026): studentenjobs en flexi-jobs in Vlaanderen. Tekst in lib/seo-belgie.ts.
export const metadata = belgieHubMetadata();

export default async function BelgiePage() {
  const alle = await publicOpenShifts().catch(() => []);
  return <BelgieHub shifts={alle.filter((s) => isBelgischeKlus(s.postalCode)).slice(0, 12)} />;
}
