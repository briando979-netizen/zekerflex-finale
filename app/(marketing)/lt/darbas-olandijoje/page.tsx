import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Darbas Olandijoje (30 nov 2026): "Werken in Nederland" in het Litouws, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("lt");

export default function DarbasOlandijojePage() {
  return <WerkenInNederland taal="lt" />;
}
