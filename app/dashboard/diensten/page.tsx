import { requirePrincipal } from "@/lib/auth";
import { getMijnUitnodigingen, getMyWork, gereageerdeKlussen } from "@/lib/dashboard/my-work";
import { getLocale } from "@/lib/i18n/server";
import { UITNODIGING_TEKSTEN } from "@/lib/i18n/uitnodigingen";
import { RONDE2_TEKSTEN } from "@/lib/i18n/ronde2";
import { RONDE4_TEKSTEN } from "@/lib/i18n/ronde4";
import { MyKlussenView } from "@/components/app/MyKlussenView";

export const dynamic = "force-dynamic";

// Mijn klussen (21 nov 2026, de opzet van YoungOnes): de kop "Mijn klussen" staat al in de balk bovenaan
// (FreelancerShell), dus hier meteen de tabs. Het weekoverzicht is weg: die app heeft het niet, en de uren per week
// staan bij Uren invullen en op de kluspagina.
// Persoonlijke uitnodigingen (9 dec 2026, lib/uitnodigingen): een eigen tabblad vooraan; de push opent het met ?tab=uitnodigingen.
// Gaat het ophalen van de uitnodigingen mis, dan blijft de rest van Mijn klussen gewoon werken.
export default async function MijnKlussenPage(props: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const principal = await requirePrincipal();
  const [work, locale, sp] = await Promise.all([getMyWork(principal.userId), getLocale(), props.searchParams]);
  const uitnodigingen = await getMijnUitnodigingen(principal.userId, { alGereageerd: gereageerdeKlussen(work) }).catch(() => []);
  return (
    <MyKlussenView
      work={work}
      uitnodigingen={uitnodigingen}
      uitnodigingTeksten={UITNODIGING_TEKSTEN[locale]}
      archiefTeksten={RONDE2_TEKSTEN[locale].archief}
      zoekTeksten={RONDE4_TEKSTEN[locale].zoeken}
      beginTab={sp.tab === "uitnodigingen" ? "uitnodigingen" : null}
    />
  );
}
