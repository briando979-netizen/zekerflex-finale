import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Posao u Nizozemskoj (30 nov 2026): "Werken in Nederland" in het Kroatisch, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("hr");

export default function PosaoUNizozemskojPage() {
  return <WerkenInNederland taal="hr" />;
}
