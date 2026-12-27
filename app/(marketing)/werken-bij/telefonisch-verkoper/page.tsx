import type { Metadata } from "next";
import { VacaturePagina } from "@/components/marketing/VacaturePagina";
import { VACATURE_TELEFONISCH as V, vulVacature } from "@/lib/marketing/werken-bij";
import { canonical } from "@/lib/seo";

const PATH = "/werken-bij/telefonisch-verkoper";
const title = "Vacature: telefonisch verkoper (zzp, vanuit huis) bij ZekerFlex";
const description = vulVacature(V.kort);

export const metadata: Metadata = {
  title,
  description,
  keywords: ["telefonisch verkoper", "thuiswerk vacature", "verkoper vanuit huis", "zzp op commissie", "acquisitie zzp", "bijverdienen vanuit huis"],
  ...canonical(PATH, { title, description }),
};

// De vacature voor telefonisch verkopers vanuit huis (27 dec 2026); de opbouw staat in components/marketing/VacaturePagina.tsx.
export default function VacatureTelefonischPage() {
  return <VacaturePagina vacature={V} />;
}
