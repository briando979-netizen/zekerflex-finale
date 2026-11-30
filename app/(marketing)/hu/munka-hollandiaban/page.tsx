import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Munka Hollandiában (30 nov 2026): "Werken in Nederland" in het Hongaars, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("hu");

export default function MunkaHollandiabanPage() {
  return <WerkenInNederland taal="hu" />;
}
