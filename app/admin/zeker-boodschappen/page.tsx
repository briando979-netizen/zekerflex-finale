import { getPrincipal, hasRole } from "@/lib/auth";
import { PageHead } from "@/components/admin/kit";

export const dynamic = "force-dynamic";

// ZekerFlex Boodschappen (13 dec 2026; heette eerst Zeker Boodschappen): de bezorgwinkel van de eigenaar draait als eigen dienst op
// boodschappen.zekerflex.com, met een eigen beheer (bestellingen, winst, klantenservice-chat, producten) en een eigen
// inlogcode. Deze pagina is alleen de deur ernaartoe: er komen geen gegevens van de winkel in de app.
const WINKEL = "https://boodschappen.zekerflex.com";
const DEUREN = [
  { href: `${WINKEL}/beheer`, titel: "Beheer van de winkel", tekst: "Bestellingen en winst, klantenservice-chat, beoordelingen, producten en instellingen. Je logt in met de beheercode van de winkel." },
  { href: `${WINKEL}/werk`, titel: "Bezorgers-app", tekst: "Wat inpakkers en bezorgers zien: open bestellingen, de kaart en de paklijst. Inloggen met de werkcode." },
  { href: WINKEL, titel: "De winkel zelf", tekst: "Wat de klant ziet: bestellen, de bestelling volgen op de kaart en een beoordeling geven." },
];

export default async function ZekerBoodschappenPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="ZekerFlex Boodschappen is alleen beschikbaar voor platformbeheerders." />;
  }
  return (
    <div className="space-y-6">
      <PageHead title="ZekerFlex Boodschappen" subtitle="De bezorgwinkel draait los van ZekerFlex op een eigen adres. Hier ga je ernaartoe. Alle apps samen staan onder Onze apps." />
      <div className="grid gap-4 md:grid-cols-3">
        {DEUREN.map((d) => (
          <a key={d.href} href={d.href} target="_blank" rel="noopener noreferrer" className="block rounded-2xl border border-ink-200 bg-white p-5 transition hover:border-brand-500 hover:shadow-sm">
            <span className="block text-base font-semibold text-ink-900">{d.titel}</span>
            <span className="mt-1 block text-sm text-ink-600">{d.tekst}</span>
            <span className="mt-3 block text-sm font-semibold text-brand-600">Openen in een nieuw tabblad</span>
          </a>
        ))}
      </div>
    </div>
  );
}
