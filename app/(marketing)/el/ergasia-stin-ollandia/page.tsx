import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Εργασία στην Ολλανδία (30 nov 2026): "Werken in Nederland" in het Grieks, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("el");

export default function ErgasiaStinOllandiaPage() {
  return <WerkenInNederland taal="el" />;
}
