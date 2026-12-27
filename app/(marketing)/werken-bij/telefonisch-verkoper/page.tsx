import type { Metadata } from "next";
import { VacaturePagina } from "@/components/marketing/VacaturePagina";
import { VACATURE_TELEFONISCH as V, vulVacature } from "@/lib/marketing/werken-bij";
import { canonical } from "@/lib/seo";
import { seoTitel } from "@/lib/seo-tekst";

const PATH = "/werken-bij/telefonisch-verkoper";
// 27 dec 2026: binnen 60 tekens, met de woorden waarop werkzoekers zoeken ("thuiswerk vacature", "telefonisch verkoper")
const title = "Thuiswerk vacature: telefonisch verkoper op commissiebasis";
const description = vulVacature(V.kort);

export const metadata: Metadata = {
  title: { absolute: seoTitel(title) },
  description,
  keywords: ["telefonisch verkoper", "thuiswerk vacature", "verkoper vanuit huis", "zzp op commissie", "acquisitie zzp", "bijverdienen vanuit huis"],
  ...canonical(PATH, { title, description }),
};

// De vacature voor telefonisch verkopers vanuit huis (27 dec 2026); de opbouw staat in components/marketing/VacaturePagina.tsx.
export default function VacatureTelefonischPage() {
  return <VacaturePagina vacature={V} />;
}
