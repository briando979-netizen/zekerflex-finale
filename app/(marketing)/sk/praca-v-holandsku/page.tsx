import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Práca v Holandsku (30 nov 2026): "Werken in Nederland" in het Slowaaks, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("sk");

export default function PracaVHolandskuPage() {
  return <WerkenInNederland taal="sk" />;
}
