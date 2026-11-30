import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Работа в Холандия (30 nov 2026): "Werken in Nederland" in het Bulgaars, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("bg");

export default function RabotaVHolandiyaPage() {
  return <WerkenInNederland taal="bg" />;
}
