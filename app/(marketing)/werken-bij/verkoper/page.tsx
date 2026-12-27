import type { Metadata } from "next";
import { VacaturePagina } from "@/components/marketing/VacaturePagina";
import { VACATURE_VERKOPER as V, vulVacature } from "@/lib/marketing/werken-bij";
import { canonical } from "@/lib/seo";
import { seoTitel } from "@/lib/seo-tekst";

const PATH = "/werken-bij/verkoper";
// 27 dec 2026: binnen 60 tekens, met de woorden waarop werkzoekers zoeken ("vacature verkoper", de steden)
const title = "Vacature verkoper zzp op commissie, Amsterdam en Rotterdam";
const description = vulVacature(V.kort);

export const metadata: Metadata = {
  title: { absolute: seoTitel(title) },
  description,
  keywords: ["vacature verkoper", "verkoper zzp", "sales op commissie", "acquisitie zzp", "bijverdienen sales", "vacature Amsterdam", "vacature Rotterdam"],
  ...canonical(PATH, { title, description }),
};

// De vacature voor verkopers (26 dec 2026); de opbouw staat in components/marketing/VacaturePagina.tsx.
export default function VacatureVerkoperPage() {
  return <VacaturePagina vacature={V} />;
}
