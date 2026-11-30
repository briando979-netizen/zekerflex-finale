import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Arbeiten in den Niederlanden (30 nov 2026): "Werken in Nederland" in het Duits, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("de");

export default function ArbeitenInDenNiederlandenPage() {
  return <WerkenInNederland taal="de" />;
}
