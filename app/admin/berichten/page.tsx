import { getPrincipal, hasRole } from "@/lib/auth";
import { APageHeader } from "@/components/admin/ui";
import { InboxPage } from "@/components/chat/InboxPage";
import { MergeDuplicateChats } from "@/components/admin/MergeDuplicateChats";

export const dynamic = "force-dynamic";

export default async function AdminBerichtenPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <APageHeader title="Geen toegang" subtitle="Berichten zijn voor beheerders." />;
  }
  return (
    <>
      <APageHeader
        title="Berichten & Support"
        subtitle="Alle support-gesprekken van gebruikers. Reageer als ZekerFlex Support."
      />
      <div className="mt-4">
        <MergeDuplicateChats />
      </div>
      <div className="mt-4">
        {/* berichten van gebruikers in een andere taal verschijnen vanzelf in het Nederlands (lib/chat/vertalen.ts) */}
        <InboxPage leesTaal="nl" />
      </div>
    </>
  );
}
