import { getPrincipal, hasRole } from "@/lib/auth";
import { PageHead } from "@/components/admin/kit";
import { Inbox } from "@/components/klantenservice/Inbox";

export const dynamic = "force-dynamic";

// Beheer → Klantenservice → Inbox (29 dec 2026, eigenaar: "zorg dat de klantenservice geen apart iets is maar binnen admin
// een plaats krijgt en geopend kan worden"). Precies dezelfde inbox als op /klantenservice (components/klantenservice), met
// het beheermenu eromheen; medewerkers zonder beheerrechten blijven op /klantenservice werken.
export default async function KlantenserviceInboxPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="De inbox in het beheer is alleen voor platformbeheerders." />;
  }
  // De hoogte: het venster min de bovenbalk (3,5rem) en de rand van 0,5rem boven en onder. Deze pagina staat in
  // lib/admin/volle-breedte.ts: geen kruimelpad, de kolom met pagina's dicht en geen maximale breedte (29 dec 2026,
  // eigenaar: "die klantenservice wordt te klein"). Eén schuifbalk, die in de inbox zelf. Altijd licht, ook in het donkere beheer.
  return (
    <div
      className="ks-vlak admin-scope h-[calc(100dvh-4.5rem)] min-h-[26rem] overflow-hidden rounded-2xl border border-hair"
      data-theme="light"
    >
      <Inbox ik={{ userId: principal.userId, naam: principal.fullName, beheer: true }} ingebed />
    </div>
  );
}
