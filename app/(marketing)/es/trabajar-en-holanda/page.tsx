import { WerkenInNederland } from "@/components/marketing/WerkenInNederland";
import { winMetadata } from "@/lib/marketing/werken-in-nederland-seo";

// Trabajar en Holanda (30 nov 2026): "Werken in Nederland" in het Spaans, met hreflang naar de andere talen. Tekst in lib/marketing/werken-in-nederland.ts.
export const metadata = winMetadata("es");

export default function TrabajarEnHolandaPage() {
  return <WerkenInNederland taal="es" />;
}
