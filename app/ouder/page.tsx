import type { Metadata } from "next";
import { OuderPagina } from "@/components/jongeren/OuderPagina";

// /ouder#<id>.<code> (7 dec 2026): hier geeft een ouder of voogd toestemming voor werk door een jongere onder de 16
// (lib/jongeren/ouder.ts). De code staat achter het hekje en komt dus niet bij de server in het adres; het scherm stuurt
// hem in de body naar /api/ouder. Bewust buiten de marketingsite: Nederlands, geen menu, niet te vinden via zoekmachines.

export const metadata: Metadata = {
  title: "Toestemming van een ouder of voogd",
  description: "Geef als ouder of voogd toestemming voor werk via ZekerFlex door uw kind van 13, 14 of 15 jaar.",
  robots: { index: false, follow: false },
};

export default function OuderRoute() {
  return (
    <main className="mx-auto min-h-screen max-w-xl px-5 py-10">
      <p className="text-sm font-semibold text-brand-600">ZekerFlex</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Toestemming van een ouder of voogd</h1>
      <OuderPagina />
    </main>
  );
}
