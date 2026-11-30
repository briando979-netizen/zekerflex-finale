import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Práce v Nizozemsku (30 nov 2026): "Werken in Nederland" in het Tsjechisch, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("cs");

export default function PraceVNizozemskuPage() {
  return <WerkenInNederland taal="cs" />;
}
