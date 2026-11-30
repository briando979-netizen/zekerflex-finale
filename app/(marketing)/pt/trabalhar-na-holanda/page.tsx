import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Trabalhar na Holanda (30 nov 2026): "Werken in Nederland" in het Portugees, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("pt");

export default function TrabalharNaHolandaPage() {
  return <WerkenInNederland taal="pt" />;
}
