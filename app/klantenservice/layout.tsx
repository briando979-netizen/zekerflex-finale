import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPrincipal } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Klantenservice", robots: { index: false } };

// De klantenservice-werkplek (/klantenservice, lib/klantenservice): een eigen, schermvullende omgeving voor medewerkers die
// het beheer heeft uitgenodigd. Zonder sessie naar het inlogscherm; wie geen medewerker is, ziet op de pagina een uitleg.
export default async function KlantenserviceLayout({ children }: { children: React.ReactNode }) {
  const principal = await getPrincipal();
  if (!principal) redirect("/login?callbackUrl=/klantenservice");
  return (
    <>
      <a href="#main" className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-[100] focus-visible:rounded-lg focus-visible:bg-brand-600 focus-visible:px-4 focus-visible:py-2 focus-visible:font-semibold focus-visible:text-white focus-visible:shadow-lg">
        Naar de inhoud
      </a>
      {children}
    </>
  );
}
