import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Darbs Nīderlandē (30 nov 2026): "Werken in Nederland" in het Lets, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("lv");

export default function DarbsNiderlandePage() {
  return <WerkenInNederland taal="lv" />;
}
