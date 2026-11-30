import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Lavorare in Olanda (30 nov 2026): "Werken in Nederland" in het Italiaans, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("it");

export default function LavorareInOlandaPage() {
  return <WerkenInNederland taal="it" />;
}
