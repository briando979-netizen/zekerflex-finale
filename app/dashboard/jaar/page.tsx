import { redirect } from "next/navigation";
import { requirePrincipal } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { JAAR_TEKSTEN, jaarTaal } from "@/lib/i18n/jaar";
import { jaarInCijfers } from "@/lib/worker/jaar-in-cijfers";
import { jaarKaartZichtbaar, jaarVoorKaart, leesJaar } from "@/lib/worker/jaar-kern";
import { JaarVerhaal } from "@/components/app/JaarVerhaal";

export const dynamic = "force-dynamic";

// Werker → Jouw jaar (9 dec 2026): het jaar in dia's (components/app/JaarVerhaal.tsx), schermvullend boven de app.
// Alleen van 15 t/m 31 december (jaarKaartZichtbaar); daarbuiten stuurt hij door naar de klussen (eigenaar, 30 dec 2026).
// Standaard het jaar van de kaart (in januari het vorige jaar, lib/worker/jaar-kern.ts), of ?jaar=2026. De server geeft
// alleen platte gegevens door: de cijfers (lib/worker/jaar-in-cijfers.ts), de teksten in de taal van de werker
// (lib/i18n/jaar.ts) en de taal voor maandnamen en bedragen.
export default async function JaarPage({ searchParams }: { searchParams: Promise<{ jaar?: string | string[] }> }) {
  const principal = await requirePrincipal();
  const nu = new Date();
  if (!jaarKaartZichtbaar(nu)) redirect("/dashboard/klussen");
  const locale = await getLocale();
  const { jaar: gevraagd } = await searchParams;
  const jaar = leesJaar(gevraagd, nu) ?? jaarVoorKaart(nu);
  const cijfers = await jaarInCijfers(principal.userId, jaar);
  return <JaarVerhaal cijfers={cijfers} teksten={JAAR_TEKSTEN[locale]} taal={jaarTaal(locale)} />;
}
