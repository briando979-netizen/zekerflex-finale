import type { Metadata } from "next";
import { VacaturePagina } from "@/components/marketing/VacaturePagina";
import { VACATURE_VERKOPER as V, vulVacature } from "@/lib/marketing/werken-bij";
import { canonical } from "@/lib/seo";

const PATH = "/werken-bij/verkoper";
const title = "Vacature: verkoper (zzp) bij ZekerFlex in Amsterdam of Rotterdam";
const description = vulVacature(V.kort);

export const metadata: Metadata = {
  title,
  description,
  keywords: ["vacature verkoper", "verkoper zzp", "sales op commissie", "acquisitie zzp", "bijverdienen sales", "vacature Amsterdam", "vacature Rotterdam"],
  ...canonical(PATH, { title, description }),
};

// De vacature voor verkopers (26 dec 2026); de opbouw staat in components/marketing/VacaturePagina.tsx.
export default function VacatureVerkoperPage() {
  return <VacaturePagina vacature={V} />;
}
