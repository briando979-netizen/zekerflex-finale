import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Travailler aux Pays-Bas (30 nov 2026): "Werken in Nederland" in het Frans, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("fr");

export default function TravaillerAuxPaysBasPage() {
  return <WerkenInNederland taal="fr" />;
}
